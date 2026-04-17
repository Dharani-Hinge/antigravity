from google import genai
import os
import json
import asyncio
import re
from dotenv import load_dotenv

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

def build_user_context(user_profile: dict) -> str:
    """Build a descriptive user context string for the prompt based on industry, sub-industry, and career stage."""
    parts = []
    
    industry = user_profile.get("industry", "Technology")
    # sub_industry maps from specialization/branch but is labeled as Sub-industry per user request
    sub_industry = user_profile.get("specialization") or user_profile.get("branch")
    user_type = str(user_profile.get("userType", "student")).lower()
    experience = user_profile.get("experience")
    current_year = user_profile.get("currentYear")
    graduation_year = user_profile.get("graduationYear")
    is_graduated = user_profile.get("isGraduated", False)
    
    parts.append(f"Industry: {industry}")
    if sub_industry:
        parts.append(f"Sub-industry: {sub_industry}")
    
    if user_type == "professional" or (experience and int(experience) > 0):
        # Case 1: Professional
        exp_val = int(experience or 0)
        parts.append(f"Career Stage: Professional")
        parts.append(f"Years of Experience: {exp_val}")
        # Add difficulty hint
        difficulty = "entry-level"
        if exp_val > 8: difficulty = "expert/senior-lead"
        elif exp_val > 5: difficulty = "senior"
        elif exp_val > 2: difficulty = "intermediate"
        parts.append(f"Difficulty Level: {difficulty}")
    elif is_graduated or user_type in ["graduate", "passed out"]:
        # Case 2: Passed out
        grad_val = graduation_year or "Recently Graduated"
        parts.append(f"Career Stage: Passed out (Graduate)")
        parts.append(f"Graduation Year: {grad_val}")
        parts.append(f"Difficulty Level: Associate/Junior professional")
    else:
        # Case 3: Student
        year_val = current_year or 1
        year_map = {1: "1st year", 2: "2nd year", 3: "3rd year", 4: "4th year"}
        year_desc = year_map.get(year_val, f"{year_val} year")
        parts.append(f"Career Stage: Student")
        parts.append(f"Current Year of Studying: {year_desc}")
        parts.append(f"Difficulty Level: Academic/Internship level for {year_desc}")
    
    skill_str = ""
    skills = user_profile.get("skills", [])
    if skills:
        skill_str = f" Known Skills: {', '.join(skills[:10])}."
    """Creates a concise descriptive string of the user's professional background."""
    return f"""
Industry: {user_profile.get('industry', 'Technology')}
Specialization: {user_profile.get('specialization', 'Software Engineering')}
Experience: {user_profile.get('experience', 0)} years
Skills: {', '.join(user_profile.get('skills', []))}
"""

async def generate_all_quiz_pools(user_profile: dict):
    """
    Generate Technical and Aptitude questions using Gemini exclusively.
    HR interviews are removed.
    """
    # 1. Preparation
    user_context = build_user_context(user_profile)
    # Using most reliable models first
    model_names = ['gemini-3.1-flash-lite', 'gemini-3-flash', 'gemini-3.1-pro', 'gemini-2.5-flash-lite']
    
    async def get_gemini_response(p):
        for model in model_names:
            try:
                print(f"[Gemini-Gen] Attempting with {model}")
                resp = await client.aio.models.generate_content(
                    model=model, contents=p,
                    config={'response_mime_type': 'application/json', 'temperature': 0.8}
                )
                txt = resp.text
                
                # Robust JSON extraction
                json_match = re.search(r'\[.*\]', txt, re.DOTALL)
                if json_match:
                    txt = json_match.group(0)
                else:
                    if "```json" in txt: txt = txt.split("```json")[1].split("```")[0].strip()
                    elif "```" in txt: txt = txt.split("```")[1].split("```")[0].strip()
                
                txt = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', '', txt).strip()
                result = json.loads(txt)
                print(f"[Gemini-Gen] Success with {model}")
                return result
            except Exception as e:
                print(f"[Gemini-Gen] Model {model} failed: {e}")
                continue
        return []

    # 2. Generate Technical from Gemini
    exp = int(user_profile.get("experience") or 0)
    level = "Junior"
    if exp > 8: level = "Senior Architect / Tech Lead"
    elif exp > 4: level = "Mid-level / Senior Engineer"

    print(f"[DEBUG] Generating Technical questions for {level} level.")
    tech_prompt = f"""You are an elite technical interviewer. Generate exactly 10 UNIQUE multiple-choice questions for a {level} role.
User Profile: {user_context}

CRITICAL RULES:
- Questions must be deeply technical and specific to the user's specialization.
- DO NOT generate generic questions.
- Every question must be DIFFERENT from common patterns.
- Scale difficulty strictly to {level} (Focus on architecture/patterns for Senior, syntax/logic for Junior).
- Return ONLY a valid JSON array of objects:
[
  {{"question": "...", "options": ["...", "...", "...", "..."], "correctAnswer": "...", "explanation": "..."}}
]
"""
    technical_qs = await get_gemini_response(tech_prompt)

    # 3. Generate Aptitude from Gemini
    print(f"[DEBUG] Generating Aptitude questions.")
    aptitude_prompt = f"""You are an expert aptitude tester. Generate exactly 10 UNIQUE multiple-choice questions.
User Profile: {user_context}

Focus on: complex logical reasoning, quantitative analysis, and pattern recognition.
Ensure all questions are fresh and varied.
Return ONLY valid JSON array:
[
  {{"question": "...", "options": ["...", "...", "...", "..."], "correctAnswer": "...", "explanation": "..."}}
]
"""
    aptitude_qs = await get_gemini_response(aptitude_prompt)
    
    # 4. Final safety fallbacks (Static)
    if not technical_qs:
        print("[DEBUG] Gemini failed for Technical. Using local fallback.")
        technical_qs = [
            {"question": "What is the difference between synchronous and asynchronous programming?", "options": ["Sync is concurrent, Async is sequential", "Sync is sequential, Async is non-blocking", "They are the same", "None of the above"], "correctAnswer": "Sync is sequential, Async is non-blocking", "explanation": "Synchronous programming executes tasks one after another, while asynchronous programming allows multiple tasks to be processed without waiting for each other to complete."},
            {"question": "What does API stand for?", "options": ["Automated Program Interface", "Application Programming Interface", "Advanced Protocol Integration", "App Policy Implementation"], "correctAnswer": "Application Programming Interface", "explanation": "API stands for Application Programming Interface, which allows different software components to communicate."},
            {"question": "What is a 'deadlock' in operating systems?", "options": ["A state where a process finishes", "A state where two or more processes are blocked forever", "A fast processing state", "A security feature"], "correctAnswer": "A state where two or more processes are blocked forever", "explanation": "A deadlock occurs when two or more processes are each waiting for another to release a resource, causing all to be blocked indefinitely."},
            {"question": "Which of the following is NOT a fundamental principle of OOP?", "options": ["Encapsulation", "Inheritance", "Polymorphism", "Linearization"], "correctAnswer": "Linearization", "explanation": "The four main principles of OOP are Encapsulation, Abstraction, Inheritance, and Polymorphism."},
            {"question": "What is the main purpose of a database index?", "options": ["To encrypt data", "To speed up data retrieval", "To prevent data duplication", "To compress data"], "correctAnswer": "To speed up data retrieval", "explanation": "Database indexes are used to improve the speed of data retrieval operations at the cost of additional storage and write time."},
            {"question": "What is 'Responsive Web Design'?", "options": ["Design for fast web pages", "Design that adapts to screen size", "Design for touch screens only", "Design with animations"], "correctAnswer": "Design that adapts to screen size", "explanation": "Responsive web design (RWD) is an approach that makes web pages render well on a variety of devices and window or screen sizes."},
            {"question": "In the OSI model, which layer is responsible for routing?", "options": ["Transport Layer", "Network Layer", "Data Link Layer", "Physical Layer"], "correctAnswer": "Network Layer", "explanation": "The Network Layer (Layer 3) is responsible for routing data between networks."},
            {"question": "What is Git?", "options": ["A programming language", "A version control system", "A web server", "A database engine"], "correctAnswer": "A version control system", "explanation": "Git is a distributed version control system for tracking changes in source code during software development."},
            {"question": "What is a primary key in a database?", "options": ["A key that opens the database", "A unique identifier for a row", "The most important table", "A password"], "correctAnswer": "A unique identifier for a row", "explanation": "A primary key is a column or set of columns that uniquely identifies every record in a table."},
            {"question": "What does SQL stand for?", "options": ["Simple Query Language", "Structured Query Language", "Standard Quoting Logic", "Sequential Query Link"], "correctAnswer": "Structured Query Language", "explanation": "SQL stands for Structured Query Language, the standard language for relational database management."}
        ]

    if not aptitude_qs:
        print("[DEBUG] Gemini failed for Aptitude. Using local fallback.")
        aptitude_qs = [
            {"question": "If 5 machines can make 5 widgets in 5 minutes, how long does it take 100 machines to make 100 widgets?", "options": ["100 minutes", "50 minutes", "5 minutes", "1 minute"], "correctAnswer": "5 minutes", "explanation": "Each machine takes 5 minutes to make one widget. So 100 machines working simultaneously will each make 1 widget in 5 minutes, totaling 100 widgets."},
            {"question": "Which word does NOT belong with the others", "options": ["Inch", "Centimeter", "Yard", "Ounce"], "correctAnswer": "Ounce", "explanation": "Inch, Centimeter, and Yard are units of length. Ounce is a unit of weight/mass."},
            {"question": "What comes next in the sequence: 2, 4, 8, 16, ...?", "options": ["24", "32", "64", "20"], "correctAnswer": "32", "explanation": "The sequence is a geometric progression where each term is multiplied by 2."},
            {"question": "A fruit basket contains 2 apples for every 3 oranges. If there are 15 oranges, how many apples are there?", "options": ["5", "10", "15", "12"], "correctAnswer": "10", "explanation": "The ratio is 2:3. If 3 parts is 15, 1 part is 5. So 2 parts is 10."},
            {"question": "What is exactly half as many as one-tenth of 400?", "options": ["20", "40", "80", "10"], "correctAnswer": "20", "explanation": "One-tenth of 400 is 40. Half of 40 is 20."},
            {"question": "Find the odd one out.", "options": ["Earth", "Mars", "Moon", "Saturn"], "correctAnswer": "Moon", "explanation": "Earth, Mars, and Saturn are planets. The Moon is a satellite."},
            {"question": "If 'RED' is coded as 27, how is 'BLUE' coded?", "options": ["40", "42", "44", "46"], "correctAnswer": "40", "explanation": "If RED (18+5+4 = 27), then BLUE (2+12+21+5 = 40)."},
            {"question": "A train 120m long passes a pole in 6 seconds. What is the speed of the train?", "options": ["20 m/s", "60 m/s", "72 km/h", "Both A and C"], "correctAnswer": "Both A and C", "explanation": "Speed = distance/time = 120/6 = 20 m/s. 20 m/s * 3.6 = 72 km/h."},
            {"question": "Which of the following is a prime number?", "options": ["91", "87", "79", "51"], "correctAnswer": "79", "explanation": "79 is not divisible by any number other than 1 and itself. 91 (7*13), 87 (3*29), 51 (3*17)."},
            {"question": "If yesterday was Tuesday, what day will it be two days after tomorrow?", "options": ["Friday", "Saturday", "Sunday", "Monday"], "correctAnswer": "Saturday", "explanation": "If yesterday was Tuesday, today is Wednesday. Tomorrow is Thursday. Two days after Thursday is Saturday."}
        ]

    # Pad or trim
    for qs in [technical_qs, aptitude_qs]:
        while len(qs) < 10 and len(qs) > 0: qs.append(qs[-1])
        if len(qs) > 10: del qs[10:]
    
    return {
        "Technical": technical_qs,
        "Aptitude": aptitude_qs,
        "HR": [] # Excluded
    }