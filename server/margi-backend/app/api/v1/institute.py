from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.db import models, base
from app.api.deps import get_current_user
from typing import List, Optional
from pydantic import BaseModel
import uuid
import secrets
import string
from app.core.email import schedule_email

class InstituteRegisterRequest(BaseModel):
    name: str
    institutionType: str
    phone: str
    adminEmail: str
    country: str
    state: str
    city: str
    fullAddress: str
    adminName: str
    adminMobile: str
    adminDesignation: str
    website: Optional[str] = None
    yearEstablished: Optional[int] = None
    studentCount: Optional[int] = None
    logoUrl: Optional[str] = None

def generate_invite_code(length=8):
    alphabet = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(length))

router = APIRouter()

@router.get("/stats")
async def get_institute_stats(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN" or not current_user.instituteId:
        raise HTTPException(status_code=403, detail="Not authorized as Institute Admin")

    institute_id = current_user.instituteId
    institute = db.query(models.Institute).filter(models.Institute.id == institute_id).first()

    # ── All students in this institute ──
    students = db.query(models.User).filter(
        models.User.instituteId == institute_id,
        models.User.role == "STUDENT"
    ).all()

    student_ids = [s.id for s in students]
    student_count = len(students)

    empty_response = {
        "totalStudents": 0,
        "averageScore": 0,
        "avgAtsScore": 0,
        "resumesCompleted": 0,
        "totalVoiceAssessments": 0,
        "avgVoiceConfidence": 0,
        "totalJobApplications": 0,
        "inviteCode": institute.inviteCode if institute else "N/A",
        "instituteName": institute.name if institute else "",
        "jobPipeline": {"applied": 0, "interviewing": 0, "offered": 0, "accepted": 0},
        "skillHeatmap": [],
        "topSkills": [],
        "studentSnapshot": [],
    }

    if not student_ids:
        return empty_response

    # ── Assessments ──
    assessments = db.query(models.Assessment).filter(
        models.Assessment.userId.in_(student_ids)
    ).all()
    avg_score = sum(a.quizScore for a in assessments) / max(1, len(assessments))

    # per-student avg assessment score
    student_assessment_scores: dict = {}
    for a in assessments:
        student_assessment_scores.setdefault(a.userId, []).append(a.quizScore)

    # ── Resumes ──
    resumes = db.query(models.Resume).filter(
        models.Resume.userId.in_(student_ids)
    ).all()
    ats_scores = [r.atsScore for r in resumes if r.atsScore is not None]
    avg_ats = sum(ats_scores) / max(1, len(ats_scores)) if ats_scores else 0

    student_ats: dict = {}
    for r in resumes:
        if r.atsScore and r.userId not in student_ats:
            student_ats[r.userId] = r.atsScore

    # ── Voice assessments ──
    voice_assessments = db.query(models.VoiceAssessment).filter(
        models.VoiceAssessment.userId.in_(student_ids)
    ).all()
    avg_voice = sum(v.quizScore for v in voice_assessments) / max(1, len(voice_assessments)) if voice_assessments else 0

    student_voice_scores: dict = {}
    for v in voice_assessments:
        student_voice_scores.setdefault(v.userId, []).append(v.quizScore)

    # ── Job applications ──
    job_apps = db.query(models.JobApplication).filter(
        models.JobApplication.userId.in_(student_ids)
    ).all()

    pipeline = {"applied": 0, "interviewing": 0, "offered": 0, "accepted": 0}
    student_latest_app: dict = {}
    for app in job_apps:
        raw = (app.status or "").lower()
        if raw in pipeline:
            pipeline[raw] += 1
        elif raw in ("applying",):
            pipeline["applied"] += 1
        student_latest_app[app.userId] = app.status  # last write wins

    # ── Skill heatmap ──
    all_skill_counts: dict = {}
    for s in students:
        for skill in (s.skills or []):
            k = skill.lower()
            all_skill_counts[k] = all_skill_counts.get(k, 0) + 1

    top_skills = sorted(all_skill_counts, key=lambda x: -all_skill_counts[x])[:8]

    # per-branch skill usage (%)
    branch_data: dict = {}
    for s in students:
        branch = s.branch or "Other"
        if branch not in branch_data:
            branch_data[branch] = {"count": 0, "skills": {}}
        branch_data[branch]["count"] += 1
        for skill in (s.skills or []):
            k = skill.lower()
            branch_data[branch]["skills"][k] = branch_data[branch]["skills"].get(k, 0) + 1

    skill_heatmap = []
    for branch, data in branch_data.items():
        row = {"branch": branch, "studentCount": data["count"], "skills": {}}
        for skill in top_skills:
            pct = round((data["skills"].get(skill, 0) / data["count"]) * 100) if data["count"] > 0 else 0
            row["skills"][skill] = pct
        skill_heatmap.append(row)

    # ── Student snapshot (top 10 by avg assessment score) ──
    snapshot = []
    for s in students:
        scores = student_assessment_scores.get(s.id, [])
        avg_sc = round(sum(scores) / len(scores)) if scores else 0
        voice = student_voice_scores.get(s.id, [])
        avg_v = round(sum(voice) / len(voice)) if voice else 0
        snapshot.append({
            "id": s.id,
            "name": s.name or s.email,
            "branch": s.branch or "",
            "degree": s.degree or "",
            "skills": (s.skills or [])[:3],
            "avgScore": avg_sc,
            "voiceConfidence": avg_v,
            "atsScore": round(student_ats.get(s.id, 0)),
            "jobStatus": student_latest_app.get(s.id),
        })

    snapshot.sort(key=lambda x: -x["avgScore"])

    return {
        "totalStudents": student_count,
        "averageScore": round(float(avg_score), 1),
        "avgAtsScore": round(float(avg_ats), 1),
        "resumesCompleted": len(resumes),
        "totalVoiceAssessments": len(voice_assessments),
        "avgVoiceConfidence": round(float(avg_voice), 1),
        "totalJobApplications": len(job_apps),
        "inviteCode": institute.inviteCode if institute else "N/A",
        "instituteName": institute.name if institute else "",
        "jobPipeline": pipeline,
        "skillHeatmap": skill_heatmap,
        "topSkills": top_skills,
        "studentSnapshot": snapshot[:10],
    }

class StudentImportItem(BaseModel):
    name: str
    email: str
    rollNo: Optional[str] = None
    course: Optional[str] = None
    branch: Optional[str] = None

class StudentImportPayload(BaseModel):
    students: List[StudentImportItem]

@router.post("/import-students")
async def import_students(
    payload: StudentImportPayload,
    background_tasks: BackgroundTasks,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN":
        raise HTTPException(status_code=403, detail="Not authorized")
        
    institute_id = current_user.instituteId
    if not institute_id:
        raise HTTPException(status_code=400, detail="No institute assigned")

    for s_data in payload.students:
        email = s_data.email.strip().lower()
        if not email: continue
        
        # Check if student already exists
        existing_user = db.query(models.User).filter(models.User.email == email).first()
        
        if existing_user:
            # Link to institute if not linked
            if not existing_user.instituteId:
                existing_user.instituteId = institute_id
                db.add(existing_user)
            
            # Create Platform Notification
            notif = models.Notification(
                id=str(uuid.uuid4()),
                userId=existing_user.id,
                title="Institute Invitation",
                message=f"You have been added to the {current_user.institute.name if current_user.institute else 'your institute'} registry.",
                type="PLATFORM"
            )
            db.add(notif)
            
            # Schedule Email
            background_tasks.add_task(
                schedule_email,
                recipient=email,
                subject="Institution Registration Update",
                body=f"Hello {s_data.name},\n\nYour institution has added you to their dashboard on Gradvaly. You can now access special resources and placement assistance.\n\nBest,\nGradvaly Team"
            )
        else:
            # Create Invitation entry
            invitation = models.StudentInvitation(
                id=str(uuid.uuid4()),
                instituteId=institute_id,
                email=email,
                name=s_data.name,
                rollNo=s_data.rollNo,
                course=s_data.course,
                branch=s_data.branch,
                status="PENDING"
            )
            db.merge(invitation) # Merge in case they were invited multiple times
            
            # Schedule Invitation Email
            background_tasks.add_task(
                schedule_email,
                recipient=email,
                subject="Join your Institute on Gradvaly",
                body=f"Hello {s_data.name},\n\nYour institution has invited you to join Gradvaly. Register now with your institute code {current_user.institute.inviteCode} to get started.\n\nBest,\nGradvaly Team"
            )
            
    db.commit()
    return {"message": f"Successfully processed {len(payload.students)} students"}

@router.get("/students")
async def get_students_list(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN" or not current_user.instituteId:
        raise HTTPException(status_code=403, detail="Not authorized")

    institute_id = current_user.instituteId

    # 1. Registered Students
    registered = db.query(models.User).filter(
        models.User.instituteId == institute_id,
        models.User.role == "STUDENT"
    ).all()

    student_ids = [s.id for s in registered]

    # Batch fetch metrics for Registered students
    assessment_map = {}
    voice_map = {}
    if student_ids:
        assessments = db.query(models.Assessment).filter(models.Assessment.userId.in_(student_ids)).all()
        for a in assessments:
            assessment_map.setdefault(a.userId, []).append(a.quizScore)
            
        voices = db.query(models.VoiceAssessment).filter(models.VoiceAssessment.userId.in_(student_ids)).all()
        for v in voices:
            voice_map.setdefault(v.userId, []).append(v.quizScore)

    # 2. Invited (Pending) Students
    invited = db.query(models.StudentInvitation).filter(
        models.StudentInvitation.instituteId == institute_id,
        models.StudentInvitation.status == "PENDING"
    ).all()

    # Format result
    result = []
    import hashlib
    
    for s in registered:
        scores = assessment_map.get(s.id, [])
        p_score = round(sum(scores) / len(scores)) if scores else 0
        
        v_scores = voice_map.get(s.id, [])
        v_score = round(sum(v_scores) / len(v_scores)) if v_scores else 0
        
        result.append({
            "id": s.id,
            "name": s.name or s.email,
            "email": s.email,
            "rollNo": f"21B{hashlib.md5(s.id.encode()).hexdigest()[:5].upper()}", 
            "course": s.degree or "B.Tech",
            "branch": s.branch or "General",
            "pScore": p_score,
            "badges": (s.skills or [])[:3],
            "voiceScore": v_score,
            "star": round(p_score / 20) if p_score > 0 else 0,
            "status": "Registered"
        })

    for inv in invited:
        result.append({
            "id": inv.id,
            "name": inv.name or inv.email,
            "email": inv.email,
            "rollNo": inv.rollNo or "N/A",
            "course": inv.course or "N/A",
            "branch": inv.branch or "N/A",
            "pScore": 0,
            "badges": [],
            "voiceScore": 0,
            "star": 0,
            "status": "Invited"
        })

    return result

@router.post("/join")
async def join_institute(
    invite_code: str,
    background_tasks: BackgroundTasks,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    institute = db.query(models.Institute).filter(
        models.Institute.inviteCode == invite_code
    ).first()

    if not institute:
        raise HTTPException(status_code=404, detail="Invalid invite code")

    if current_user.instituteId == institute.id:
        return {"message": "You are already a member of this institute."}

    existing_request = db.query(models.InstituteJoinRequest).filter(
        models.InstituteJoinRequest.instituteId == institute.id,
        models.InstituteJoinRequest.studentId == current_user.id,
        models.InstituteJoinRequest.status == "PENDING"
    ).first()

    if existing_request:
        return {"message": "Your join request is already pending approval."}

    join_request = models.InstituteJoinRequest(
        id=str(uuid.uuid4()),
        instituteId=institute.id,
        studentId=current_user.id,
        status="PENDING"
    )
    db.add(join_request)
    db.commit()

    if institute.adminEmail:
        subject = f"New Join Request: {current_user.name or current_user.email}"
        content = f"""
        <p>Hello,</p>
        <p>A new student, <strong>{current_user.name or 'Unknown'}</strong> ({current_user.email}), has requested to join your institute using the invite code.</p>
        <p>You can approve or reject this request from your Margi dashboard notifications.</p>
        <p>Best,<br>The Margi Team</p>
        """
        schedule_email(background_tasks, institute.adminEmail, subject, content)

    return {"message": "Join request sent. Please wait for the institute's approval."}

@router.get("/requests")
async def get_join_requests(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN" or not current_user.instituteId:
        raise HTTPException(status_code=403, detail="Not authorized as Institute Admin")

    requests = db.query(models.InstituteJoinRequest).filter(
        models.InstituteJoinRequest.instituteId == current_user.instituteId,
        models.InstituteJoinRequest.status == "PENDING"
    ).all()

    return [
        {
            "id": r.id,
            "studentId": r.studentId,
            "studentName": r.student.name if r.student else None,
            "studentEmail": r.student.email if r.student else None,
            "createdAt": r.createdAt,
            "status": r.status
        } for r in requests
    ]

@router.post("/requests/{request_id}/approve")
async def approve_join_request(
    request_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN" or not current_user.instituteId:
        raise HTTPException(status_code=403, detail="Not authorized as Institute Admin")

    join_request = db.query(models.InstituteJoinRequest).filter(
        models.InstituteJoinRequest.id == request_id,
        models.InstituteJoinRequest.instituteId == current_user.instituteId
    ).first()

    if not join_request:
        raise HTTPException(status_code=404, detail="Join request not found")

    if join_request.status != "PENDING":
        raise HTTPException(status_code=400, detail="Request is already processed")

    join_request.status = "APPROVED"
    student = db.query(models.User).filter(models.User.id == join_request.studentId).first()
    if student:
        student.instituteId = join_request.instituteId

    db.commit()
    return {"message": "Request approved"}

@router.post("/requests/{request_id}/reject")
async def reject_join_request(
    request_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN" or not current_user.instituteId:
        raise HTTPException(status_code=403, detail="Not authorized as Institute Admin")

    join_request = db.query(models.InstituteJoinRequest).filter(
        models.InstituteJoinRequest.id == request_id,
        models.InstituteJoinRequest.instituteId == current_user.instituteId
    ).first()

    if not join_request:
        raise HTTPException(status_code=404, detail="Join request not found")

    if join_request.status != "PENDING":
        raise HTTPException(status_code=400, detail="Request is already processed")

    join_request.status = "REJECTED"
    db.commit()
    return {"message": "Request rejected"}

@router.get("/hiring-stats")
async def get_hiring_stats(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN" or not current_user.instituteId:
        raise HTTPException(status_code=403, detail="Not authorized")

    institute_id = current_user.instituteId
    
    # Get all students
    students = db.query(models.User.id).filter(
        models.User.instituteId == institute_id,
        models.User.role == "STUDENT"
    ).all()
    
    student_ids = [s.id for s in students]
    if not student_ids:
        return {
            "pipelineByCompany": [],
            "stageDistribution": {"applied": 0, "interviewing": 0, "offered": 0, "accepted": 0},
            "offerAutomation": {"autoSent": 0, "pending": 0, "accepted": 0}
        }

    # 1. Pipeline by Company
    job_apps = db.query(models.JobApplication).filter(
        models.JobApplication.userId.in_(student_ids)
    ).all()
    
    company_data = {}
    total_pipeline = {"applied": 0, "interviewing": 0, "offered": 0, "accepted": 0}
    
    for app in job_apps:
        comp = app.employerName or "Unknown"
        if comp not in company_data:
            company_data[comp] = {
                "name": comp,
                "logo": app.employerLogo,
                "openRoles": 0, # Placeholder/Logic
                "applied": 0,
                "interviewing": 0,
                "offered": 0,
                "accepted": 0,
                "jobIds": set()
            }
        
        company_data[comp]["jobIds"].add(app.jobId)
        
        status = (app.status or "").lower()
        if status in total_pipeline:
            company_data[comp][status] += 1
            total_pipeline[status] += 1
        elif status in ("applying", "applied"):
            company_data[comp]["applied"] += 1
            total_pipeline["applied"] += 1
    
    pipeline_by_company = []
    for name, data in company_data.items():
        # Heuristic for open roles based on unique job IDs we've seen
        data["openRoles"] = len(data["jobIds"])
        del data["jobIds"]
        pipeline_by_company.append(data)
        
    pipeline_by_company = sorted(pipeline_by_company, key=lambda x: -x["applied"])[:10]

    # 2. Offer Automation logic
    # autoSent = all offers
    # accepted = all accepted
    # pending = autoSent - accepted (approximation)
    auto_sent = total_pipeline["offered"] + total_pipeline["accepted"]
    accepted_offers = total_pipeline["accepted"]
    pending_response = total_pipeline["offered"]

    return {
        "pipelineByCompany": pipeline_by_company,
        "stageDistribution": total_pipeline,
        "offerAutomation": {
            "autoSent": auto_sent,
            "pending": pending_response,
            "accepted": accepted_offers
        }
    }

from pydantic import BaseModel
from datetime import datetime

class CampusEventCreate(BaseModel):
    title: str
    eventType: str
    eventDate: datetime
    company: str = None

@router.get("/events")
async def get_campus_events(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN" or not current_user.instituteId:
        raise HTTPException(status_code=403, detail="Not authorized")

    events = db.query(models.CampusEvent).filter(
        models.CampusEvent.instituteId == current_user.instituteId
    ).order_by(models.CampusEvent.eventDate.asc()).all()

    return [
        {
            "id": e.id,
            "title": e.title,
            "type": e.eventType,
            "date": e.eventDate.isoformat(),
            "company": e.company
        }
        for e in events
    ]

@router.post("/events")
async def create_campus_event(
    event_data: CampusEventCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN" or not current_user.instituteId:
        raise HTTPException(status_code=403, detail="Not authorized")

    new_event = models.CampusEvent(
        instituteId=current_user.instituteId,
        title=event_data.title,
        eventType=event_data.eventType,
        eventDate=event_data.eventDate,
        company=event_data.company
    )
    
    db.add(new_event)
    db.commit()
    db.refresh(new_event)
    
    return {
        "success": True,
        "event": {
            "id": new_event.id,
            "title": new_event.title,
            "type": new_event.eventType,
            "date": new_event.eventDate.isoformat(),
            "company": new_event.company
        }
    }

@router.post("/register")
async def register_institute(
    req: InstituteRegisterRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    existing = db.query(models.Institute).filter(models.Institute.adminEmail == req.adminEmail).first()
    if existing:
        raise HTTPException(status_code=400, detail="An institute with this email is already registered.")

    invite_code = generate_invite_code()
    while db.query(models.Institute).filter(models.Institute.inviteCode == invite_code).first():
        invite_code = generate_invite_code()

    new_institute = models.Institute(
        id=str(uuid.uuid4()),
        name=req.name,
        institutionType=req.institutionType,
        phone=req.phone,
        adminEmail=req.adminEmail,
        country=req.country,
        state=req.state,
        city=req.city,
        fullAddress=req.fullAddress,
        adminName=req.adminName,
        adminPhone=req.adminMobile,
        adminDesignation=req.adminDesignation,
        website=req.website,
        yearEstablished=req.yearEstablished,
        studentCount=req.studentCount,
        logoUrl=req.logoUrl,
        inviteCode=invite_code
    )

    db.add(new_institute)
    db.commit()
    db.refresh(new_institute)

    current_user.instituteId = new_institute.id
    current_user.role = "INSTITUTE_ADMIN"
    current_user.userType = "institute"
    current_user.industry = "Education"

    db.commit()

    return {"success": True, "instituteId": new_institute.id}

@router.get("/learning-stats")
async def get_learning_stats(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN" or not current_user.instituteId:
        raise HTTPException(status_code=403, detail="Not authorized")

    institute_id = current_user.instituteId
    
    # Get all students
    students = db.query(models.User).filter(
        models.User.instituteId == institute_id,
        models.User.role == "STUDENT"
    ).all()
    
    student_ids = [s.id for s in students]
    if not student_ids:
        return {
            "learningPushes": [],
            "skillDistribution": [],
            "careerRoadmaps": []
        }

    # 1. Mandatory Learning Pushes (Simulated from Assessment Categories)
    # Group assessments by category
    assessments = db.query(models.Assessment.category, models.Assessment.userId, models.Assessment.quizScore).filter(
        models.Assessment.userId.in_(student_ids)
    ).all()
    
    category_participation = {}
    for cat, uid, score in assessments:
        category_participation.setdefault(cat, {}).setdefault(uid, []).append(score)
        
    learning_pushes = []
    # Identify unique categories and calculate batch-level progress
    for cat, participations in category_participation.items():
        total_p_score = 0
        for uid, scores in participations.items():
            total_p_score += sum(scores) / len(scores)
        
        avg_progress = round(total_p_score / len(students)) if students else 0
        
        learning_pushes.append({
            "id": cat.lower().replace(" ", "-"),
            "title": cat,
            "subtitle": "All Batches",
            "progress": avg_progress,
            "isRequired": True
        })
    
    # Sort and take top 4 to match UI
    learning_pushes = sorted(learning_pushes, key=lambda x: -x["progress"])[:4]
    
    # Fallback if no assessments
    if not learning_pushes:
        learning_pushes = [
            {"id": "dsa", "title": "DSA Fundamentals", "subtitle": "B.Tech CSE - Sem 5", "progress": 0, "isRequired": True},
            {"id": "sys-design", "title": "System Design Basics", "subtitle": "M.Tech CSE", "progress": 0, "isRequired": True},
            {"id": "aptitude", "title": "Aptitude Training", "subtitle": "All Branches", "progress": 0, "isRequired": True},
            {"id": "comm", "title": "Communication Skills", "subtitle": "B.Tech ECE", "progress": 0, "isRequired": True},
        ]

    # 2. Skill Distribution by Branch
    all_skills = set()
    for s in students:
        for skill in (s.skills or []):
            all_skills.add(skill.lower())
    
    # Take top 6 skills for the chart
    top_skills_list = sorted(list(all_skills))[:6]
    
    branch_map = {}
    for s in students:
        branch = s.branch or "Other"
        if branch not in branch_map:
            branch_map[branch] = {"count": 0, "skill_counts": {}}
        branch_map[branch]["count"] += 1
        for skill in (s.skills or []):
            sk = skill.lower()
            if sk in top_skills_list:
                branch_map[branch]["skill_counts"][sk] = branch_map[branch]["skill_counts"].get(sk, 0) + 1
    
    skill_distribution = []
    for branch, data in branch_map.items():
        scores = {}
        for sk in top_skills_list:
            pct = round((data["skill_counts"].get(sk, 0) / data["count"]) * 100) if data["count"] > 0 else 0
            scores[sk] = pct
        skill_distribution.append({
            "branch": branch,
            "scores": scores
        })

    # 3. Career Roadmap Tracking
    # Group students by industry/target role
    career_map = {}
    for s in students:
        career = s.industry or "Software Engineer"
        if career not in career_map:
            career_map[career] = {"count": 0, "total_score": 0}
        
        career_map[career]["count"] += 1
        # Use a hypothetical readiness score (pScore)
        # For simplicity, we can reuse the average assessment score calculation if we had it per user
    
    # Get per-student pScore
    student_p_scores = {}
    for cat, uid, score in assessments:
        student_p_scores.setdefault(uid, []).append(score)
    
    for s in students:
        career = s.industry or "Software Engineer"
        scores = student_p_scores.get(s.id, [])
        avg_score = sum(scores) / len(scores) if scores else 0
        career_map[career]["total_score"] += avg_score

    career_roadmaps = []
    for name, data in career_map.items():
        avg_proficiency = round(data["total_score"] / data["count"]) if data["count"] > 0 else 0
        career_roadmaps.append({
            "name": name,
            "studentCount": data["count"],
            "proficiency": avg_proficiency
        })
    
    career_roadmaps = sorted(career_roadmaps, key=lambda x: -x["studentCount"])[:5]

    return {
        "learningPushes": learning_pushes,
        "skillDistribution": {
            "skills": top_skills_list,
            "data": skill_distribution
        },
        "careerRoadmaps": career_roadmaps
    }

@router.get("/me")
async def get_my_institute(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    if current_user.role != "INSTITUTE_ADMIN" or not current_user.instituteId:
        raise HTTPException(status_code=403, detail="Not authorized as Institute Admin")

    institute = db.query(models.Institute).filter(models.Institute.id == current_user.instituteId).first()
    if not institute:
        raise HTTPException(status_code=404, detail="Institute not found")

    return institute

@router.get("/academics")
def get_academics_stats(db: Session = Depends(base.get_db), current_user: models.User = Depends(get_current_user)):
    """
    Returns analytics for the Academics tab:
    - Student Projects
    - Certifications
    - Lectures & Faculty
    """
    if current_user.role != "INSTITUTE_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only institute admins can access this data"
        )
    
    institute_id = current_user.instituteId
    if not institute_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admin is not assigned to an institute"
        )

    # 1. Fetch Students to track their projects
    students = db.query(models.User.id, models.User.name).filter(
        models.User.instituteId == institute_id,
        models.User.role == "STUDENT"
    ).all()
    
    student_ids = [s.id for s in students]
    student_names = {s.id: s.name for s in students}

    # Fetch Top/Recent Student Projects
    projects = []
    if student_ids:
        db_projects = db.query(models.PortfolioProject).filter(
            models.PortfolioProject.userId.in_(student_ids)
        ).order_by(models.PortfolioProject.createdAt.desc()).limit(10).all()
        
        for p in db_projects:
            projects.append({
                "id": p.id,
                "title": p.name,
                "studentName": student_names.get(p.userId, "Unknown Student"),
                "techStack": p.techStack or [],
                "status": "Completed" if p.htmlUrl else "In Progress"
            })

    # 2. Fetch Certifications
    certs = db.query(models.InstituteCertification).filter(
        models.InstituteCertification.instituteId == institute_id
    ).order_by(models.InstituteCertification.enrolledCount.desc()).all()

    formatted_certs = [
        {
            "id": c.id,
            "name": c.name,
            "enrolled": c.enrolledCount,
            "completed": c.completedCount
        } for c in certs
    ]

    # 3. Fetch Faculty
    faculties = db.query(models.InstituteFaculty).filter(
        models.InstituteFaculty.instituteId == institute_id
    ).order_by(models.InstituteFaculty.name.asc()).all()

    formatted_faculty = [
        {
            "id": f.id,
            "name": f.name,
            "department": f.department,
            "modules": f.modules,
            "students": f.studentsCount
        } for f in faculties
    ]

    return {
        "projects": projects,
        "certifications": formatted_certs,
        "faculty": formatted_faculty
    }

@router.get("/reports")
def get_reports_stats(db: Session = Depends(base.get_db), current_user: models.User = Depends(get_current_user)):
    """
    Returns analytics for the Reports tab:
    - Campus Readiness Trend (historical assessment scores)
    - Skill Proficiency by Branch
    """
    if current_user.role != "INSTITUTE_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only institute admins can access this data"
        )
    
    institute_id = current_user.instituteId
    if not institute_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admin is not assigned to an institute"
        )

    students = db.query(models.User).filter(
        models.User.instituteId == institute_id,
        models.User.role == "STUDENT"
    ).all()
    
    student_ids = [s.id for s in students]

    # 1. Campus Readiness Trend
    from datetime import datetime
    import calendar
    from dateutil.relativedelta import relativedelta
    
    now = datetime.utcnow()
    months_labels = []
    # Last 8 months
    for i in range(7, -1, -1):
        dt = now - relativedelta(months=i)
        months_labels.append({"month_name": calendar.month_abbr[dt.month], "year": dt.year, "month": dt.month})
        
    assessments = []
    if student_ids:
        assessments = db.query(models.Assessment).filter(
            models.Assessment.userId.in_(student_ids)
        ).all()
        
    readiness_trend = []
    for m in months_labels:
        month_assessments = [a.quizScore for a in assessments if a.createdAt.month == m["month"] and a.createdAt.year == m["year"]]
        avg_score = sum(month_assessments) / len(month_assessments) if month_assessments else 0
        readiness_trend.append({
            "month": m["month_name"] + ("" if i < 7 else " (Current)"),
            "score": round(avg_score, 1)
        })

    # 2. Skill Proficiency by Branch
    all_skills = set()
    for s in students:
        for skill in (s.skills or []):
            all_skills.add(skill.strip())
            
    # Expected priority skills from design, fall back to top skills found in DB
    priority_skills = ["Python", "Java", "ML/AI", "React", "Embedded", "Cloud/AWS"]
    available_priority = [s for s in priority_skills if s.lower() in [ask.lower() for ask in all_skills]]
    
    if len(available_priority) < 6:
        other_skills = [sk for sk in all_skills if sk.lower() not in [p.lower() for p in priority_skills]]
        # sort by frequency would be better, but simple sort works for now as fallback
        top_skills_list = available_priority + sorted(other_skills)[:6 - len(available_priority)]
    else:
        top_skills_list = available_priority[:6]
        
    if not top_skills_list:
        top_skills_list = priority_skills # Fallback if purely empty DB
        
    branch_map = {}
    for s in students:
        branch = s.branch or "Unknown"
        if branch not in branch_map:
            branch_map[branch] = {"count": 1, "skills": {}}
        else:
            branch_map[branch]["count"] += 1
            
        for skill in (s.skills or []):
            for ts in top_skills_list:
                if skill.lower() == ts.lower():
                    branch_map[branch]["skills"][ts] = branch_map[branch]["skills"].get(ts, 0) + 1
                    
    skill_proficiency = []
    for skill in top_skills_list:
        skill_data = {"skill": skill}
        for branch, b_data in branch_map.items():
            pct = round((b_data["skills"].get(skill, 0) / b_data["count"]) * 100) if b_data["count"] > 0 else 0
            skill_data[branch] = pct
        skill_proficiency.append(skill_data)
        
    branches = list(branch_map.keys())

    return {
        "readinessTrend": readiness_trend,
        "skillProficiency": skill_proficiency,
        "branches": branches
    }

@router.get("/communication")
def get_communication_stats(db: Session = Depends(base.get_db), current_user: models.User = Depends(get_current_user)):
    """
    Returns analytics for the Communication tab:
    - Demand Side (Companies)
    - Faculty directory
    """
    if current_user.role != "INSTITUTE_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only institute admins can access this data"
        )
    
    institute_id = current_user.instituteId
    if not institute_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admin is not assigned to an institute"
        )

    companies = db.query(models.InstituteCompany).filter(
        models.InstituteCompany.instituteId == institute_id
    ).order_by(models.InstituteCompany.createdAt.desc()).all()
    
    faculty = db.query(models.InstituteFaculty).filter(
        models.InstituteFaculty.instituteId == institute_id
    ).order_by(models.InstituteFaculty.createdAt.desc()).all()
    
    formatted_companies = [
        {
            "id": c.id,
            "name": c.name,
            "hrName": c.hrName or "HR Team",
            "email": c.email or f"campus@{c.name.lower().replace(' ', '')}.com",
            "phone": c.phone or "",
            "status": c.status or "Active"
        } for c in companies
    ]
    
    formatted_faculty = [
        {
            "id": f.id,
            "name": f.name,
            "department": f.department,
            "email": f.email or f"{f.name.split(' ')[0].lower()}@institute.edu",
            "phone": f.phone or ""
        } for f in faculty
    ]
    
    return {
        "companies": formatted_companies,
        "faculty": formatted_faculty
    }

class SettingsUpdatePayload(BaseModel):
    minCgpa: Optional[float] = None
    allowBacklogStudents: Optional[bool] = None
    autoSendOffers: Optional[bool] = None
    emailNotifications: Optional[bool] = None
    whatsappAlerts: Optional[bool] = None

@router.get("/control-center")
def get_control_center(db: Session = Depends(base.get_db), current_user: models.User = Depends(get_current_user)):
    """
    Returns settings and active job descriptions for the Control Center tab.
    """
    if current_user.role != "INSTITUTE_ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    
    institute_id = current_user.instituteId
    if not institute_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No institute assigned")

    institute = db.query(models.Institute).filter(models.Institute.id == institute_id).first()
    if not institute:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institute not found")

    jobs = db.query(models.InstituteJob).filter(
        models.InstituteJob.instituteId == institute_id
    ).order_by(models.InstituteJob.createdAt.desc()).all()
    
    formatted_jobs = [
        {
            "id": j.id,
            "title": j.title,
            "status": j.status
        } for j in jobs
    ]

    settings = {
        "minCgpa": institute.minCgpa if institute.minCgpa is not None else 7.0,
        "allowBacklogStudents": bool(institute.allowBacklogStudents),
        "autoSendOffers": institute.autoSendOffers if institute.autoSendOffers is not None else True,
        "emailNotifications": institute.emailNotifications if institute.emailNotifications is not None else True,
        "whatsappAlerts": institute.whatsappAlerts if institute.whatsappAlerts is not None else True
    }
    
    return {
        "settings": settings,
        "jobs": formatted_jobs
    }

@router.post("/control-center/settings")
def update_control_center_settings(payload: SettingsUpdatePayload, db: Session = Depends(base.get_db), current_user: models.User = Depends(get_current_user)):
    """
    Updates the Control Center settings.
    """
    if current_user.role != "INSTITUTE_ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
        
    institute_id = current_user.instituteId
    institute = db.query(models.Institute).filter(models.Institute.id == institute_id).first()
    if not institute:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institute not found")

    if payload.minCgpa is not None:
        institute.minCgpa = payload.minCgpa
    if payload.allowBacklogStudents is not None:
        institute.allowBacklogStudents = payload.allowBacklogStudents
    if payload.autoSendOffers is not None:
        institute.autoSendOffers = payload.autoSendOffers
    if payload.emailNotifications is not None:
        institute.emailNotifications = payload.emailNotifications
    if payload.whatsappAlerts is not None:
        institute.whatsappAlerts = payload.whatsappAlerts
        
    db.commit()
    
    return {"message": "Settings updated successfully"}