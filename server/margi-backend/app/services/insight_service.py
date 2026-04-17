from google import genai
import os
import json
import asyncio
from dotenv import load_dotenv

load_dotenv()

# Initialize Client
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

async def generate_skill_recommendations(industry: str, specialization: str, experience: int, skills: list, currency: str = "INR"):
    """Generate a prioritized, ordered list of skills to learn based on the user's full profile."""
    
    all_skills = ", ".join(skills) if skills else "None specified"
    exp_context = "a student (0 years of experience)" if experience == 0 else f"a professional with {experience} year(s) of experience"
    
    prompt = f"""
    You are a senior career coach. Analyze this user's profile and generate a personalized, ORDERED list of skills they should learn to advance their career.

    USER PROFILE:
    - Industry: {industry}
    - Current Role / Specialization: {specialization or "Not specified"}
    - Experience Level: {exp_context}
    - All Current Skills: {all_skills}

    TASK: Based on the user's CURRENT skills, SPECIALIZATION, and EXPERIENCE level, identify which important skills they are MISSING and would benefit most from learning.

    Rules:
    1. Do NOT recommend skills the user already has (listed in "All Current Skills").
    2. Order recommendations from MOST important to LEAST important for career advancement.
    3. Tailor recommendations specifically to the {specialization or industry} role.
    4. Consider the user's experience level — recommend beginner-friendly foundational skills if they have 0-2 years, intermediate/advanced skills for 3-7 years, and leadership/architecture level skills for 8+ years.
    5. Provide exactly 6-8 skills.

    Return ONLY a JSON object with this structure:
    {{
      "upgradeSkills": ["skill1", "skill2", "skill3", "skill4", "skill5", "skill6"]
    }}

    The list must be ordered from highest to lowest priority for career growth.
    """
    
    model_names = ['gemini-3.1-flash-lite', 'gemini-3-flash', 'gemini-3.1-pro', 'gemini-2.5-flash-lite']
    last_error = None
    
    for model_name in model_names:
        try:
            response = await client.aio.models.generate_content(
                model=model_name,
                contents=prompt
            )
            if not response or not response.text:
                continue
            text = response.text
            if text.startswith("```json"):
                text = text[7:-3].strip()
            elif text.startswith("```"):
                text = text[3:-3].strip()
            result = json.loads(text)
            return result.get("upgradeSkills", [])
        except Exception as e:
            last_error = e
            if "429" in str(e):
                await asyncio.sleep(2)
            continue
    
    raise last_error

async def generativeai_industry_trends(industry: str, location: str, specialization: str = None, currency: str = "INR", skills: list = None, allowed_roles: list = None):
    spec_context = f" focusing on the {specialization} specialization" if specialization and specialization != "Other" else ""
    skills_context = f" The user currently has the following skills: {', '.join(skills)}." if skills else ""
    
    # Build the roles constraint from the industry's predefined roles
    if allowed_roles and len(allowed_roles) > 0:
        roles_list = ", ".join(f'"{r}"' for r in allowed_roles)
        roles_constraint = f"""
    - CRITICAL: The "salaryRanges" roles MUST be chosen ONLY from this predefined list for the {industry} industry: [{roles_list}].
    - Pick 5-7 roles from that list that are most in-demand and trending right now. Do NOT invent new job titles outside this list.
    """
    else:
        roles_constraint = f"""
    - In "salaryRanges", provide 5-7 specific Job Titles that are currently trending in the {industry} industry.
    """
    
    prompt = f"""
    Provide a highly personalized market pulse report for a professional in the {industry} industry in {location}{spec_context}.
    {skills_context}

    Return ONLY a JSON object matching this structure:
    {{
      "salaryRanges": [
        {{ "role": "string", "min": number, "max": number, "median": number }}
      ],
      "growthRate": number,
      "demandLevel": "HIGH", "MEDIUM", or "LOW",
      "topSkills": ["string"],
      "marketOutlook": "POSITIVE", "NEGATIVE", or "NEUTRAL",
      "keyTrends": ["string"],
      "recommendedSkills": ["string"],
      "salaryCurrency": "{currency}",
      "salaryFrequency": "string (e.g. Lakhs, Thousands, PA, per hour)"
    }}
    Important: 
    {roles_constraint}
    - Base the salaries on the currency '{currency}'. 
    - Adjust the 'salaryFrequency' appropriately for the currency (e.g., 'Lakhs' for INR, 'Thousands' for USD, etc.).
    - For growthRate, use a percentage number.
    - Include at least 3-5 keyTrends.
    - Base "recommendedSkills" and "topSkills" directly on what would complement the user's current skills to help them reach the next career level. Provide 5-10 specialized skills.
    """

    print(f"[DEBUG] Prompt sent to AI for {industry}")
    
    model_names = ['gemini-3.1-flash-lite', 'gemini-3-flash', 'gemini-3.1-pro', 'gemini-2.5-flash-lite']
    last_error = None
    
    for model_name in model_names:
        try:
            print(f"[DEBUG] Attempting model: {model_name}")
            response = await client.aio.models.generate_content(
                model=model_name,
                contents=prompt
            )
            
            if not response or not response.text:
                print(f"[DEBUG] Empty response from {model_name}")
                continue
                
            text = response.text
            print(f"[DEBUG] Success with model {model_name}. Response length: {len(text)}")
            
            # Clean markdown if present
            if text.startswith("```json"):
                text = text[7:-3].strip()
            elif text.startswith("```"):
                text = text[3:-3].strip()
            
            return json.loads(text)
        except Exception as e:
            print(f"[DEBUG] Model {model_name} failed: {str(e)}")
            last_error = e
            if "429" in str(e):
                print("[DEBUG] Rate limit (429) hit. Waiting 2 seconds...")
                await asyncio.sleep(2)
            continue
            
    print(f"[ERROR] All models failed in generativeai_industry_trends. Last error: {str(last_error)}")
    raise last_error