from google import genai
import os
import json
import re
import asyncio
from dotenv import load_dotenv
from app.services.interview_service import build_user_context

import base64

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

MODEL_NAMES = ['gemini-3.1-flash-lite', 'gemini-3-flash', 'gemini-3.1-pro', 'gemini-2.5-flash-lite']


async def _call_gemini_text(prompt: str, json_mode: bool = False) -> str:
    """Robust Gemini caller with fallback model chain."""
    for model in MODEL_NAMES:
        try:
            config = {'temperature': 0.75}
            if json_mode:
                config['response_mime_type'] = 'application/json'
            resp = await client.aio.models.generate_content(
                model=model, contents=prompt, config=config
            )
            return resp.text.strip()
        except Exception as e:
            print(f"[VoiceService] Model {model} failed: {e}")
            continue
    return ""


async def transcribe_audio_with_gemini(audio_base64: str) -> str:
    """
    Transcribe audio data (base64-encoded webm/wav) using Gemini's multimodal API.
    Returns the transcribed text, or empty string on failure.
    """
    if not audio_base64:
        return ""
    
    try:
        audio_bytes = base64.b64decode(audio_base64)
        # Gemini Parts API for inline audio
        from google.genai import types as genai_types
        
        for model in MODEL_NAMES:
            try:
                resp = await client.aio.models.generate_content(
                    model=model,
                    contents=[
                        genai_types.Part.from_bytes(
                            data=audio_bytes,
                            mime_type="audio/webm"
                        ),
                        "Transcribe exactly what is spoken in this audio recording. Return ONLY the spoken words, no commentary."
                    ]
                )
                transcript = resp.text.strip()
                print(f"[VoiceService] Transcribed audio: {transcript[:80]}...")
                return transcript
            except Exception as e:
                print(f"[VoiceService] Transcription with {model} failed: {e}")
                continue
    except Exception as e:
        print(f"[VoiceService] Audio decode/transcription error: {e}")
    
    return ""


def _determine_difficulty(user_profile: dict) -> str:
    """Determine question difficulty from user profile."""
    user_type = str(user_profile.get("userType", "student")).lower()
    experience = int(user_profile.get("experience") or 0)
    is_graduated = user_profile.get("isGraduated", False)
    graduation_year = user_profile.get("graduationYear")
    current_year = user_profile.get("currentYear") or 1

    if user_type == "professional" or experience > 0:
        if experience > 8:
            return "expert/senior-lead (architect-level)"
        elif experience > 5:
            return "senior engineer"
        elif experience > 2:
            return "mid-level professional"
        else:
            return "entry-level professional"
    elif is_graduated or graduation_year:
        import datetime
        current_year_num = datetime.datetime.now().year
        years_since_grad = current_year_num - int(graduation_year or current_year_num)
        if years_since_grad <= 1:
            return "fresh graduate / entry-level"
        elif years_since_grad <= 3:
            return "junior professional"
        else:
            return "mid-level professional"
    else:
        year_map = {1: "1st year student (basic concepts)", 2: "2nd year student (foundational)", 
                    3: "3rd year student (intermediate)", 4: "final year / pre-placement"}
        return year_map.get(current_year, f"{current_year} year student")


async def generate_voice_questions(user_profile: dict) -> list:
    """
    Generate 10 open-ended verbal interview questions tailored to user profile.
    Returns a list of question strings.
    """
    user_context = build_user_context(user_profile)
    difficulty = _determine_difficulty(user_profile)
    industry = user_profile.get("industry", "Technology")
    specialization = user_profile.get("specialization") or user_profile.get("branch") or industry

    prompt = f"""You are a senior interviewer conducting a verbal/voice interview.
Generate exactly 10 open-ended interview questions for a candidate with this profile:
{user_context}
Difficulty level: {difficulty}
Industry: {industry}
Specialization: {specialization}

RULES:
1. Questions must be conversational and suitable for verbal answers (not multiple choice).
2. Each question should require a 1-2 minute spoken answer.
3. Mix question types: 1 introduction, 4 technical/domain knowledge, 3 situational/behavioral, 2 career goals.
4. Scale difficulty strictly to the {difficulty} level.
5. Be specific to {specialization} in {industry}.
6. Return ONLY a JSON array of 10 question strings, no extra text.

Example format:
["Question 1 here?", "Question 2 here?", ..., "Question 10 here?"]
"""

    text = await _call_gemini_text(prompt, json_mode=True)
    try:
        # Extract JSON array from response
        match = re.search(r'\[.*?\]', text, re.DOTALL)
        if match:
            questions = json.loads(match.group(0))
        else:
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0].strip()
            elif "```" in text:
                text = text.split("```")[1].split("```")[0].strip()
            questions = json.loads(text)

        if isinstance(questions, list) and len(questions) >= 5:
            return [str(q) for q in questions[:10]]
    except Exception as e:
        print(f"[VoiceService] Failed to parse questions: {e}")

    # Fallback questions (expanded to 10)
    return [
        f"Tell me about yourself and your background in {specialization}.",
        f"Can you explain a core concept in {specialization} that you consider yourself strong in?",
        f"Describe a challenging project or situation you faced in {industry} and how you handled it.",
        f"How do you stay updated with the latest trends and developments in {specialization}?",
        f"Where do you see yourself in the next 2-3 years within the {industry} industry?",
        f"What motivated you to specialize in {specialization}?",
        f"Talk about a time you had to learn a new technology quickly. What was your process?",
        f"How do you handle disagreements within a technical team?",
        f"What is the most complex problem you have solved recently?",
        f"Why are you the right fit for a senior role in {industry}?"
    ]


async def evaluate_voice_turn(question: str, transcript: str, turn_index: int, total_turns: int, user_profile: dict, audio_base64: str = "") -> dict:
    """
    Given user's spoken answer (transcribed or raw audio), generate a brief AI acknowledgement/follow-up.
    If transcript is empty but audio_base64 is provided, transcribes audio first with Gemini.
    Returns: {response_text: str, is_last: bool, transcript: str}
    """
    # Transcribe audio if provided and transcript is empty
    if audio_base64 and (not transcript or len(transcript.strip()) < 5):
        print(f"[VoiceService] Transcribing audio for turn {turn_index}...")
        transcript = await transcribe_audio_with_gemini(audio_base64)
        print(f"[VoiceService] Transcript: {transcript[:100] if transcript else 'empty'}")

    is_last = (turn_index + 1) >= total_turns
    difficulty = _determine_difficulty(user_profile)

    if not transcript or len(transcript.strip()) < 5:
        response_text = "I didn't quite catch that. Could you please try again or rephrase your answer?"
        return {"response_text": response_text, "is_last": False, "transcript": transcript}

    if is_last:
        prompt = f"""You are a professional interviewer. The candidate just answered the last question.
Question asked: "{question}"
Candidate's answer: "{transcript}"
Difficulty level: {difficulty}

Provide a brief, professional closing response (2-3 sentences). Thank them for their time, give one very brief positive observation about their answer, and let them know the session is complete. Keep it warm and encouraging."""
    else:
        prompt = f"""You are a professional interviewer conducting a voice interview.
Question asked: "{question}"
Candidate's answer: "{transcript}"
Difficulty level: {difficulty}

Provide a brief, professional acknowledgement (1-2 sentences max). You can briefly acknowledge their answer positively or neutrally, then naturally transition. Do NOT give the next question - just acknowledge. Keep it conversational and professional."""

    response_text = await _call_gemini_text(prompt)
    if not response_text:
        if is_last:
            response_text = "Thank you for completing the interview. You've done well. The session is now complete."
        else:
            response_text = "Thank you for that. Let's move on to the next question."

    return {
        "response_text": response_text,
        "is_last": is_last,
        "transcript": transcript
    }


async def score_voice_session(qa_pairs: list, user_profile: dict) -> dict:
    """
    Score the entire voice session based on all Q&A pairs.
    Returns: {score: float, improvement_tip: str, strengths: list}
    """
    difficulty = _determine_difficulty(user_profile)
    industry = user_profile.get("industry", "Technology")
    specialization = user_profile.get("specialization") or industry

    qa_text = "\n\n".join([
        f"Q{i+1}: {qa.get('question', '')}\nA{i+1}: {qa.get('transcript', 'No answer provided')}"
        for i, qa in enumerate(qa_pairs)
    ])

    prompt = f"""You are evaluating a voice interview session for a candidate.
Profile: {difficulty} level in {specialization} / {industry}

Interview Q&A:
{qa_text}

Evaluate the candidate's verbal responses and return a JSON object with these exact keys:
{{
  "score": <number 0-100, overall interview score>,
  "clarity_score": <number 0-10, how clearly and articulately spoken>,
  "confidence_score": <number 0-10, tone confidence and delivery>,
  "filler_word_count": <int, estimated filler words like "um", "uh", "like", "you know">,
  "improvement_tip": "<2-3 sentence actionable overall improvement advice>",
  "improve_points": ["<specific improvement 1>", "<specific improvement 2>", "<specific improvement 3>"],
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "communication_quality": "<good/average/needs improvement>"
}}

Scoring criteria:
- Relevance and accuracy of answers (40%)
- Clarity and articulation (20%)
- Depth of knowledge for {difficulty} level (30%)
- Communication confidence (10%)

improve_points should be specific, actionable statements like "You said 'um' frequently — try pausing silently instead."
strengths should highlight concrete things the candidate did well.

Return ONLY the JSON object."""

    text = await _call_gemini_text(prompt, json_mode=True)
    try:
        match = re.search(r'\{.*\}', text, re.DOTALL)
        if match:
            result = json.loads(match.group(0))
        else:
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0].strip()
            result = json.loads(text)

        score = float(result.get("score", 50))
        clarity = float(result.get("clarity_score", 5.0))
        confidence = float(result.get("confidence_score", 5.0))
        improvement_tip = result.get("improvement_tip", "Keep practicing your verbal communication skills.")
        return {
            "score": max(0.0, min(100.0, score)),
            "clarity_score": max(0.0, min(10.0, clarity)),
            "confidence_score": max(0.0, min(10.0, confidence)),
            "filler_word_count": int(result.get("filler_word_count", 0)),
            "improvement_tip": improvement_tip,
            "improve_points": result.get("improve_points", []),
            "strengths": result.get("strengths", []),
            "communication_quality": result.get("communication_quality", "average")
        }
    except Exception as e:
        print(f"[VoiceService] Failed to parse score: {e}")

    # Fallback scoring based on answer length/presence
    answered = sum(1 for qa in qa_pairs if qa.get("transcript") and len(qa.get("transcript", "").strip()) > 20)
    fallback_score = (answered / max(len(qa_pairs), 1)) * 65.0
    return {
        "score": round(fallback_score, 1),
        "clarity_score": 5.0,
        "confidence_score": 5.0,
        "filler_word_count": 0,
        "improvement_tip": "Practice giving more detailed and structured answers. Use the STAR method (Situation, Task, Action, Result) for behavioral questions.",
        "improve_points": [
            "Use the STAR method for behavioral questions.",
            "Slow down and pause instead of using filler words.",
            "Add a measurable outcome to your answers."
        ],
        "strengths": ["Completed the session"],
        "communication_quality": "average"
    }
