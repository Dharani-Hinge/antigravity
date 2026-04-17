from fastapi import APIRouter, Depends , HTTPException
from app.api.deps import get_current_user
from app.db import models,base
from app.services.badge_service import calculate_percentile
from app.services.milestone_service import create_user_milestones
from app.core.redis import delete_cache
from sqlalchemy.orm import Session
import uuid

router = APIRouter()

@router.post("/milestones/generate")
async def generate_weekly_milstones(
    current_user: models.User = Depends(get_current_user), 
    db: Session = Depends(base.get_db)
):
    """Generates a dynamic 12-week roadmap using Gemini AI based on user profile."""
    # Call the service we built earlier
    success = await create_user_milestones(
        db, 
        current_user.id, 
        current_user.industry or "Technology", 
        current_user.experience or 0, 
        current_user.specialization or "Professional"
    )
    
    if not success:
        # If milestones already exist, just fetch and return them
        return db.query(models.CareerMilestone).filter_by(userId=current_user.id).all()
        
    return {"status": "success", "message": "12-week AI roadmap generated."}

@router.post("/badge/issue")
async def issue_verification_badge(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    # Calculate percentile based on user's niche and score
    percentile = calculate_percentile(db, current_user.learnabilityScore, current_user.industry)
    
    # Check if a badge already exists for this niche
    existing_badge = db.query(models.VerificationBadge).filter_by(
        userId=current_user.id, 
        roleNiche=current_user.industry
    ).first()
    
    if existing_badge:
        existing_badge.percentileRank = percentile
        db.commit()
        # Invalidate dashboard cache
        await delete_cache(f"dashboard_stats:{current_user.id}")
        return existing_badge

    new_badge = models.VerificationBadge(
        id=str(uuid.uuid4()),
        userId=current_user.id,
        uniqueShareableId=f"BADGE-{uuid.uuid4().hex[:8].upper()}",
        percentileRank=percentile,
        roleNiche=current_user.industry
    )
    
    db.add(new_badge)
    db.commit()
    # Invalidate dashboard cache
    await delete_cache(f"dashboard_stats:{current_user.id}")
    return new_badge

@router.get("/badge/verify/{share_id}")
async def verify_badge(share_id: str, db: Session = Depends(base.get_db)):
    badge =db.query(models.VerificationBadge).filter(models.VerificationBadge.uniqueShareableId == share_id).first()

    if not badge:
        raise HTTPException(status_code =404, detail = "Invalid Badge ID")

    return {
        "user": {
            "name": badge.user.name or "User",
            "imageUrl": badge.user.imageUrl,
            "decisionQuality": badge.user.decisionQuality or {},
            "industry": badge.user.industry
        },
        "roleNiche": badge.roleNiche,
        "percentileRank": badge.percentileRank,
        "createdAt": badge.createdAt,
        "uniqueShareableId": badge.uniqueShareableId
    }