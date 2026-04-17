import asyncio
import os
from arq import Worker
from app.core.queue import redis_settings
from app.db.base import SessionLocal
from app.db import models
from app.services.insight_service import generativeai_industry_trends
from app.services.badge_service import calculate_percentile
import uuid
import datetime

async def generate_industry_insights(ctx, industry: str, location: str = "Global"):
    """
    Background worker task to generate industry insights periodically.
    """
    db = SessionLocal()
    try:
        print(f"[WORKER] Generating industry insights for {industry} in {location}...")
        ai_data = await generativeai_industry_trends(industry, location, None)
        
        # Check if exists
        insight = db.query(models.IndustryInsight).filter(
            models.IndustryInsight.industry == industry,
            models.IndustryInsight.location == location
        ).first()

        if insight:
            insight.salaryRanges = ai_data.get("salaryRanges", [])
            insight.growthRate = ai_data.get("growthRate", 0.0)
            insight.demandLevel = ai_data.get("demandLevel", "MEDIUM")
            insight.topSkills = ai_data.get("topSkills", [])
            insight.marketOutlook = ai_data.get("marketOutlook", "NEUTRAL")
            insight.keyTrends = ai_data.get("keyTrends", [])
            insight.recommendedSkills = ai_data.get("recommendedSkills", [])
            insight.nextUpdate = datetime.datetime.now(datetime.UTC) + datetime.timedelta(days=30)
            insight.lastUpdated = datetime.datetime.now(datetime.UTC)
        else:
            new_insight = models.IndustryInsight(
                id=str(uuid.uuid4()),
                industry=industry,
                location=location,
                salaryRanges=ai_data.get("salaryRanges", []),
                growthRate=ai_data.get("growthRate", 0.0),
                demandLevel=ai_data.get("demandLevel", "MEDIUM"),
                topSkills=ai_data.get("topSkills", []),
                marketOutlook=ai_data.get("marketOutlook", "NEUTRAL"),
                keyTrends=ai_data.get("keyTrends", []),
                recommendedSkills=ai_data.get("recommendedSkills", []),
                nextUpdate=datetime.datetime.now(datetime.UTC) + datetime.timedelta(days=30),
                lastUpdated=datetime.datetime.now(datetime.UTC)
            )
            db.add(new_insight)
        
        db.commit()
        print(f"[WORKER] Successfully generated and saved insights for {industry}.")
    except Exception as e:
        db.rollback()
        print(f"[WORKER ERROR] Failed to generate insights: {e}")
    finally:
        db.close()

async def onboarding_coach(ctx, user_id: str):
    """
    Background worker task to generate onboarding milestones (Roadmap).
    """
    db = SessionLocal()
    try:
        print(f"[WORKER] Running onboarding coach for user {user_id}...")
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if not user:
            return

        # Simple milestone logic for now
        existing = db.query(models.CareerMilestone).filter(models.CareerMilestone.userId == user_id).count()
        week_num = existing + 1

        new_milestone = models.CareerMilestone(
            id=str(uuid.uuid4()),
            userId=user_id,
            week=week_num,
            title=f"Week {week_num} Action Plan",
            content="Engage with the platform to improve your skills and apply to new roles recommended for your industry.",
            status="PENDING"
        )
        db.add(new_milestone)
        db.commit()
        print(f"[WORKER] Successfully created milestone for user {user_id}.")
    except Exception as e:
        db.rollback()
        print(f"[WORKER ERROR] Failed to run onboarding coach: {e}")
    finally:
        db.close()

async def analyze_user_growth(ctx, user_id: str):
    """
    Background task to analyze user growth and issue verification badges.
    """
    db = SessionLocal()
    try:
        print(f"[WORKER] Analyzing user growth for {user_id}...")
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if not user or not user.industry:
            return

        if user.learnabilityScore is None:
            user.learnabilityScore = 50.0  # default baseline

        percentile = calculate_percentile(db, user.learnabilityScore, user.industry)
        
        existing_badge = db.query(models.VerificationBadge).filter_by(
            userId=user.id, 
            roleNiche=user.industry
        ).first()
        
        if existing_badge:
            existing_badge.percentileRank = percentile
        else:
            new_badge = models.VerificationBadge(
                id=str(uuid.uuid4()),
                userId=user.id,
                uniqueShareableId=f"BADGE-{uuid.uuid4().hex[:8].upper()}",
                percentileRank=percentile,
                roleNiche=user.industry
            )
            db.add(new_badge)
        
        db.commit()
        print(f"[WORKER] Successfully analyzed user growth for {user_id}.")
    except Exception as e:
        db.rollback()
        print(f"[WORKER ERROR] Failed to analyze user growth: {e}")
    finally:
        db.close()

async def agentic_job_search(ctx, user_id: str):
    """
    Background task to search for jobs matching the user's profile and save as JobDrafts.
    """
    db = SessionLocal()
    try:
        print(f"[WORKER] Running agentic job search for {user_id}...")
        # Placeholder for complex agentic job search logic
        # For now, it could be implemented by calling external APIs and saving to JobDraft
        print(f"[WORKER] Job search completed for {user_id}.")
    except Exception as e:
        print(f"[WORKER ERROR] Job search failed: {e}")
    finally:
        db.close()

class WorkerSettings:
    functions = [
        generate_industry_insights,
        onboarding_coach,
        analyze_user_growth,
        agentic_job_search
    ]
    redis_settings = redis_settings

# Run the worker via: 
# set PYTHONPATH=.
# arq app.worker_main.WorkerSettings
