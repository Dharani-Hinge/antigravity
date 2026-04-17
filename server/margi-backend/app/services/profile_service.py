from app.db import models

def calculate_profile_score(user: models.User) -> int:
    """
    Calculates a profile completeness score from 0 to 100.
    """
    score = 0
    # Weighted fields
    weights = {
        "name": 10,
        "industry": 15,
        "specialization": 15,
        "skills": 20, # Must have at least one skill
        "experience": 10,
        "bio": 10,
        "learnabilityScore": 20 # Have they taken an assessment yet?
    }

    if user.name: score += weights["name"]
    if user.industry: score += weights["industry"]
    if user.specialization: score += weights["specialization"]
    if user.skills and len(user.skills) > 0: score += weights["skills"]
    if user.experience is not None: score += weights["experience"]
    if user.bio: score += weights["bio"]
    if user.learnabilityScore and user.learnabilityScore > 0: score += weights["learnabilityScore"]

    return score

def analyze_skill_gap(user_skills: list, market_skills: list) -> dict:
    """
    Compares user skills against market demand to identify gaps.
    """
    user_set = set(s.lower() for s in user_skills)
    market_set = set(s.lower() for s in market_skills)
    
    missing = list(market_set - user_set)
    matching = list(market_set & user_set)
    
    # Calculate a simple match percentage
    match_score = 0
    if market_set:
        match_score = (len(matching) / len(market_set)) * 100
        
    return {
        "match_score": round(match_score, 1),
        "missing_skills": missing,
        "matching_skills": matching
    }