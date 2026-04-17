from fastapi import APIRouter, Depends, HTTPException, Body, BackgroundTasks
from app.api.deps import get_current_user
from app.db import models, base
from sqlalchemy.orm import Session
from app.core.redis import is_rate_limited
from app.core.email import schedule_email
from app.core.templates import get_welcome_template
import datetime
from fastapi.responses import Response, RedirectResponse
import base64
import uuid

router = APIRouter()

@router.get("/{user_id}/avatar")
async def get_user_avatar(user_id: str, db: Session = Depends(base.get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user or not user.imageUrl:
        raise HTTPException(status_code=404, detail="Avatar not found")
    
    if user.imageUrl.startswith("data:image/"):
        try:
            header, encoded = user.imageUrl.split(",", 1)
            image_data = base64.b64decode(encoded)
            media_type = "image/jpeg"
            if "png" in header:
                media_type = "image/png"
            elif "webp" in header:
                media_type = "image/webp"
            elif "gif" in header:
                media_type = "image/gif"
            
            headers = {"Cache-Control": "public, max-age=86400"}
            return Response(content=image_data, media_type=media_type, headers=headers)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid image data")
            
    return RedirectResponse(url=user.imageUrl)

@router.get("/me")
async def read_user_me(current_user: models.User = Depends(get_current_user)):
    if await is_rate_limited(f"user_me:{current_user.id}", limit=100, window=60):
        raise HTTPException(status_code=429, detail="Too many requests")
        
    image_url = current_user.imageUrl
    if image_url and image_url.startswith("data:image/"):
        t_param = int(current_user.updatedAt.timestamp()) if current_user.updatedAt else 0
        image_url = f"/api/v1/user/{current_user.id}/avatar?t={t_param}"
        
    # Check for pending join request
    db = base.SessionLocal()
    pending_request = db.query(models.InstituteJoinRequest).filter(
        models.InstituteJoinRequest.studentId == current_user.id,
        models.InstituteJoinRequest.status == "PENDING"
    ).first()
    
    pending_invite_code = None
    if pending_request and pending_request.institute:
        pending_invite_code = pending_request.institute.inviteCode
    db.close()
    
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "role": current_user.role,
        "instituteId": current_user.instituteId,
        "pendingInviteCode": pending_invite_code,
        "userType": current_user.userType,
        "industry": current_user.industry,
        "specialization": current_user.specialization,
        "plan": current_user.plan,
        "skills": current_user.skills,
        "location": current_user.location,
        "bio": current_user.bio,
        "experience": current_user.experience,
        "college": current_user.college,
        "branch": current_user.branch,
        "degree": current_user.degree,
        "isGraduated": current_user.isGraduated,
        "currentYear": current_user.currentYear,
        "graduationYear": current_user.graduationYear,
        "imageUrl": image_url,
        "onboarded": bool(current_user.industry),
        "currentLevel": current_user.currentLevel,
        "department": current_user.department,
        "workMode": current_user.workMode,
        "expectedCurrency": current_user.expectedCurrency,
        "githubToken": current_user.githubToken
    }

@router.post("/update")
async def update_user(
    background_tasks: BackgroundTasks,
    data: dict = Body(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """
    Updates user profile data (Onboarding)
    """
    # Merge current_user into the active session
    user = db.merge(current_user)
    
    # Check if critical profile fields changed
    critical_fields = ['industry', 'specialization', 'skills', 'expectedCurrency']
    profile_changed = any(key in data for key in critical_fields)

    # Check if this is the initial onboarding (industry going from null to non-null)
    was_onboarded = bool(user.industry)
    
    for key, value in data.items():
        if hasattr(user, key):
            setattr(user, key, value)
            
    if profile_changed:
        user.dashboardInsights = None
        user.profileAnalysis = None
    
    # Check if a resume was provided during onboarding
    resume_content = data.get("resumeContent")
    if resume_content:
        # Create a new resume record
        new_resume = models.Resume(
            id=str(uuid.uuid4()),
            userId=user.id,
            content=resume_content,
            title="Onboarding Resume",
            createdAt=datetime.datetime.now(datetime.UTC),
            updatedAt=datetime.datetime.now(datetime.UTC)
        )
        db.add(new_resume)
        print(f"[ONBOARDING] Created resume record for user {user.email}")

    user.updatedAt = datetime.datetime.now(datetime.UTC)
    
    # If they just finished onboarding, send the welcome email
    if not was_onboarded and bool(user.industry):
        print(f"[ONBOARDING] User {user.email} completed onboarding. Sending welcome email.")
        schedule_email(
            background_tasks, 
            user.email, 
            "Welcome to Gradvaly! Your Career Journey Starts Now", 
            get_welcome_template(user.name or "there")
        )
        
    db.commit()
    db.refresh(user)

    # If a resume was created, we can trigger the background processing after commit
    if resume_content and 'new_resume' in locals():
        from app.core.worker import process_resume_background
        background_tasks.add_task(process_resume_background, new_resume.id, resume_content, user.industry, db)

    return {"success": True}
