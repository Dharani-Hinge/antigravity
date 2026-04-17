import os
import json
from google import genai
from fastapi import HTTPException
import datetime
import uuid
from sqlalchemy.orm import Session
from app.db import models

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

async def generate_career_milestones_ai(industry: str, experience: int, role: str) -> list:
    """
    Uses Gemini to generate a highly personalized 12-week career roadmap.
    """
    prompt = f"""
    You are an expert career coach and engineering manager. 
    Create a 12-week actionable career progression and upskilling plan for a professional in the '{industry}' industry.
    They are working as a '{role}' and have {experience} years of experience.

    Return a strictly formatted JSON array of exactly 12 objects. Do NOT include markdown formatting (like ```json).
    Each object must match this structure exactly:
    [
        {{
            "week": 1,
            "title": "<Short action-oriented title, e.g., 'Master Advanced FastApi'>",
            "content": "<1-2 sentences of specific, highly-technical, actionable advice for this week>"
        }},
        ...
    ]
    """

    try:
        # gemini-1.5-flash is perfect here for fast JSON generation
        response = client.models.generate_content(
            model='gemini-3.1-flash-lite',
            contents=prompt,
        )
        
        text = response.text.strip()
        if text.startswith("```json"):
            text = text[7:-3].strip()
        elif text.startswith("```"):
            text = text[3:-3].strip()
            
        milestones_data = json.loads(text)
        return milestones_data
        
    except Exception as e:
        print(f"Gemini API Error (Milestone Gen): {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to generate personalized career milestones.")

async def create_user_milestones(db: Session, user_id: str, industry: str, experience: int, role: str) -> bool:
    """
    Generates custom milestones via AI and saves them directly to the database.
    """
    # Check if user already has an active coaching plan to prevent overwrites
    existing = db.query(models.CareerMilestone).filter(models.CareerMilestone.userId == user_id).first()
    if existing:
        return False 
    
    # Fetch the AI data
    milestones_data = await generate_career_milestones_ai(industry, experience, role)
    
    # Create the DB records
    for item in milestones_data:
        milestone = models.CareerMilestone(
            id=str(uuid.uuid4()),
            userId=user_id,
            week=item.get("week"),
            title=item.get("title"),
            content=item.get("content"),
            status="COMPLETED" if item.get("week") == 1 else "PENDING",
            createdAt=datetime.datetime.now(datetime.UTC),
            updatedAt=datetime.datetime.now(datetime.UTC)
        )
        db.add(milestone)
    
    db.commit()
    return True