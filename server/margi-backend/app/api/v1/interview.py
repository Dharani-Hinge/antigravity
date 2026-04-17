from fastapi import APIRouter, Depends, BackgroundTasks, Body, HTTPException
from app.api.deps import get_current_user 
from app.db import models,base
from app.services.interview_service import generate_all_quiz_pools
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
from app.services.stats_service import update_user_metrics
import uuid
import datetime
import json
import random

router = APIRouter()

# In-memory lock: prevent duplicate generation workers per user
_generation_in_progress: set = set()


async def _build_user_profile(current_user) -> dict:
    return {
        "industry": current_user.industry or "Technology",
        "specialization": current_user.specialization or current_user.branch,
        "experience": current_user.experience,
        "currentYear": current_user.currentYear,
        "degree": current_user.degree,
        "isGraduated": current_user.isGraduated,
        "userType": current_user.userType,
        "skills": current_user.skills or [],
    }


async def _generate_and_save_pools(user_id: str, user_profile: dict, db: Session):
    """Generate all quiz pools (Technical + Aptitude + HR) and save them synchronously."""
    all_questions = await generate_all_quiz_pools(user_profile)
    saved_types = []
    for quiz_type, questions in all_questions.items():
        if isinstance(questions, str):
            questions = json.loads(questions)
        pool = db.query(models.QuizPool).filter(
            models.QuizPool.userId == user_id,
            models.QuizPool.interviewType == quiz_type
        ).first()
        if pool:
            pool.questions = questions
            pool.updatedAt = datetime.datetime.now(datetime.UTC)
            flag_modified(pool, "questions")
        else:
            pool = models.QuizPool(
                id=str(uuid.uuid4()),
                userId=user_id,
                questions=questions,
                interviewType=quiz_type
            )
            db.add(pool)
        saved_types.append(quiz_type)
    db.commit()
    print(f"[DEBUG] Saved quiz pools for user {user_id}: {saved_types}")
    return all_questions


async def init_quiz_pool_worker(user_id: str, user_profile: dict, db_session_factory):
    """
    Background worker: generates all 30 questions in ONE API call, 
    then saves them to the database for all 3 quiz types.
    """
    try:
        print(f"[DEBUG] Generating all 30 questions (Technical + Aptitude + HR) for user {user_id}")
        db = db_session_factory()
        try:
            await _generate_and_save_pools(user_id, user_profile, db)
        except Exception as e:
            db.rollback()
            print(f"[ERROR] Database error saving quiz pools: {e}")
        finally:
            db.close()
    except Exception as e:
        print(f"[ERROR] AI Generation failed for all quiz pools: {e}")
    finally:
        _generation_in_progress.discard(user_id)


def _get_used_question_fingerprints(user_id: str, interview_type: str, db: Session) -> set:
    """
    Collect fingerprints of questions used in past assessments so we can exclude them.
    Fingerprint = first 80 chars of question text (lowercase, stripped).
    """
    past = db.query(models.Assessment).filter(
        models.Assessment.userId == user_id,
        models.Assessment.interviewType == interview_type
    ).all()
    
    seen = set()
    for assessment in past:
        qs = assessment.questions or []
        if isinstance(qs, str):
            try:
                qs = json.loads(qs)
            except Exception:
                continue
        for q in qs:
            if isinstance(q, dict):
                text = q.get("question", q.get("text", ""))
                if text:
                    seen.add(text.strip().lower()[:80])
    return seen


@router.post("/start")
async def start_interview(
    background_tasks: BackgroundTasks,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Start quiz pool generation. Returns immediately - generation happens in background."""
    from app.db.base import SessionLocal
    
    user_id = current_user.id
    
    if user_id in _generation_in_progress:
        return {
            "status": "Quiz generation already in progress. Please wait...",
            "type": "Mixed"
        }
    
    # Check if Technical and Aptitude pools already exist and are fresh (< 24 hours old)
    # AND ensure they were generated AFTER the user last updated their profile
    existing_pools = db.query(models.QuizPool).filter(
        models.QuizPool.userId == user_id
    ).all()
    existing_types = {p.interviewType for p in existing_pools}
    cutoff = datetime.datetime.now(datetime.UTC) - datetime.timedelta(hours=24)
    
    # Consider user profile update time
    user_updated_at = current_user.updatedAt or current_user.createdAt
    if user_updated_at.tzinfo is None:
        user_updated_at = user_updated_at.replace(tzinfo=datetime.UTC)

    all_fresh = (
        {"Technical", "Aptitude"}.issubset(existing_types) and
        all(
            p.updatedAt and 
            p.updatedAt.replace(tzinfo=datetime.UTC) > cutoff and 
            p.updatedAt.replace(tzinfo=datetime.UTC) > user_updated_at
            for p in existing_pools if p.interviewType in {"Technical", "Aptitude"}
        )
    )
    
    if all_fresh:
        return {
            "status": "Quiz pool is fresh. Click Technical or Aptitude to start.",
            "type": "Mixed"
        }
    
    user_profile = await _build_user_profile(current_user)
    
    _generation_in_progress.add(user_id)
    background_tasks.add_task(
        init_quiz_pool_worker,
        user_id,
        user_profile,
        SessionLocal
    )
    return {
        "status": "Generating your personalized interview pool (Technical and Aptitude)...",
        "type": "Mixed"
    }


@router.get("/questions/{interview_type}")
async def get_questions(
    interview_type: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """
    Returns up to 10 questions for the given interview type.
    - If no pool exists, auto-generates one (blocking until ready).
    - Already-seen questions (from past assessments) are excluded.
    - If fewer than 10 fresh questions remain, the pool is regenerated.
    """
    pool = db.query(models.QuizPool).filter(
        models.QuizPool.userId == current_user.id,
        models.QuizPool.interviewType == interview_type
    ).first()

    # --- Check for profile staleness ---
    user_updated_at = current_user.updatedAt or current_user.createdAt
    if user_updated_at.tzinfo is None:
        user_updated_at = user_updated_at.replace(tzinfo=datetime.UTC)
    
    is_stale = False
    if pool:
        pool_updated_at = pool.updatedAt or pool.createdAt
        if pool_updated_at.tzinfo is None:
            pool_updated_at = pool_updated_at.replace(tzinfo=datetime.UTC)
        if user_updated_at > pool_updated_at:
            print(f"[interview] Pool for {interview_type} is stale (User updated). Regenerating...")
            is_stale = True

    # --- Auto-generate pool if missing or stale ---
    if not pool or is_stale:
        print(f"[interview] No pool found for {current_user.id} / {interview_type}. Auto-generating...")
        if current_user.id not in _generation_in_progress:
            _generation_in_progress.add(current_user.id)
            try:
                user_profile = await _build_user_profile(current_user)
                await _generate_and_save_pools(current_user.id, user_profile, db)
            finally:
                _generation_in_progress.discard(current_user.id)
        else:
            raise HTTPException(
                status_code=202,
                detail="Quiz generation in progress. Please wait a moment and try again."
            )
        
        # Fetch the freshly generated pool
        pool = db.query(models.QuizPool).filter(
            models.QuizPool.userId == current_user.id,
            models.QuizPool.interviewType == interview_type
        ).first()
        
        if not pool:
            raise HTTPException(status_code=500, detail="Quiz generation failed. Please try again.")
    
    # --- Deduplicate: remove questions seen in past assessments ---
    used_fingerprints = _get_used_question_fingerprints(current_user.id, interview_type, db)
    all_questions = pool.questions or []
    if isinstance(all_questions, str):
        all_questions = json.loads(all_questions)
    
    fresh_questions = []
    for q in all_questions:
        text = q.get("question", q.get("text", ""))
        fingerprint = text.strip().lower()[:80]
        if fingerprint not in used_fingerprints:
            fresh_questions.append(q)
    
    # --- If fewer than 10 fresh questions remain, regenerate the pool ---
    if len(fresh_questions) < 10:
        print(f"[interview] Only {len(fresh_questions)} fresh Qs left for {interview_type}. Regenerating pool...")
        if current_user.id not in _generation_in_progress:
            _generation_in_progress.add(current_user.id)
            try:
                user_profile = await _build_user_profile(current_user)
                await _generate_and_save_pools(current_user.id, user_profile, db)
            finally:
                _generation_in_progress.discard(current_user.id)
        
        # Re-fetch and re-filter
        db.expire(pool)
        pool = db.query(models.QuizPool).filter(
            models.QuizPool.userId == current_user.id,
            models.QuizPool.interviewType == interview_type
        ).first()
        all_questions = pool.questions or []
        if isinstance(all_questions, str):
            all_questions = json.loads(all_questions)
        
        # On regeneration, all new questions are fresh
        fresh_questions = all_questions
    
    # Return exactly 10 questions (shuffled for variety)
    random.shuffle(fresh_questions)
    return fresh_questions[:10]


@router.get("/pool/status")
async def get_pool_status(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Check which quiz types are ready in the pool and if generation is in progress."""
    types = ["Technical", "Aptitude"]
    status = {}
    for quiz_type in types:
        pool = db.query(models.QuizPool).filter(
            models.QuizPool.userId == current_user.id,
            models.QuizPool.interviewType == quiz_type
        ).first()
        used_fingerprints = _get_used_question_fingerprints(current_user.id, quiz_type, db)
        all_qs = pool.questions if pool and pool.questions else []
        fresh_count = sum(
            1 for q in all_qs
            if q.get("question", q.get("text", "")).strip().lower()[:80] not in used_fingerprints
        )
        status[quiz_type] = {
            "ready": pool is not None,
            "questionCount": len(all_qs) if pool and pool.questions else 0,
            "freshCount": fresh_count,
            "updatedAt": pool.updatedAt.isoformat() if pool and pool.updatedAt else None
        }
    status["generatingNow"] = current_user.id in _generation_in_progress
    return status


@router.post("/assessment")
async def save_assessment(
    background_tasks: BackgroundTasks,
    data: dict = Body(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Save a completed quiz assessment. Ensures questions are stored as JSONB (not a string)."""
    quiz_data = data.get("quizData") or data.get("questions") or []
    
    # Always ensure quiz_data is a Python list (not a JSON string)
    if isinstance(quiz_data, str):
        try:
            quiz_data = json.loads(quiz_data)
        except Exception as e:
            print(f"[ERROR] Failed to parse quizData string: {e}")
            quiz_data = []
    
    if not isinstance(quiz_data, list):
        quiz_data = []
    
    score = float(data.get("score", 0))
    category = data.get("type", "Technical")
    
    # Generate dynamic improvement tip
    if category == "HR":
        if score >= 90:
            improvement_tip = "Outstanding! Your behavioral responses align perfectly with top-tier professional standards. Focus on maintaining this authenticity."
        elif score >= 70:
            improvement_tip = "Good job! You have a solid grasp of behavioral expectations. Try to incorporate more specific metrics or outcomes in your SAR (Situation-Action-Result) responses to reach the top level."
        elif score >= 40:
            improvement_tip = "You're on the right track. Focus on the STAR method (Situation, Task, Action, Result) to make your answers more structured and impactful."
        else:
            improvement_tip = "Practice is key. Focus on understanding common behavioral questions and prepare structured 1-minute stories for each. Review the ideal responses carefully."
    elif category == "Technical":
        if score >= 90:
            improvement_tip = "Excellent technical depth! You have a strong command of core concepts. Stay updated with emerging trends in your industry."
        elif score >= 70:
            improvement_tip = "Strong performance. Review the specific questions you missed to solidify your understanding of more advanced topics."
        elif score >= 40:
            improvement_tip = "Good effort. Focus on strengthening your core fundamentals and practicing more system design or architectural problems."
        else:
            improvement_tip = "Focus on the basics. Dedicate time to reviewing core technical documentation and practicing fundamental problem-solving patterns."
    elif category == "Aptitude":
        if score >= 90:
            improvement_tip = "Exceptional analytical skills! Your logical reasoning and quantitative abilities are top-notch."
        elif score >= 70:
            improvement_tip = "Great logical thinking. Focus on speed and accuracy for even better results in high-pressure testing environments."
        elif score >= 40:
            improvement_tip = "You have a decent foundation. Practice more variety in logical reasoning and data interpretation to improve your score."
        else:
            improvement_tip = "Numerical and logical reasoning require consistent practice. Use dedicated aptitude platforms to build your problem-solving speed."
    else:
        improvement_tip = data.get("improvementTip", "Assessment completed successfully. Well done!")

    new_assessment = models.Assessment(
        id=str(uuid.uuid4()),
        userId=current_user.id,
        quizScore=score,
        questions=quiz_data,   # Python list → stored as JSONB
        category=category,
        improvementTip=improvement_tip,
        interviewType=category,
        createdAt=datetime.datetime.now(datetime.UTC)
    )
    db.add(new_assessment)
    current_user.profileAnalysis = None
    db.add(current_user)
    db.commit()
    db.refresh(new_assessment)
    
    # Update dashboard metrics asynchronously
    background_tasks.add_task(update_user_metrics, current_user.id)
    
    return new_assessment


@router.get("/assessments")
@router.get("/assessments/")
async def get_assessments(current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """Fetch all assessments for the current user, ordered by creation date."""
    assessments = db.query(models.Assessment).filter(
        models.Assessment.userId == current_user.id
    ).order_by(models.Assessment.createdAt.desc()).all()
    
    return assessments


@router.get("/test")
async def test_interview():
    return {"status": "interview api is working"}