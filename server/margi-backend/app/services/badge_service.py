import uuid
import datetime
from sqlalchemy.orm import Session
from app.db import models

def calculate_percentile(db: Session, user_score: float, role_niche: str):
    """
    Calculates where a user stands compared to others in the same niche.
    """
    if user_score is None:
        return 0.0
        
    total_below = db.query(models.User).filter(
        models.User.industry == role_niche, 
        models.User.learnabilityScore < user_score
    ).count()
    
    total_users = db.query(models.User).filter(
        models.User.industry == role_niche
    ).count()

    # If they are the only user in this niche, they are at the top!
    if total_users <= 1:
        return 100.0

    return round((total_below / total_users) * 100, 1)

def award_or_update_badge(db: Session, user_id: str, role_niche: str, user_score: float) -> models.VerificationBadge:
    """
    Calculates rank and creates or updates a user's verification badge in the database.
    """
    percentile = calculate_percentile(db, user_score, role_niche)
    
    # Check if a badge for this niche already exists for the user
    badge = db.query(models.VerificationBadge).filter(
        models.VerificationBadge.userId == user_id,
        models.VerificationBadge.roleNiche == role_niche
    ).first()

    if badge:
        # Update their rank if they improved
        badge.percentileRank = percentile
        badge.updatedAt = datetime.datetime.now(datetime.UTC)
    else:
        # Issue a brand new badge with a short, shareable unique ID
        unique_id = str(uuid.uuid4())[:8] 
        badge = models.VerificationBadge(
            id=str(uuid.uuid4()),
            userId=user_id,
            uniqueShareableId=unique_id,
            percentileRank=percentile,
            roleNiche=role_niche,
            createdAt=datetime.datetime.now(datetime.UTC),
            updatedAt=datetime.datetime.now(datetime.UTC)
        )
        db.add(badge)
    
    db.commit()
    db.refresh(badge)
    return badge