import pytest
import io
from fastapi.testclient import TestClient
from unittest.mock import MagicMock, patch, AsyncMock
from app.main import app
from app.api.deps import get_current_user
from app.db.base import get_db
from app.db import models

client = TestClient(app)

# --- Mocks ---
def override_get_current_user():
    return models.User(
        id="int-user-1",
        name="Integration Tester",
        skills=[], # Start empty
        industry="Technology"
    )

app.dependency_overrides[get_current_user] = override_get_current_user

@pytest.mark.anyio
@patch("app.api.v1.profile.parse_resume_with_gemini", new_callable=AsyncMock)
@patch("app.api.v1.profile.get_market_pulse", new_callable=AsyncMock)
async def test_full_career_intelligence_flow(mock_pulse, mock_parser):
    """Integration test: Resume Upload -> Database -> Skill Gap Analysis."""
    
    # 1. Mock Resume Parser (User has Python and Data Science)
    mock_parser.return_value = {
        "skills": ["Python", "Data Science"],
        "experience_years": 3,
        "suggested_industry": "Technology"
    }

    # 2. Mock Market Pulse (Market wants Python, Data Science, AND LLMs)
    mock_pulse.return_value = {
        "topSkills": ["Python", "Data Science", "LLMs"],
        "industry": "Technology"
    }

    # 3. Setup DB Mock
    mock_db = MagicMock()
    app.dependency_overrides[get_db] = lambda: mock_db

    # --- ACTION 1: Upload Resume ---
    file = io.BytesIO(b"fake pdf")
    upload_res = client.post(
        "/api/v1/profile/resume/upload",
        files={"file": ("resume.pdf", file, "application/pdf")}
    )
    assert upload_res.status_code == 200
    
    # Update our user mock to reflect the "saved" skills for the next call
    def updated_user():
        return models.User(
            id="int-user-1",
            skills=["Python", "Data Science"],
            industry="Technology"
        )
    app.dependency_overrides[get_current_user] = updated_user

    # --- ACTION 2: Get Skill Gap ---
    gap_res = client.get("/api/v1/profile/skill-gap")
    
    assert gap_res.status_code == 200
    data = gap_res.json()
    
    # --- VERIFICATION ---
    # Match score should be 2/3 = 66.7%
    assert data["analysis"]["match_score"] == 66.7
    # Gap should be "llms"
    assert "llms" in data["analysis"]["missing_skills"]
    assert "python" in data["analysis"]["matching_skills"]
    print(f"\n[INTEGRATION SUCCESS] Match: {data['analysis']['match_score']}% | Gap: {data['analysis']['missing_skills']}")

def teardown_module(module):
    app.dependency_overrides.clear()