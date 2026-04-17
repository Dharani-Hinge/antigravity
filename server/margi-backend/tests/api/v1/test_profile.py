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
        id="user-pro-1", 
        name="John Doe",
        skills=[],
        experience=0,
        industry=None
    )

app.dependency_overrides[get_current_user] = override_get_current_user

# --- Tests ---

@patch("app.api.v1.profile.parse_resume_with_gemini", new_callable=AsyncMock)
def test_resume_upload_updates_profile(mock_parser):
    """Test that uploading a resume updates the user's skills and industry."""
    # 1. Mock the AI Parser output
    mock_parser.return_value = {
        "skills": ["Python", "FastAPI", "PostgreSQL"],
        "experience_years": 5,
        "suggested_industry": "Software Engineering"
    }

    # 2. Mock DB
    mock_db = MagicMock()
    app.dependency_overrides[get_db] = lambda: mock_db

    # 3. Create a fake PDF file
    file_content = b"%PDF-1.4 fake pdf content"
    file = io.BytesIO(file_content)
    
    response = client.post(
        "/api/v1/profile/resume/upload",
        files={"file": ("resume.pdf", file, "application/pdf")}
    )

    assert response.status_code == 200
    data = response.json()
    assert "Python" in data["parsed_data"]["skills"]
    assert data["parsed_data"]["experience_years"] == 5
    
    # Verify DB commit was called
    mock_db.commit.assert_called_once()

def test_profile_completeness_score():
    """Test the weighted profile score logic."""
    # We'll override the user to have a partially filled profile
    def partial_user():
        return models.User(
            name="Jane Doe",
            industry="Finance",
            skills=["Excel"], # +20
            experience=2,     # +10
            learnabilityScore=0 # 0 for now
        )
    
    app.dependency_overrides[get_current_user] = partial_user
    
    response = client.get("/api/v1/profile/completeness")
    assert response.status_code == 200
    
    # Based on our weights: Name(10) + Industry(15) + Skills(20) + Experience(10) = 55
    assert response.json()["completeness_score"] == 55

@patch("app.services.resume_service.fitz.open")
@patch("app.services.resume_service.client.models.generate_content")
@pytest.mark.anyio
async def test_resume_service_logic(mock_genai, mock_fitz):
    """Low-level test for the resume_service logic itself."""
    from app.services.resume_service import parse_resume_with_gemini
    
    # Mock PDF text extraction
    mock_doc = MagicMock()
    mock_page = MagicMock()
    mock_page.get_text.return_value = "Extracted Resume Text"
    mock_doc.__iter__.return_value = [mock_page]
    mock_fitz.return_value = mock_doc
    
    # Mock Gemini JSON response
    mock_response = MagicMock()
    mock_response.text = '{"skills": ["Go"], "experience_years": 2, "suggested_industry": "Cloud"}'
    mock_genai.return_value = mock_response
    
    # Mock UploadFile
    fake_file = AsyncMock()
    fake_file.read.return_value = b"fake bytes"
    
    result = await parse_resume_with_gemini(fake_file)
    
    assert result["skills"] == ["Go"]
    assert result["experience_years"] == 2

def teardown_module(module):
    app.dependency_overrides.clear()