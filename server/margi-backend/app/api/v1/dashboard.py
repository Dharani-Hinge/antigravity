from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload
from app.db import base, models
from app.api.deps import get_current_user
from app.core.redis import get_cache, set_cache, delete_cache
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

@router.get("/test-db")
async def test_db(db: Session = Depends(base.get_db)):
    try:
        count = db.query(models.User).count()
        return {"status": "ok", "user_count": count}
    except Exception as e:
        return {"status": "error", "detail": str(e)}

@router.get("/debug-user")
async def debug_user(current_user: models.User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "industry": current_user.industry,
        "onboarded": getattr(current_user, "onboarded", False),
        "raw_attributes": {c.name: getattr(current_user, c.name, "MISSING") for c in current_user.__table__.columns}
    }

# testing gemini directly
from google import genai
import os
@router.get("/test-roadmap")
async def test_roadmap():
    try:
        from dotenv import load_dotenv
        load_dotenv()
        client = genai.Client(api_key=os.getenv("GEMINI_API_KEY").strip() if os.getenv("GEMINI_API_KEY") else None)
        
        model_names = ['gemini-3.1-flash-lite', 'gemini-3-flash', 'gemini-3.1-pro', 'gemini-2.5-flash-lite']
        last_err = None
        for model_name in model_names:
            try:
                response = await client.aio.models.generate_content(
                    model=model_name,
                    contents="Hello, testing your API. Respond with 'ok'."
                )
                return {"status": "success", "model_used": model_name, "response": response.text}
            except Exception as e:
                last_err = e
                continue
        raise last_err
    except Exception as e:
        import traceback
        return {"status": "error", "type": type(e).__name__, "message": str(e), "trace": traceback.format_exc()}

@router.get("/reset-milestones")
async def reset_milestones(db: Session = Depends(base.get_db)):
    try:
        deleted_count = db.query(models.CareerMilestone).delete()
        users = db.query(models.User).all()
        for user in users:
            await delete_cache(f"dashboard_stats:{user.id}")
        db.commit()
        return {"status": "success", "deleted_milestones": deleted_count, "cleared_caches": len(users)}
    except Exception as e:
        db.rollback()
        return {"status": "error", "detail": str(e)}

async def get_app_count(db, user_id):

    try:
        return db.query(models.JobApplication).filter_by(userId=user_id).count()
    except Exception as e:
        logger.error(f"get_app_count failed for {user_id}: {e}")
        return 0

async def get_user_data_full(db, user):
    try:
        data = {
            "id": user.id,
            "email": user.email,
            "name": getattr(user, "name", "User"),
            "industry": getattr(user, "industry", "None"),
            "specialization": getattr(user, "specialization", None),
            "plan": getattr(user, "plan", "FREE"),
            "experience": getattr(user, "experience", 0),
            "skills": getattr(user, "skills", []) or [],
            "bio": getattr(user, "bio", ""),
            "learnabilityScore": getattr(user, "learnabilityScore", 0.0),
            "decisionQuality": getattr(user, "decisionQuality", {}) or {},
            "secretInsight": getattr(user, "secretInsight", None),
            "assessment": [],
            "interviews": [],
            "milestones": [],
            "badges": [],
            "resume": {"atsScore": 0}
        }
        
        if hasattr(user, "interviews") and user.interviews:
            data["interviews"] = [
                {
                    "id": i.id,
                    "learnabilityScore": getattr(i, "learnabilityScore", 0),
                    "createdAt": i.createdAt.isoformat() if hasattr(i, "createdAt") and i.createdAt else None
                } for i in user.interviews
            ]
        
        if hasattr(user, "voiceAssessments") and user.voiceAssessments:
            data["voiceAssessments"] = [
                {
                    "id": v.id,
                    "quizScore": getattr(v, "quizScore", 0),
                    "createdAt": v.createdAt.isoformat() if hasattr(v, "createdAt") and v.createdAt else None,
                    "category": getattr(v, "category", "Voice")
                } for v in user.voiceAssessments
            ]
        
        if hasattr(user, "assessments") and user.assessments:
            data["assessment"] = [
                {
                    "id": a.id,
                    "quizScore": getattr(a, "quizScore", 0),
                    "createdAt": a.createdAt.isoformat() if hasattr(a, "createdAt") and a.createdAt else None,
                    "category": getattr(a, "category", "General")
                } for a in user.assessments
            ]

        if hasattr(user, "milestones") and user.milestones:
            data["milestones"] = [
                {
                    "id": m.id,
                    "week": getattr(m, "week", 0),
                    "title": getattr(m, "title", ""),
                    "content": getattr(m, "content", ""),
                    "tasks": getattr(m, "tasks", []) or [],
                    "status": getattr(m, "status", "PENDING"),
                    "createdAt": m.createdAt.isoformat() if hasattr(m, "createdAt") and m.createdAt else None
                } for m in user.milestones
            ]

        if hasattr(user, "badges") and user.badges:
            data["badges"] = [
                {
                    "id": b.id,
                    "roleNiche": getattr(b, "roleNiche", ""),
                    "percentileRank": getattr(b, "percentileRank", 0),
                    "uniqueShareableId": getattr(b, "uniqueShareableId", "")
                } for b in user.badges
            ]

        if hasattr(user, "resumes") and user.resumes:
            data["resume"]["atsScore"] = user.resumes[0].atsScore if hasattr(user.resumes[0], "atsScore") else 0
            
        return data
    except Exception as e:
        logger.error(f"get_user_data_full failed: {str(e)}")
        raise e

from fastapi.responses import JSONResponse
from app.services.stats_service import update_user_metrics

@router.post("/stats/sync")
async def force_sync_stats(current_user: models.User = Depends(get_current_user)):
    """
    Manually forces a recalculation of the user's dashboard metrics based on all assessments.
    """
    try:
        await update_user_metrics(current_user.id)
        
        # Invalidate the old dashboard cache
        cache_key = f"dashboard_stats:{current_user.id}"
        await delete_cache(cache_key)
        
        return JSONResponse(content={"message": "Metrics synchronized successfully."})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to sync metrics: {str(e)}")
@router.get("/stats")
async def get_dashboard_stats(current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    # 1. Define a unique cache key for this user's dashboard
    cache_key = f"dashboard_stats:{current_user.id}"

    # 2. Try to fetch the data from Redis first
    cached_data = await get_cache(cache_key)
    if cached_data:
        # If it exists, return it immediately (bypassing the database entirely!)
        return cached_data

    # 3. If no cache exists, do the heavy lifting from the database
    try:
        user = db.query(models.User).options(
            selectinload(models.User.assessments),
            selectinload(models.User.milestones),
            selectinload(models.User.badges),
            selectinload(models.User.resumes),
            selectinload(models.User.interviews),
            selectinload(models.User.voiceAssessments)
        ).filter(models.User.id == current_user.id).first()

        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        app_count = await get_app_count(db, user.id)
        full_data = await get_user_data_full(db, user)
        full_data["total_applications"] = app_count
        
        # 4. Save the heavy result into Redis for next time (expires in 5 minutes)
        await set_cache(cache_key, full_data, expire_seconds=300)

        return full_data
    except Exception as e:
        logger.error(f"get_dashboard_stats failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Dashboard stats error: {str(e)}")


# ─── Profile Analysis Helpers ────────────────────────────────────────────────

async def compute_profile_analysis(user, db: Session):
    """
    Compute a comprehensive profile analysis for the user from all available data sources.
    Returns a structured dict with scores, factors, and AI-generated tips.
    """
    from google import genai
    import os, json, datetime

    # Reload user with all relationships
    user_full = db.query(models.User).options(
        selectinload(models.User.assessments),
        selectinload(models.User.resumes),
        selectinload(models.User.voiceAssessments),
        selectinload(models.User.portfolioProjects),
        selectinload(models.User.interviews),
    ).filter(models.User.id == user.id).first()

    # ── 1. Resume Quality (best ATS score from all resumes) ──────────────────
    ats_scores = [
        r.atsScore for r in (user_full.resumes or []) if r.atsScore is not None
    ]
    resume_quality = round(max(ats_scores)) if ats_scores else 0

    # ── 2. Interview Readiness (avg quiz score from ALL assessments) ──────────
    assessment_scores = [
        a.quizScore for a in (user_full.assessments or []) if a.quizScore is not None
    ]
    interview_readiness = round(
        sum(assessment_scores) / len(assessment_scores)
    ) if assessment_scores else 0

    # ── 3. Skills Match ────────────────────────────────────────────────────────
    # Use ALL user skills (from onboarding + settings page — both stored in user.skills)
    user_skills = list(user_full.skills or [])
    user_skills_lower = [s.lower().strip() for s in user_skills]

    # Helper: fuzzy partial match — "React.js" matches "react", "javascript" matches "js"
    def is_skill_match(user_skill: str, ref_skill: str) -> bool:
        u, r = user_skill.lower().strip(), ref_skill.lower().strip()
        return u == r or u in r or r in u or any(
            part in r or r in part
            for part in u.split() if len(part) > 2
        )

    # Try to get industry benchmark skills from DB first
    industry_row = db.query(models.IndustryInsight).filter(
        models.IndustryInsight.industry == user_full.industry
    ).first()
    industry_top_skills = list(industry_row.topSkills or []) if industry_row else []
    recommended_db = list(industry_row.recommendedSkills or []) if industry_row else []
    db_industry_skills = industry_top_skills + recommended_db

    # If no DB data OR the DB list is very short, use Gemini to get a rich skill list
    ai_industry_skills = []
    if len(db_industry_skills) < 5 and user_full.industry:
        skills_cache_key = f"industry_skills_ai:{user_full.industry}:{user_full.specialization or 'general'}"
        cached_skills = await get_cache(skills_cache_key)
        if cached_skills:
            ai_industry_skills = cached_skills
        else:
            try:
                client_tmp = genai.Client(api_key=os.getenv("GEMINI_API_KEY", "").strip())
                skills_prompt = f"""List the top 30 most important and commonly required professional skills for:
Industry: {user_full.industry}
Specialization/Role: {user_full.specialization or 'general'} 

Include a mix of:
- Hard/technical skills (tools, languages, frameworks, platforms)
- Domain-specific knowledge areas
- Widely recognized certifications or methodologies

Return ONLY a JSON array of 30 skill name strings, no markdown, no explanation.
Example: ["Python", "Machine Learning", "SQL", "TensorFlow", "Data Analysis"]"""
                model_names = ['gemini-3.1-flash-lite', 'gemini-3-flash', 'gemini-3.1-pro', 'gemini-2.5-flash-lite']
                resp = None
                for model_name in model_names:
                    try:
                        resp = await client_tmp.aio.models.generate_content(
                            model=model_name,
                            contents=skills_prompt
                        )
                        if resp and resp.text:
                            break
                    except:
                        continue
                if not resp:
                    raise Exception("All models failed for skills extraction")
                raw_skills = resp.text.strip()
                if raw_skills.startswith("```"):
                    raw_skills = raw_skills.split("```")[1]
                    if raw_skills.startswith("json"):
                        raw_skills = raw_skills[4:]
                ai_industry_skills = json.loads(raw_skills)
                await set_cache(skills_cache_key, ai_industry_skills, expire_seconds=604800)  # 7 days
                logger.info(f"[SKILLS] AI generated {len(ai_industry_skills)} industry skills for {user_full.industry}/{user_full.specialization}")
            except Exception as e:
                logger.error(f"[SKILLS] AI skill fetch failed: {e}")
                ai_industry_skills = []

    # Merge all sources of industry benchmark skills (deduplicated)
    all_reference_skills = list({s.lower().strip() for s in db_industry_skills + ai_industry_skills})

    # Compute match using fuzzy partial matching
    if user_skills_lower and all_reference_skills:
        matched_count = sum(
            1 for us in user_skills_lower
            if any(is_skill_match(us, rs) for rs in all_reference_skills)
        )
        # Score: matched% of user skills, adjusted with bonus for having many skills
        base_match = (matched_count / max(len(user_skills_lower), 1)) * 100
        # Bonus if user has a lot of skills (capped at 10 pts)
        volume_bonus = min(len(user_skills) * 2, 10)
        skills_match = min(round(base_match + volume_bonus), 100)
        logger.info(f"[SKILLS] matched {matched_count}/{len(user_skills_lower)} skills. base={base_match:.1f}% bonus={volume_bonus} final={skills_match}%")
    elif user_skills_lower:
        # User has skills but we couldn't get industry data — give generous partial credit
        skills_match = min(len(user_skills) * 8, 70)
    else:
        skills_match = 0

    # Track which skills are missing for tips
    missing_skills = [
        rs for rs in all_reference_skills[:20]
        if not any(is_skill_match(us, rs) for us in user_skills_lower)
    ][:8]  # top 8 missing skills for tips

    # ── 4. Market Demand (growth rate from industry insight) ─────────────────
    market_demand = 0
    if industry_row and industry_row.growthRate:
        market_demand = min(round(industry_row.growthRate * 5), 100)
    elif industry_row and industry_row.demandLevel:
        demand_map = {"HIGH": 90, "MEDIUM": 65, "LOW": 40}
        market_demand = demand_map.get(industry_row.demandLevel, 50)
    elif user_full.industry:
        # Fallback: reasonably optimistic default when we have no insight data
        market_demand = 60

    # ── 5. Portfolio Strength (project count vs industry alignment) ───────────
    projects = user_full.portfolioProjects or []
    project_count = len(projects)
    tech_stacks = []
    for p in projects:
        tech_stacks.extend([t.lower() for t in (p.techStack or [])])
    project_skill_overlap = sum(1 for s in user_skills_lower if s in tech_stacks) if tech_stacks else 0
    portfolio_strength = min(project_count * 20 + project_skill_overlap * 5, 100)

    # ── 6. Voice Interview Analysis ──────────────────────────────────────────
    voice_scores = [
        v.quizScore for v in (user_full.voiceAssessments or []) if v.quizScore is not None
    ]
    voice_interview_analysis = round(
        sum(voice_scores) / len(voice_scores)
    ) if voice_scores else 0

    # ── Overall weighted score ─────────────────────────────────────────────────
    overall_score = round(
        resume_quality * 0.20 +
        interview_readiness * 0.15 +
        voice_interview_analysis * 0.15 +
        skills_match * 0.20 +
        market_demand * 0.15 +
        portfolio_strength * 0.15
    )

    # ── AI-generated tips with Gemini (specific to weakest areas + skills) ────
    tips = []
    try:
        client = genai.Client(api_key=os.getenv("GEMINI_API_KEY", "").strip())
        missing_skills_str = ", ".join(missing_skills) if missing_skills else "Not computed"
        prompt = f"""You are a career coach AI. A user has the following profile analysis:

Scores:
- Resume Quality: {resume_quality}% (weight: 20%)
- Interview Readiness: {interview_readiness}% (weight: 15%)
- Voice Interview Analysis: {voice_interview_analysis}% (weight: 15%)
- Skills Match: {skills_match}% (weight: 20%)
- Market Demand: {market_demand}% (weight: 15%)
- Portfolio Strength: {portfolio_strength}% (weight: 15%)
- Overall Placement Score: {overall_score}%

User context:
- Industry: {user_full.industry or 'Unknown'}
- Specialization/Target Role: {user_full.specialization or 'Unknown'}
- Current skills: {', '.join(user_skills[:15]) if user_skills else 'None'}
- Missing industry skills to consider adding: {missing_skills_str}
- Assessments completed: {len(assessment_scores)}
- Resumes uploaded: {len(ats_scores)}
- Portfolio projects: {project_count}

Generate exactly 5 concise, very specific, actionable improvement tips. 
Focus on the LOWEST scoring areas first. 
For skills match specifically, mention 2-3 of the missing skills by name.
Be practical and direct — no generic advice.
Return ONLY a valid JSON array of exactly 5 strings, no markdown, no extra text."""

        model_names = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash-exp', 'gemini-1.0-pro']
        response = None
        for model_name in model_names:
            try:
                response = await client.aio.models.generate_content(
                    model=model_name,
                    contents=prompt
                )
                if response and response.text:
                    break
            except:
                continue
        
        if not response:
            raise Exception("All models failed for tips generation")
        raw = response.text.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        tips = json.loads(raw)
    except Exception as e:
        logger.error(f"AI tips generation failed: {e}")
        # Fallback tips that are still useful
        tips = [
            f"Add missing skills to your profile: {', '.join(missing_skills[:3])}." if missing_skills else "Update your skills list with in-demand tools for your industry.",
            "Improve your resume ATS score by including keywords from job descriptions for your target role.",
            "Complete more Technical and Aptitude assessments to raise your Interview Readiness score.",
            f"Build a portfolio project using in-demand skills like {', '.join((missing_skills[:2]) if missing_skills else ['relevant technologies'])}.",
            "Update your profile skills in Settings whenever you learn a new tool or framework."
        ]

    analysis = {
        "overallScore": overall_score,
        "resumeQuality": resume_quality,
        "interviewReadiness": interview_readiness,
        "voiceInterviewAnalysis": voice_interview_analysis,
        "skillsMatch": skills_match,
        "marketDemand": market_demand,
        "portfolioStrength": portfolio_strength,
        "tips": tips,
        "missingSkills": missing_skills,
        "userSkillsCount": len(user_skills),
        "computedAt": datetime.datetime.utcnow().isoformat()
    }
    return analysis




@router.get("/profile-analysis")
async def get_profile_analysis(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db),
    refresh: bool = False
):
    """
    Returns the profile analysis for the current user.
    If cached data exists and refresh is not requested, returns saved data.
    Otherwise recomputes using latest data.
    """
    cache_key = f"profile_analysis:{current_user.id}"

    if not refresh:
        # Try Redis first
        cached = await get_cache(cache_key)
        if cached:
            return cached
        # Try DB
        if current_user.profileAnalysis:
            await set_cache(cache_key, current_user.profileAnalysis, expire_seconds=600)
            return current_user.profileAnalysis

    # Recompute
    analysis = await compute_profile_analysis(current_user, db)

    # Persist to DB and cache
    user = db.merge(current_user)
    user.profileAnalysis = analysis
    db.commit()
    await set_cache(cache_key, analysis, expire_seconds=600)

    return analysis


@router.post("/profile-analysis/refresh")
async def refresh_profile_analysis(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Force recompute the profile analysis and persist it."""
    analysis = await compute_profile_analysis(current_user, db)
    user = db.merge(current_user)
    user.profileAnalysis = analysis
    db.commit()
    cache_key = f"profile_analysis:{current_user.id}"
    await set_cache(cache_key, analysis, expire_seconds=600)
    await delete_cache(f"dashboard_stats:{current_user.id}")
    return analysis