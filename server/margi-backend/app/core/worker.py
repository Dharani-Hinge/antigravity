from sqlalchemy.orm import Session
from app.db import models
from app.services.ai_services import analyse_resume_with_ai
from app.core.redis import set_cache

async def process_resume_background(resume_id: str, content:str, industry:str, db:Session):
    """
    Threaded worker to process AI analysis without making the user wait.
    """
    try:
        analysis = await analyse_resume_with_ai(content, industry)

        resume = db.query(models.Resume).filter(models.Resume.id == resume_id).first()
        if resume:
            resume.atsScore = analysis.get("ats_score", 0)
            resume.feedback = analysis.get("feedback", "")
            db.commit()

        await set_cache(f"resume_score:{resume_id}", str(analysis.get("ats_score", 0)), expire_seconds=86400)
    except Exception as e:
        print(f"[WORKER] Error processing resume {resume_id}: {str(e)}")
        db.rollback()
