from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, File, UploadFile
from app.api.deps import get_current_user
from app.db import models, base
from app.core.worker import process_resume_background
from app.core.file_utils import extract_text_from_bytes
from app.services.ai_services import improve_resume_summary_with_ai, analyse_resume_with_ai, improve_full_resume_with_ai
from sqlalchemy.orm import Session
import uuid
import datetime

router = APIRouter()

@router.get("/")
@router.get("")
async def list_resumes(current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """List all resumes for the current user."""
    return db.query(models.Resume).filter(
        models.Resume.userId == current_user.id,
    ).order_by(models.Resume.updatedAt.desc()).all()

@router.get("/stats")
async def get_resume_stats(current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """Get resume usage statistics for the user."""
    count = db.query(models.Resume).filter(models.Resume.userId == current_user.id).count()
    return {
        "count": count,
        "limit": 9999,
        "canCreate": True
    }

@router.post("/")
@router.post("")
async def create_resume(data: dict, background_tasks: BackgroundTasks, current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    # Check limit removed: Users can create unlimited resumes.

    content = data.get("content", "")
    new_resume = models.Resume(
        id=str(uuid.uuid4()),
        userId=current_user.id,
        content=content,
        title=data.get("title", "My Resume"),
        createdAt=datetime.datetime.now(datetime.UTC),
    )
    db.add(new_resume)
    current_user.profileAnalysis = None
    db.add(current_user)
    db.commit()
    db.refresh(new_resume)

    if content:
        background_tasks.add_task(process_resume_background, new_resume.id, content, current_user.industry, db)

    return {"id": new_resume.id, "status": "processing", "title": new_resume.title}

@router.post("/upload")
async def create_resume_upload(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Handle resume upload (PDF/DOCX) by extracting text in-memory and saving to DB."""
    import os
    file_content = await file.read()
    extension = os.path.splitext(file.filename)[1]
    
    # Extract text content for AI processing directly from bytes
    content = extract_text_from_bytes(file_content, extension)
    if not content:
         # Fallback filename if text extraction fails completely
         content = f"Resume file: {file.filename}"

    # Check if a resume with the same filename already exists for this user and delete it
    existing_resume = db.query(models.Resume).filter(
        models.Resume.userId == current_user.id,
        models.Resume.title == file.filename
    ).first()
    
    if existing_resume:
        db.delete(existing_resume)
        db.commit()

    new_resume = models.Resume(
        id=str(uuid.uuid4()),
        userId=current_user.id,
        content=content,
        title=file.filename,
        fileUrl=None,  # No longer saving to local filesystem
        createdAt=datetime.datetime.now(datetime.UTC),
    )
    db.add(new_resume)
    current_user.profileAnalysis = None
    db.add(current_user)
    db.commit()
    db.refresh(new_resume)

    background_tasks.add_task(process_resume_background, new_resume.id, content, current_user.industry, db)

    return {"id": new_resume.id, "status": "processing", "title": file.filename}

@router.post("/improve")
async def improve_resume_with_ai(data: dict, current_user: models.User = Depends(get_current_user)):
    """
    Uses Gemini to improve specific resume sections (summary, experience, education, projects).
    """
    content = data.get("content", "")
    content_type = "summary"
    
    if isinstance(content, dict):
        content_type = content.get("type", "summary")
        content = content.get("current", content.get("content", ""))
    
    if not content:
        raise HTTPException(status_code=400, detail="Content is required for AI improvement")
        
    improved_content = await improve_resume_summary_with_ai(content, content_type)
    return {"content": improved_content}

@router.post("/full-improve")
async def full_improve_resume_with_ai(data: dict, current_user: models.User = Depends(get_current_user)):
    """
    Uses Gemini to suggest improvements for the entire resume content.
    """
    content = data.get("content", "")
    if not content:
        raise HTTPException(status_code=400, detail="Content is required for full improvement")
    
    industry = current_user.industry or "Technology"
    specialization = current_user.specialization or ""
    experience = current_user.experience or 0
    improved_content = await improve_full_resume_with_ai(content, industry, specialization, experience)
    return {"content": improved_content}

@router.post("/analyze")
async def analyze_resume_realtime(data: dict, current_user: models.User = Depends(get_current_user)):
    """
    Real-time ATS analysis of resume content before saving.
    """
    content = data.get("content", "")
    if not content:
        raise HTTPException(status_code=400, detail="Content is required for analysis")
    
    industry = current_user.industry or "Technology"
    specialization = current_user.specialization or ""
    experience = current_user.experience or 0
    analysis = await analyse_resume_with_ai(content, industry, specialization, experience)
    return analysis

@router.post("/save-file")
async def save_resume_file(data: dict, current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """Save resume content from a file upload (as raw text)."""
    new_resume = models.Resume(
        id=str(uuid.uuid4()),
        userId=current_user.id,
        content=data["content"],
        title=data.get("title", "Uploaded Resume"),
        createdAt=datetime.datetime.now(datetime.UTC),
    )
    db.add(new_resume)
    db.commit()
    db.refresh(new_resume)
    return new_resume



@router.delete("/cleanup")
async def cleanup_empty_resumes(current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """Remove resumes with empty content for the current user."""
    resumes = db.query(models.Resume).filter(
        models.Resume.userId == current_user.id,
        models.Resume.content == ""
    ).all()
    
    count = len(resumes)
    for resume in resumes:
        db.delete(resume)
    
    db.commit()
    return {"message": f"Successfully removed {count} empty resumes", "count": count}

@router.put("/{resume_id}")
async def update_resume(resume_id: str, data: dict, background_tasks: BackgroundTasks, current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """Update resume content and trigger re-analysis."""
    resume = db.query(models.Resume).filter(models.Resume.id == resume_id, models.Resume.userId == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    content = data.get("content", resume.content)
    resume.content = content
    resume.title = data.get("title", resume.title)
    resume.updatedAt = datetime.datetime.now(datetime.UTC)
    
    current_user.profileAnalysis = None
    db.add(current_user)
    db.commit()
    db.refresh(resume)
    
    if content:
        background_tasks.add_task(process_resume_background, resume.id, content, current_user.industry, db)
    
    return resume

@router.delete("/{resume_id}")
async def delete_resume(resume_id: str, current_user: models.User = Depends(get_current_user), db: Session = Depends(base.get_db)):
    """Delete a specific resume."""
    resume = db.query(models.Resume).filter(
        models.Resume.id == resume_id, 
        models.Resume.userId == current_user.id
    ).first()
    
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
        
    db.delete(resume)
    current_user.profileAnalysis = None
    db.add(current_user)
    db.commit()
    return {"status": "success", "message": "Resume deleted successfully"}

@router.get("/{resume_id}")
async def get_resume(resume_id: str, current_user: models.User = Depends(get_current_user),db:Session = Depends(base.get_db)):
    resume = db.query(models.Resume).filter(models.Resume.id == resume_id,models.Resume.userId == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return resume    