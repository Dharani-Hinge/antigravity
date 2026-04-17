from fastapi import APIRouter, Depends , BackgroundTasks, HTTPException
from app.api.deps import get_current_user
from app.db import models,base
from app.services.insight_service import generativeai_industry_trends, generate_skill_recommendations
from app.core.redis import get_cache, set_cache
from sqlalchemy.orm import Session
import json
import datetime
import uuid

router = APIRouter()

# Predefined specialization/role mapping per industry
INDUSTRY_SPECIALIZATIONS = {
    "IT, Software & Tech Services": ["Junior Developer (Frontend/Backend)", "QA Tester", "Associate System Admin", "Support Engineer", "Full Stack Developer", "DevOps Engineer", "Cloud Architect", "Cybersecurity Analyst", "Database Admin", "CTO", "VP of Engineering", "Enterprise Architect", "Principal Security Consultant", "IT Director"],
    "AI, Robotics & Deep Tech": ["AI Trainee", "Junior Data Analyst", "Robotics Technician", "Junior Firmware Engineer", "Machine Learning Engineer (MLOps)", "Computer Vision Specialist", "NLP Scientist", "Robotics Systems Integrator", "Chief AI Officer (CAIO)", "Research Lead", "Quantum Computing Scientist", "Deep Tech Architect"],
    "BFSI (Banking, Financial Services & Insurance)": ["Relationship Manager", "Credit Analyst Trainee", "Insurance Agent", "Operations Associate", "Investment Banker", "Risk Manager", "Actuary", "Fintech Product Manager", "Portfolio Manager", "CFO", "Chief Risk Officer (CRO)", "Wealth Management Director", "Head of Digital Banking"],
    "Healthcare, Pharma & Biotech": ["Lab Technician", "Medical Representative", "Junior Researcher", "Clinical Data Coordinator", "Pharmacovigilance Scientist", "Regulatory Affairs Specialist", "Biomedical Engineer", "Clinical Trial Manager", "Medical Director", "Chief Scientist", "Head of R&D", "Bioinformatics Lead", "Public Health Consultant"],
    "Manufacturing & Automotive (inc. EV/Green Tech)": ["Graduate Engineer Trainee (GET)", "Production Associate", "Quality Control Inspector", "EV Powertrain Engineer", "Battery Management System (BMS) Specialist", "Lean Manufacturing Lead", "Plant Head", "Chief EV Architect", "Supply Chain Director", "Sustainability (ESG) Officer"],
    "Core Infrastructure (Construction, Civil, Mining)": ["Site Engineer", "Junior Surveyor", "Mining Technician", "Drafter (AutoCAD/BIM)", "Structural Engineer", "Geotechnical Consultant", "Project Manager", "Mine Planning Engineer", "Chief Engineer", "Infrastructure Project Director", "Principal Geologist", "Urban Planner"],
    "E-commerce & Retail": ["Catalog Associate", "Customer Success Executive", "Management Trainee (Retail)", "E-commerce Specialist", "Category Manager", "Digital Marketing Lead", "Supply Chain Optimizer", "Head of E-commerce", "Chief Merchandising Officer", "Operations Director", "Omni-channel Strategist"],
    "EdTech & Education": ["Content Associate", "Academic Counselor", "E-learning Facilitator", "Instructional Designer", "LMS Administrator", "Curriculum Developer", "Educational Consultant", "Chief Learning Officer (CLO)", "Product Head (EdTech)", "Dean/Principal", "Strategy Lead"],
    "Digital Media, Gaming & Entertainment": ["Junior Game Designer", "Content Creator", "Video Editor", "Social Media Associate", "VFX Artist", "Game Developer (Unreal/Unity)", "Animator", "Digital PR Strategist", "Sound Engineer", "Creative Director", "Studio Head", "Executive Producer", "Media Mogul/Communications Lead"],
    "FMCG (Fast Moving Consumer Goods)": ["Sales Executive", "Assistant Brand Manager", "Procurement Associate", "Food Technologist", "Area Sales Manager", "Product Development Lead", "Trade Marketing Manager", "Demand Planner", "National Sales Head", "Chief Marketing Officer (CMO)", "Regional Director", "Distribution Head"],
}

@router.get("/trends")
async def get_industry_trends(current_user: models.User = Depends(get_current_user), db:Session = Depends(base.get_db)):
    # Pass specialization to get_market_pulse
    data = await get_market_pulse(
        industry=current_user.industry, 
        location="Global", 
        specialization=current_user.specialization,
        current_user=current_user, 
        db=db
    )
    if "message" in data: return data
    
    # Fix the mapping: Trending Roles should be the names of the roles from salaryRanges
    salary_ranges = data.get("salaryRanges", [])
    trending_roles = [r.get("role") for r in salary_ranges if r.get("role")]
    
    # Fallback if no roles found (shouldn't happen with updated prompt)
    if not trending_roles:
        trending_roles = data.get("keyTrends", [])

    print(f"[DEBUG] Trending Roles for {current_user.industry}: {trending_roles}")
    return {
        "trendingRoles": trending_roles,
        "salaryData": salary_ranges[0] if salary_ranges else None
    }

@router.get("/skills")
async def get_industry_skills(current_user: models.User = Depends(get_current_user), db:Session = Depends(base.get_db)):
    
    # Determine experience: students are always 0
    is_student = getattr(current_user, 'userType', None) == 'student'
    experience = 0 if is_student else (current_user.experience if current_user.experience is not None else 0)
    
    # All skills the user entered
    user_skills = list(current_user.skills) if current_user.skills else []
    
    # Primary skill = first skill entered
    primary_skill = user_skills[0] if user_skills else "N/A"
    
    # Role = specialization selected during onboarding
    role = current_user.specialization or current_user.industry or "Professional"
    
    print(f"[DEBUG] Generating skill recommendations for: role={role}, exp={experience}, skills={user_skills}")
    
    try:
        upgrade_skills = await generate_skill_recommendations(
            industry=current_user.industry,
            specialization=current_user.specialization,
            experience=experience,
            skills=user_skills,
            currency=current_user.expectedCurrency or "INR"
        )
    except Exception as e:
        print(f"[ERROR] Skill recommendation failed: {e}")
        upgrade_skills = []

    return {
        "currentStatus": {
            "industry": current_user.industry,
            "role": role,
            "experience": experience,
            "primarySkill": primary_skill
        },
        "upgradeSkills": upgrade_skills
    }

@router.get("/{industry:path}")
async def get_market_pulse(industry:str, location:str = "Global", specialization: str = None, current_user: models.User = Depends(get_current_user), db:Session = Depends(base.get_db)):
    
    # 1. Gather personalized fields
    currency = current_user.expectedCurrency if hasattr(current_user, 'expectedCurrency') and current_user.expectedCurrency else "INR"
    skills = current_user.skills if hasattr(current_user, 'skills') and current_user.skills else []
    
    # 2. Get allowed roles for this industry (from predefined mapping)
    allowed_roles = INDUSTRY_SPECIALIZATIONS.get(industry, [])
    
    # 3. Build a highly unique cache key matching the prompt parameters
    skills_key = "_".join(sorted(skills)) if skills else "none"
    cache_key = f"insight_v2:{industry}:{specialization or 'general'}:{currency}:{skills_key}:{location}"

    # 4. Check Redis exclusively for personalized insight cache
    cached = await get_cache(cache_key)
    if cached:
        next_update_str = cached.get("nextUpdate")
        is_expired = False
        
        if next_update_str:
            try:
                next_update = datetime.datetime.fromisoformat(next_update_str.replace("Z", "+00:00"))
                if datetime.datetime.now(datetime.timezone.utc) > next_update:
                    is_expired = True
            except Exception:
                is_expired = True
        else:
            is_expired = True
            
        if not is_expired:
            return cached

    # 5. Check Database as persistent fallback
    if current_user.dashboardInsights:
        saved_data = current_user.dashboardInsights
        next_update_str = saved_data.get("nextUpdate")
        is_expired = False
        
        if next_update_str:
            try:
                # Handle ISO format Z suffix if present
                next_update = datetime.datetime.fromisoformat(next_update_str.replace("Z", "+00:00"))
                if datetime.datetime.now(datetime.timezone.utc) > next_update:
                    is_expired = True
            except Exception:
                is_expired = True
        else:
            # Legacy data without nextUpdate
            is_expired = True

        if not is_expired:
            print(f"[DEBUG] insight found in DB for {current_user.email}, restoring to Redis.")
            await set_cache(cache_key, saved_data, expire_seconds=604800)
            return saved_data

    # 6. Trigger highly personalized AI generation
    print(f"[DEBUG] insight missing or expired everywhere, triggering personalized AI for {cache_key}")
    try:
        data = await generativeai_industry_trends(
            industry=industry, 
            location=location, 
            specialization=specialization, 
            currency=currency, 
            skills=list(skills),
            allowed_roles=allowed_roles
        )
        
        # Calculate next update (7 days from now)
        next_update_dt = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=7)
        data["nextUpdate"] = next_update_dt.isoformat()

        # 7. Save to DB
        current_user.dashboardInsights = data
        db.commit()
        
        # 8. Save to Redis for 7 days (86400 * 7 seconds = 604800)
        await set_cache(cache_key, data, expire_seconds=604800)
        return data
        
    except Exception as e:
        print(f"Error generating insight: {e}")
        raise HTTPException(status_code=500, detail=f"Personalized Insight generation failed: {str(e)}")