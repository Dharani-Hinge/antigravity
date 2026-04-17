from app.db.base import SessionLocal
from app.db import models
import datetime
import uuid
import logging

logger = logging.getLogger(__name__)

async def update_user_metrics(user_id: str):
    """
    Recalculates user performance metrics based on all completed assessments 
    and updates the User model and Interview history.
    Uses its own db session to be safe for background tasks.
    """
    db = SessionLocal()
    try:
        logger.info(f"[STATS] Starting metric update for user: {user_id}")
        # 1. Fetch all assessments for this user
        assessments = db.query(models.Assessment).filter(models.Assessment.userId == user_id).all()
        voice_assessments = db.query(models.VoiceAssessment).filter(models.VoiceAssessment.userId == user_id).all()
        
        logger.info(f"[STATS] Found {len(assessments)} standard and {len(voice_assessments)} voice assessments.")

        # 2. Categorize and average scores
        scores = {
            "technical": [],
            "aptitude": [],
            "hr": [],
            "voice": []
        }

        for a in assessments:
            cat = (a.interviewType or a.category or "Technical").lower()
            if cat in scores:
                scores[cat].append(a.quizScore)
            else:
                # Default to technical if unknown
                scores["technical"].append(a.quizScore)

        for va in voice_assessments:
            scores["voice"].append(va.quizScore)

        # Calculate averages for decisionQuality
        decision_quality = {}
        all_score_values = []
        
        for cat, values in scores.items():
            if values:
                avg = sum(values) / len(values)
                decision_quality[cat] = round(avg, 2)
                all_score_values.extend(values)
            else:
                decision_quality[cat] = 0

        logger.info(f"[STATS] Calculated decisionQuality: {decision_quality}")

        # Calculate overall learnabilityScore
        learnability_score = 0
        if all_score_values:
            learnability_score = round(sum(all_score_values) / len(all_score_values), 2)
            
        logger.info(f"[STATS] Calculated learnabilityScore: {learnability_score}")

        # 3. Update User model
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if user:
            # Create a new dict to ensure SQLAlchemy detects the change for JSONB
            user.decisionQuality = dict(decision_quality)
            user.learnabilityScore = learnability_score
            
            logger.info(f"[STATS] Saving new metrics to User model...")
            
            # 4. Create an Interview record for Trajectory tracking
            new_interview_record = models.Interview(
                id=str(uuid.uuid4()),
                userId=user_id,
                learnabilityScore=learnability_score,
                # 'processed' column removed as it doesn't exist in the model
                createdAt=datetime.datetime.now(datetime.UTC)
            )
            db.add(new_interview_record)
            
            db.commit()
            logger.info(f"Successfully updated metrics for user {user_id}. Learnability: {learnability_score}")
        
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to update user metrics for {user_id}: {str(e)}")
    finally:
        db.close()
