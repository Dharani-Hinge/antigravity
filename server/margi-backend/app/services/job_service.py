"""
Job Service — RapidAPI JSearch Integration
Fetches personalized job listings based on user onboarding profile.
Results are cached in Redis for 7 days, shared across users with the
same industry + specialization + experience tier combination to
minimize RapidAPI quota usage.
"""

import os
import json
import hashlib
import httpx
from app.core.redis import get_cache, set_cache

# NOTE: Don't cache at module level — read at runtime so dotenv is already loaded.
JSEARCH_HOST = "jsearch.p.rapidapi.com"
JSEARCH_BASE = "https://jsearch.p.rapidapi.com/search"
CACHE_TTL = 3 * 24 * 60 * 60   # 3 days in seconds


def _get_experience_tier(experience: int | None) -> str:
    """Classify experience into a named tier for cache keying."""
    if experience is None or experience == 0:
        return "no_experience"
    elif experience <= 3:
        return "under_3_years"
    else:
        return "over_3_years"


def _build_jsearch_params(user, location=None, role=None) -> dict:
    """
    Build JSearch API query parameters based on user's onboarding data.
    
    Personalization rules:
      • student        → INTERN jobs, no_experience
      • fresher        → FULLTIME / PARTTIME, no_experience
      • professional   → FULLTIME, under/over 3 yrs experience filter
    """
    user_type = (user.userType or "").lower()
    experience = user.experience or 0

    # Build search query from specialization > industry > "jobs"
    query_terms = []
    
    if role:
        query_terms.append(role)
    elif user.specialization:
        query_terms.append(user.specialization)
    elif user.industry:
        query_terms.append(user.industry)
    
    if user_type == "student":
        query_terms.append("internship")
        employment_types = "INTERN"
        job_requirements = "no_experience"
    elif user_type == "fresher" or (user_type != "professional" and user.isGraduated):
        query_terms.append("entry level")
        employment_types = "FULLTIME,PARTTIME"
        job_requirements = "no_experience"
    else:
        # Professional
        if experience > 3:
            query_terms.append("senior")
            job_requirements = "more_than_3_years_experience"
        elif experience > 0:
            query_terms.append("mid level")
            job_requirements = "under_3_years_experience"
        else:
            query_terms.append("entry level")
            job_requirements = "no_experience"
        employment_types = "FULLTIME"

    query = " ".join(query_terms) if query_terms else "technology jobs"
    # Replace hyphens with spaces for better JSearch query parsing
    query = query.replace("-", " ")

    params = {
        "query": query,
        "num_pages": "2",
        "page": "1",
        "employment_types": employment_types,
    }

    search_location = location or user.location

    if search_location and search_location.lower() not in ("remote", ""):
        params["location"] = search_location
    else:
        params["remote_jobs_only"] = "true"

    return params


def _make_cache_key(user, location=None, role=None) -> str:
    """
    Build a deterministic Redis cache key from the user's job-defining
    profile attributes so that different users sharing the same profile
    (industry + specialization + experience + userType + location + filters) reuse
    the same cached result set.
    """
    user_type = (user.userType or "fresher").lower()
    industry = (user.industry or "general").lower()
    specialization = (user.specialization or industry).lower()
    exp_tier = _get_experience_tier(user.experience)
    
    # Use effective location and role for cache key
    eff_location = (location or user.location or "remote").lower()
    eff_role = (role or specialization).lower()

    raw = f"{user_type}|{industry}|{eff_role}|{exp_tier}|{eff_location}"
    hashed = hashlib.sha256(raw.encode()).hexdigest()[:16]
    return f"jobs:v1:{hashed}"


async def fetch_recommended_jobs(user, location=None, role=None) -> list[dict]:
    """
    Return a list of job dicts for the given user.
    Reads from Redis cache first; on a miss, calls JSearch API and
    stores the result with a 7-day TTL.
    """
    cache_key = _make_cache_key(user, location=location, role=role)

    # Check cache
    cached = await get_cache(cache_key)
    if cached:
        print(f"[job_service] Cache HIT for key {cache_key[:20]}... ({len(cached)} jobs)")
        return cached

    # --- Live API call ---
    params = _build_jsearch_params(user, location=location, role=role)
    api_key = os.getenv("RAPIDAPI_KEY", "")  # Read at runtime, not import time
    if not api_key:
        print("[job_service] ERROR: RAPIDAPI_KEY is not set in environment variables")
        return []

    headers = {
        "X-RapidAPI-Key": api_key,
        "X-RapidAPI-Host": JSEARCH_HOST,
    }
    print(f"[job_service] Calling JSearch: query='{params.get('query')}' types='{params.get('employment_types')}'")

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(JSEARCH_BASE, params=params, headers=headers)
            print(f"[job_service] JSearch status: {response.status_code}")
            if response.status_code != 200:
                print(f"[job_service] JSearch error body: {response.text[:400]}")
                return []
            data = response.json()
            
            # --- Fallback logic for Remote filter ---
            raw_jobs = data.get("data", [])
            if not raw_jobs and params.get("remote_jobs_only") == "true":
                print(f"[job_service] No remote results for '{params.get('query')}'. Retrying WITHOUT remote filter...")
                params.pop("remote_jobs_only")
                response = await client.get(JSEARCH_BASE, params=params, headers=headers)
                print(f"[job_service] JSearch fallback status: {response.status_code}")
                if response.status_code == 200:
                    data = response.json()
                    raw_jobs = data.get("data", [])
    except Exception as e:
        print(f"[job_service] RapidAPI request failed ({type(e).__name__}): {e}")
        return []

    # raw_jobs is now either the remote results, fallback results, or empty
    
    # Normalize to a consistent shape for the frontend
    jobs = [
        {
            "job_id": job.get("job_id"),
            "job_title": job.get("job_title"),
            "employer_name": job.get("employer_name"),
            "employer_logo": job.get("employer_logo"),
            "job_description": (job.get("job_description") or "")[:600],
            "job_city": job.get("job_city"),
            "job_country": job.get("job_country"),
            "job_state": job.get("job_state"),
            "job_is_remote": job.get("job_is_remote", False),
            "job_employment_type": job.get("job_employment_type"),
            "job_apply_link": job.get("job_apply_link"),
            "job_posted_at_datetime_utc": job.get("job_posted_at_datetime_utc"),
            "job_min_salary": job.get("job_min_salary"),
            "job_max_salary": job.get("job_max_salary"),
            "job_salary_currency": job.get("job_salary_currency"),
            "job_salary_period": job.get("job_salary_period"),
            "job_required_experience_in_months": job.get("job_required_experience", {}).get("required_experience_in_months"),
        }
        for job in raw_jobs
    ]

    # --- Cache write (7 days) ---
    if jobs:
        await set_cache(cache_key, jobs, expire_seconds=CACHE_TTL)

    return jobs
