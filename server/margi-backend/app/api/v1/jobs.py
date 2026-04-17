from fastapi import APIRouter, Depends, HTTPException, Body
from app.api.deps import get_current_user
from app.db import models, base
from app.services.job_service import fetch_recommended_jobs
from sqlalchemy.orm import Session
import uuid
import datetime

router = APIRouter()

@router.get("/")
@router.get("")
async def get_recommended_jobs(
    location: str = None,
    role: str = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """
    Returns AI-personalized job recommendations sourced from RapidAPI JSearch.
    Results are cached in Redis for 7 days per unique (industry, specialization,
    userType, experience tier, location, role) combination to minimize API quota usage.
    """
    jobs = await fetch_recommended_jobs(current_user, location=location, role=role)
    return jobs

@router.post("/")
@router.post("")
async def save_job(
    data: dict = Body(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """
    Saves or updates a job post in the database.
    This is called when a user interacts with a job from an external API (like Adzuna/JSearch).
    """
    job_id = data.get("job_id")  # Using the external API's ID
    if not job_id:
        raise HTTPException(status_code=400, detail="job_id required")

    job = db.query(models.JobPost).filter(models.JobPost.id == job_id).first()
    
    if not job:
        job = models.JobPost(
            id=job_id,
            title=data.get("job_title", "N/A"),
            company=data.get("employer_name", "N/A"),
            description=data.get("job_description"),
            location=f"{data.get('job_city', '')}, {data.get('job_country', '')}".strip(", "),
            logo=data.get("employer_logo"),
            url=data.get("job_apply_link"),
            createdAt=datetime.datetime.now(datetime.UTC)
        )
        db.add(job)
    else:
        # Update existing record if needed
        job.title = data.get("job_title", job.title)
        job.description = data.get("job_description", job.description)
        job.updatedAt = datetime.datetime.now(datetime.UTC)

    db.commit()
    db.refresh(job)
    return job

@router.get("/{job_id}")
async def get_job(

    job_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    job = db.query(models.JobPost).filter(models.JobPost.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.get("/{job_id}/screening/status")
async def get_screening_status(
    job_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    screening = db.query(models.JobScreening).filter(
        models.JobScreening.userId == current_user.id,
        models.JobScreening.jobId == job_id,
        models.JobScreening.passed == True
    ).first()
    return {"passed": bool(screening)}

@router.post("/{job_id}/screening/submit")
async def submit_screening(
    job_id: str,
    data: dict = Body(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    score = data.get("score", 0)
    passed = score >= 70 # Example threshold
    
    screening = models.JobScreening(
        id=str(uuid.uuid4()),
        userId=current_user.id,
        jobId=job_id,
        score=score,
        passed=passed,
        transcript=data.get("transcript"),
        createdAt=datetime.datetime.now(datetime.UTC)
    )
    db.add(screening)
    db.commit()
    db.refresh(screening)
    return {"id": screening.id, "passed": screening.passed}
