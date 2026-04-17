from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Body, status

from app.api.deps import get_current_user
from app.db import models,base
from app.services.letter_service import generate_cover_letter
from app.core.redis import delete_cache
from sqlalchemy.orm import Session
import uuid
import datetime

router = APIRouter()

@router.post("/apply")
async def track_application(data:dict, current_user: models.User = Depends(get_current_user),db:Session = Depends(base.get_db)):
    application = models.JobApplication(
        id=str(uuid.uuid4()),
        userId = current_user.id,
        jobId = data["jobId"],
        jobTitle = data["jobTitle"],
        employerName = data["employerName"],
        status="applied",
        appliedAt = datetime.datetime.now(datetime.UTC)
    )
    db.add(application)
    db.commit()
    return {"success": True, "status": "tracked", "id": application.id}


@router.patch("/{application_id}/status")
async def update_application_status(
    application_id: str,
    data: dict = Body(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Update the status of a job application."""
    status = data.get("status")
    if not status:
        raise HTTPException(status_code=400, detail="Status required")
    
    application = db.query(models.JobApplication).filter(
        models.JobApplication.id == application_id,
        models.JobApplication.userId == current_user.id
    ).first()
    
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    application.status = status

    # Clear dashboard cache when status changes
    await delete_cache(f"dashboard_stats:{current_user.id}")

    db.commit()
    return {"success": True}


@router.get("/")
@router.get("")
async def list_applications(current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """List all applications for the current user."""
    applications = db.query(models.JobApplication).filter(
        models.JobApplication.userId == current_user.id
    ).order_by(models.JobApplication.appliedAt.desc()).all()
    return applications


@router.delete("/{application_id}")
async def delete_application(application_id: str, current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """Delete a specific application for the current user."""
    application = db.query(models.JobApplication).filter(
        models.JobApplication.id == application_id,
        models.JobApplication.userId == current_user.id
    ).first()

    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    # Clear dashboard cache when application is deleted
    await delete_cache(f"dashboard_stats:{current_user.id}")

    db.delete(application)
    db.commit()
    return {"success": True, "message": "Application deleted successfully"}


@router.post("/generate-letter")
async def create_letter(data:dict, current_user: models.User = Depends(get_current_user),db:Session = Depends(base.get_db)):
    resume = db.query(models.Resume).filter(models.Resume.userId == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Please upload a resume first")
    
    # Check limit removed
    usage = current_user.monthlyUsage or {}
    count = usage.get("coverLetter", 0)

    content = await generate_cover_letter(resume.content,data["jobTitle"],data["companyName"],data.get("jobDescription"))
    
    new_letter = models.CoverLetter(
        id=str(uuid.uuid4()),
        userId = current_user.id,
        content = content,
        companyName = data["companyName"],
        jobTitle = data["jobTitle"],
        status="generated"
    )
    db.add(new_letter)
    
    # Update usage
    usage["coverLetter"] = count + 1
    current_user.monthlyUsage = usage
    
    db.commit()
    return {"content":content,"id":new_letter.id}

@router.get("/cover-letters/{letter_id}")
async def get_cover_letter(letter_id: str, current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """Get a specific cover letter by ID."""
    letter = db.query(models.CoverLetter).filter(
        models.CoverLetter.id == letter_id,
        models.CoverLetter.userId == current_user.id
    ).first()
    if not letter:
        raise HTTPException(status_code=404, detail="Cover letter not found")
    return letter


@router.get("/cover-letters")
@router.get("/cover-letters/")
async def list_cover_letters(current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """List all cover letters for the current user."""
    return db.query(models.CoverLetter).filter(models.CoverLetter.userId == current_user.id).order_by(models.CoverLetter.createdAt.desc()).all()

@router.get("/stats")
async def get_cover_letter_stats(current_user: models.User = Depends(get_current_user)):
    usage = current_user.monthlyUsage or {}
    count = usage.get("coverLetter", 0)
    return {
        "count": count,
        "limit": 9999,
        "canCreate": True
    }

@router.delete("/cover-letters/{letter_id}")
async def delete_cover_letter(letter_id: str, current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    letter = db.query(models.CoverLetter).filter(models.CoverLetter.id == letter_id, models.CoverLetter.userId == current_user.id).first()
    if not letter:
        raise HTTPException(status_code=404, detail="Cover letter not found")
    db.delete(letter)
    db.commit()
    return {"success": True}

@router.patch("/cover-letters/{letter_id}")
async def update_cover_letter(
    letter_id: str,
    data: dict = Body(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Update cover letter content."""
    content = data.get("content")
    if content is None:
        raise HTTPException(status_code=400, detail="Content required")
    
    letter = db.query(models.CoverLetter).filter(
        models.CoverLetter.id == letter_id,
        models.CoverLetter.userId == current_user.id
    ).first()
    
    if not letter:
        raise HTTPException(status_code=404, detail="Cover letter not found")
    
    letter.content = content
    db.commit()
    return {"success": True}

