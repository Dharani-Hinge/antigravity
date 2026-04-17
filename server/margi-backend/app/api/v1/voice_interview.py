from fastapi import APIRouter, Depends, BackgroundTasks, Body, HTTPException, UploadFile, File, Form
from app.api.deps import get_current_user
from app.db import models, base
from app.services.voice_interview_service import (
    generate_voice_questions,
    evaluate_voice_turn,
    score_voice_session
)
from app.services.stats_service import update_user_metrics
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
import uuid
import datetime
import json

router = APIRouter()

# In-memory lock to prevent duplicate question generation per user
_voice_generation_in_progress: set = set()


async def _build_voice_user_profile(current_user) -> dict:
    return {
        "industry": current_user.industry or "Technology",
        "specialization": current_user.specialization or current_user.branch,
        "branch": current_user.branch,
        "experience": current_user.experience,
        "currentYear": current_user.currentYear,
        "degree": current_user.degree,
        "isGraduated": current_user.isGraduated,
        "graduationYear": current_user.graduationYear,
        "userType": current_user.userType,
        "skills": current_user.skills or [],
    }


@router.post("/start")
async def start_voice_interview(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """
    Generate (or retrieve cached) voice interview questions for the user.
    Returns a list of 5 question strings.
    """
    user_id = current_user.id

    if user_id in _voice_generation_in_progress:
        raise HTTPException(status_code=202, detail="Voice question generation in progress. Please wait.")

    # Check for a fresh cached pool (< 24h old and not stale vs. profile)
    pool = db.query(models.VoiceQuestionPool).filter(
        models.VoiceQuestionPool.userId == user_id
    ).first()

    cutoff = datetime.datetime.now(datetime.UTC) - datetime.timedelta(hours=24)
    user_updated_at = current_user.updatedAt or current_user.createdAt
    if user_updated_at and user_updated_at.tzinfo is None:
        user_updated_at = user_updated_at.replace(tzinfo=datetime.UTC)

    if pool:
        pool_updated = pool.updatedAt or pool.createdAt
        if pool_updated and pool_updated.tzinfo is None:
            pool_updated = pool_updated.replace(tzinfo=datetime.UTC)

        is_fresh = (
            pool_updated and
            pool_updated > cutoff and
            (not user_updated_at or pool_updated > user_updated_at)
        )

        if is_fresh:
            questions = pool.questions
            if isinstance(questions, str):
                questions = json.loads(questions)
            return {"questions": questions, "cached": True}

    # Generate fresh questions
    _voice_generation_in_progress.add(user_id)
    try:
        user_profile = await _build_voice_user_profile(current_user)
        questions = await generate_voice_questions(user_profile)

        if pool:
            pool.questions = questions
            pool.updatedAt = datetime.datetime.now(datetime.UTC)
            pool.industry = current_user.industry or "Technology"
            flag_modified(pool, "questions")
        else:
            pool = models.VoiceQuestionPool(
                id=str(uuid.uuid4()),
                userId=user_id,
                industry=current_user.industry or "Technology",
                questions=questions,
                createdAt=datetime.datetime.now(datetime.UTC),
                updatedAt=datetime.datetime.now(datetime.UTC)
            )
            db.add(pool)

        db.commit()
        print(f"[VoiceInterview] Generated {len(questions)} questions for user {user_id}")
        return {"questions": questions, "cached": False}

    except Exception as e:
        db.rollback()
        print(f"[VoiceInterview] Error generating questions: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate voice interview questions. Please try again.")
    finally:
        _voice_generation_in_progress.discard(user_id)


@router.post("/turn")
async def process_voice_turn(
    data: dict = Body(...),
    current_user: models.User = Depends(get_current_user)
):
    """
    Process one turn of the voice interview.
    Expects: {question, transcript, turn_index, total_turns, audio_base64}
    Returns: {response_text, is_last, transcript}
    """
    question = data.get("question", "")
    transcript = data.get("transcript", "")
    audio_base64 = data.get("audio_base64", "")
    turn_index = int(data.get("turn_index", 0))
    total_turns = int(data.get("total_turns", 5))

    if not question:
        raise HTTPException(status_code=400, detail="Question is required")

    user_profile = await _build_voice_user_profile(current_user)
    result = await evaluate_voice_turn(question, transcript, turn_index, total_turns, user_profile, audio_base64)
    return result


@router.post("/complete")
async def complete_voice_session(
    background_tasks: BackgroundTasks,
    data: dict = Body(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """
    Score and save the completed voice interview session.
    Expects: {qa_pairs: [{question, transcript}, ...]}
    Returns: the saved VoiceAssessment record.
    """
    qa_pairs = data.get("qa_pairs", [])
    if not qa_pairs:
        raise HTTPException(status_code=400, detail="qa_pairs is required")

    user_profile = await _build_voice_user_profile(current_user)

    # Score the session via AI
    score_result = await score_voice_session(qa_pairs, user_profile)
    score = score_result.get("score", 0.0)
    improvement_tip = score_result.get("improvement_tip", "Keep practicing your verbal communication skills.")

    # Build questions list for storage (mirrors Assessment.questions format)
    questions_data = [
        {
            "question": qa.get("question", ""),
            "userAnswer": qa.get("transcript", ""),
            "ai_response": qa.get("ai_response", ""),
            "isCorrect": score >= 60  # Simple pass/fail flag
        }
        for qa in qa_pairs
    ]

    new_assessment = models.VoiceAssessment(
        id=str(uuid.uuid4()),
        userId=current_user.id,
        quizScore=score,
        questions=questions_data,
        category="Voice",
        improvementTip=improvement_tip,
        strengths=score_result.get("strengths", []),
        communicationQuality=score_result.get("communication_quality", "average"),
        clarityScore=score_result.get("clarity_score"),
        confidenceScore=score_result.get("confidence_score"),
        fillerWordCount=score_result.get("filler_word_count", 0),
        improvePoints=score_result.get("improve_points", []),
        createdAt=datetime.datetime.now(datetime.UTC),
        updatedAt=datetime.datetime.now(datetime.UTC)
    )
    db.add(new_assessment)

    # Invalidate profile analysis cache
    current_user.profileAnalysis = None
    db.add(current_user)

    db.commit()
    db.refresh(new_assessment)

    # Update dashboard metrics asynchronously
    background_tasks.add_task(update_user_metrics, current_user.id)

    print(f"[VoiceInterview] Session saved for user {current_user.id}. Score: {score}")
    return {
        "id": new_assessment.id,
        "quizScore": new_assessment.quizScore,
        "clarityScore": new_assessment.clarityScore,
        "confidenceScore": new_assessment.confidenceScore,
        "fillerWordCount": new_assessment.fillerWordCount,
        "category": new_assessment.category,
        "improvementTip": new_assessment.improvementTip,
        "createdAt": new_assessment.createdAt.isoformat(),
        "strengths": score_result.get("strengths", []),
        "improvePoints": score_result.get("improve_points", []),
        "communicationQuality": score_result.get("communication_quality", "average")
    }


@router.get("/assessments")
async def get_voice_assessments(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Fetch all voice assessments for the current user."""
    assessments = db.query(models.VoiceAssessment).filter(
        models.VoiceAssessment.userId == current_user.id
    ).order_by(models.VoiceAssessment.createdAt.desc()).all()

    return [
        {
            "id": a.id,
            "quizScore": a.quizScore,
            "clarityScore": a.clarityScore,
            "confidenceScore": a.confidenceScore,
            "fillerWordCount": a.fillerWordCount,
            "category": a.category,
            "improvementTip": a.improvementTip,
            "questions": a.questions,
            "strengths": a.strengths or [],
            "improvePoints": a.improvePoints or [],
            "communicationQuality": a.communicationQuality,
            "createdAt": a.createdAt.isoformat() if a.createdAt else None,
        }
        for a in assessments
    ]


@router.get("/test")
async def test_voice_interview():
    return {"status": "voice interview api is working"}
