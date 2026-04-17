from google import genai
import os
import json
import asyncio
from dotenv import load_dotenv

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY").strip() if os.getenv("GEMINI_API_KEY") else None)

async def analyse_resume_with_ai(content: str, industry: str, specialization: str = "", experience: int = 0):
    """
    Uses Gemini to analyse resume content and return an ATS score, feedback, and specific improvements.
    """
    exp_text = f"{experience} years of experience" if experience else "entry-level"
    spec_text = specialization if specialization else industry
    
    prompt = f"""
    Analyse the following resume for a {exp_text} professional specializing in {spec_text} within the {industry} industry.
    Provide an ATS score (0-100) and specific feedback.
    
    CRITICAL: Also provide a list of exactly 3-5 specific, actionable points for improvement to reach a score of 95+.
    Return ONLY a JSON object: 
    {{
        "ats_score": number, 
        "feedback": "string (general summary)", 
        "improvements": ["point 1", "point 2", "point 3"]
    }}

    Resume Content: {content}
    """

    model_names = ['gemini-3.1-flash-lite', 'gemini-3-flash', 'gemini-3.1-pro', 'gemini-2.5-flash-lite']
    
    for model_name in model_names:
        try:
            print(f"[DEBUG] Attempting resume analysis with model: {model_name}")
            response = await client.aio.models.generate_content(
                model=model_name,
                contents=prompt
            )
            
            text = response.text
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0].strip()
            elif "```" in text:
                text = text.split("```")[1].split("```")[0].strip()
                
            return json.loads(text)
        except Exception as e:
            print(f"[DEBUG] Model {model_name} failed: {str(e)}")
            if "429" in str(e):
                await asyncio.sleep(2)
            continue

    return {
        "ats_score": 0, 
        "feedback": "Unable to analyse resume due to AI service error", 
        "improvements": ["Try adjusting your layout", "Add more quantifiable metrics", "Include industry-specific keywords"]
    }

async def improve_full_resume_with_ai(content: str, industry: str, specialization: str = "", experience: int = 0):
    """
    Uses Gemini to suggest a holistic improvement of the entire resume.
    """
    exp_text = f"{experience} years of experience" if experience else "entry-level"
    spec_text = specialization if specialization else industry

    prompt = f"""
    You are an expert technical recruiter and professional resume writer. 
    Your goal is to rewrite the provided resume for a {exp_text} professional specializing in {spec_text} within the {industry} industry.
    Rewrite it to achieve an ATS (Applicant Tracking System) score of OVER 85% (preferably 90%+).
    
    CRITICAL INSTRUCTIONS:
    1. USE HIGH-IMPACT ACTION VERBS: Start every bullet point with strong verbs.
    2. QUANTIFY EVERYTHING: Translate responsibilities into achievements with numbers.
    3. KEYWORD OPTIMIZATION: Seamlessly integrate primary and secondary keywords relevant to {spec_text} roles in {industry}.
    4. DOCS-STYLE FORMATTING: Return the FULL rewritten resume in clean, professional Markdown. Use proper headers (## for sections, ### for roles), bullet points, and bold text for emphasis.
    5. DATA INTEGRITY: DO NOT invent fake companies or change the user's name, email, or contact details. Enhance the *description* of their existing experience.
    6. ATS-FRIENDLY: Avoid complex tables or non-standard characters.
    
    Content to Rewrite:
    {content}
    
    Return ONLY the professional Markdown content.
    """

    model_names = ['gemini-3.1-flash-lite', 'gemini-3-flash', 'gemini-3.1-pro', 'gemini-2.5-flash-lite']
    
    for model_name in model_names:
        try:
            print(f"[DEBUG] Attempting full resume improvement with model: {model_name}")
            response = await client.aio.models.generate_content(
                model=model_name,
                contents=prompt
            )
            return response.text.strip()
        except Exception as e:
            print(f"[DEBUG] Model {model_name} failed: {str(e)}")
            if "429" in str(e):
                await asyncio.sleep(2)
            continue

    return content

async def improve_resume_summary_with_ai(content: str, context_type: str = "summary"):
    """
    Uses Gemini to improve specific resume sections.
    """
    
    prompts = {
        "summary": "Expert Resume Writer: Improve this professional summary or generate one from keywords. Keep it impactful and ATS-friendly. Return ONLY the text.",
        "experience": "Expert Resume Writer: Improve this work experience description. Use bullet points if appropriate, focus on accomplishments and metrics. Keep it professional and ATS-friendly. Return ONLY the text.",
        "education": "Expert Resume Writer: Improve this education section description. Highlight relevant coursework, achievements, or GPA if provided. Keep it professional. Return ONLY the text.",
        "projects": "Expert Resume Writer: Improve this project description. Highlight technical skills used and the impact of the project. Keep it professional and ATS-friendly. Return ONLY the text.",
        "skills": "Expert Resume Writer: Organize and improve this list of skills. Categorize them if appropriate and ensure they are written in a professional, ATS-friendly format. Return ONLY the text."
    }
    
    selected_prompt = prompts.get(context_type, prompts["summary"])
    
    prompt = f"""
    {selected_prompt}
    
    User Input: {content}
    """

    # Gemini 2.0 models are GA and preferred
    model_names = ['gemini-3.1-flash-lite', 'gemini-3-flash', 'gemini-3.1-pro', 'gemini-2.5-flash-lite']
    
    for model_name in model_names:
        try:
            print(f"[DEBUG] Attempting {context_type} improvement with model: {model_name}")
            response = await client.aio.models.generate_content(
                model=model_name,
                contents=prompt
            )
            return response.text.strip()
        except Exception as e:
            print(f"[DEBUG] Model {model_name} failed: {str(e)}")
            if "429" in str(e) or "quota" in str(e).lower():
                await asyncio.sleep(1)
            continue

    return f"{content}\n\n[AI Improvement unavailable - please try again later]"

async def generate_onboarding_roadmap(job_title: str, company_name: str, industry: str):
    """
    Uses Gemini to generate a personalized 12-week onboarding roadmap.
    """
    prompt = f"""
    You are an expert career coach and onboarding specialist. 
    A user has been hired as a '{job_title}' at '{company_name}' in the '{industry}' industry.
    
    Generate a detailed 12-week onboarding roadmap (90-day plan).
    Each week should have:
    1. A 'week' number (integer 1-12).
    2. A 'title' (short and punchy).
    3. A 'content' (1-2 sentence description of the week's goal).
    4. A list of 3-5 specific, actionable 'tasks'. Each task should be an object with:
       - 'id': a unique string (e.g., 'w1-t1').
       - 'text': the task description.
       - 'completed': false (boolean).

    Context: The roadmap should be tailored to the specific role and company if possible, focusing on technical growth, culture, and business impact.
    
    Return ONLY a JSON list of 12 week objects:
    [
      {{
        "week": 1,
        "title": "Development Environment & Team Sync",
        "content": "Get your tools ready and meet your core collaborators.",
        "tasks": [
          {{"id": "w1-t1", "text": "Set up local dev environment based on onboarding docs", "completed": false}},
          ...
        ]
      }},
      ...
    ]
    """

    model_names = ['gemini-3.1-flash-lite', 'gemini-3-flash', 'gemini-3.1-pro', 'gemini-2.5-flash-lite']
    
    for model_name in model_names:
        try:
            print(f"[DEBUG] Generating roadmap with model: {model_name}")
            response = await client.aio.models.generate_content(
                model=model_name,
                contents=prompt
            )
            
            text = response.text
            if text.strip().startswith("```json"):
                text = text.strip()[7:-3].strip()
            elif text.strip().startswith("```"):
                text = text.strip()[3:-3].strip()
                
            return json.loads(text)
        except Exception as e:
            print(f"[DEBUG] Roadmap generation with {model_name} failed: {str(e)}")
            if "quota" in str(e).lower() or "429" in str(e):
                await asyncio.sleep(2)
            continue

    # Fallback static roadmap if AI fails
    print("[DEBUG] AI Roadmap generation failed. Using static fallback.")
    return [
        {"week": i, "title": f"Week {i} Goals", "content": "Focus on integration and learning.", "tasks": [
            {"id": f"w{i}-t1", "text": "Connect with manager", "completed": False},
            {"id": f"w{i}-t2", "text": "Review team docs", "completed": False}
        ]} for i in range(1, 13)
    ]