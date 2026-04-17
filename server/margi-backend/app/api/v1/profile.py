from fastapi import APIRouter, Depends, UploadFile, File
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.db import models, base
from app.services.resume_service import parse_resume_with_gemini
from app.services.profile_service import calculate_profile_score, analyze_skill_gap 
from app.api.v1.insights import get_market_pulse

router = APIRouter()

@router.post("/resume/upload")
async def upload_resume(
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Upload a resume, parse with AI, and update user profile automatically."""
    parsed_data = await parse_resume_with_gemini(file)
    
    # Update user record with parsed info
    current_user.skills = list(set((current_user.skills or []) + parsed_data.get("skills", [])))
    current_user.experience = parsed_data.get("experience_years", current_user.experience)
    current_user.industry = parsed_data.get("suggested_industry", current_user.industry)
    
    db.commit()
    db.refresh(current_user)
    
    return {"message": "Profile updated from resume", "parsed_data": parsed_data}

@router.get("/completeness")
async def get_profile_completeness(current_user: models.User = Depends(get_current_user)):
    """Returns the profile completeness percentage."""
    score = calculate_profile_score(current_user)
    return {"completeness_score": score}

@router.get("/skill-gap")
async def get_user_skill_gap(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Analyze the gap between user skills and real-time market demand."""
    # 1. Get Market Skills for the user's industry
    market_data = await get_market_pulse(
        industry=current_user.industry or "Technology",
        location="Global",
        current_user=current_user,
        db=db
    )
    
    market_skills = market_data.get("topSkills", [])
    user_skills = current_user.skills or []
    
    # 2. Run the gap analysis
    analysis = analyze_skill_gap(user_skills, market_skills)
    
    return {
        "industry": current_user.industry,
        "analysis": analysis,
        "recommendation": f"To stay competitive in {current_user.industry}, focus on learning: {', '.join(analysis['missing_skills'][:3])}" if analysis['missing_skills'] else "Your profile matches current market leaders!"
    }