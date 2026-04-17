import os
import json
import fitz  # PyMuPDF
from google import genai
from fastapi import UploadFile, HTTPException

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

async def parse_resume_with_gemini(file: UploadFile):
    """
    Extracts text from PDF and uses Gemini to structure it into a professional profile.
    """
    try:
        # 1. Read PDF content
        pdf_content = await file.read()
        doc = fitz.open(stream=pdf_content, filetype="pdf")
        text = ""
        for page in doc:
            text += page.get_text()
        
        if not text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from PDF.")

        # 2. Ask Gemini to structure the data
        prompt = f"""
        You are a high-level technical recruiter. Extract the following information from this resume text:
        {text}

        Return a strictly formatted JSON object:
        {{
            "name": "string",
            "email": "string",
            "skills": ["list", "of", "skills"],
            "experience_years": number,
            "education": "string (highest degree)",
            "summary": "1-sentence professional summary",
            "suggested_industry": "string"
        }}
        Do NOT include markdown.
        """

        response = client.models.generate_content(
            model_name = 'gemini-3.1-flash-lite', # Using Gemini 1.5 Flash for speed/accuracy balance
            contents=prompt
        )

        # Clean and Parse JSON
        cleaned_text = response.text.strip().replace("```json", "").replace("```", "")
        return json.loads(cleaned_text)

    except Exception as e:
        print(f"Resume Parsing Error: {str(e)}")
        raise HTTPException(status_code=500, detail="AI failed to process the resume.")