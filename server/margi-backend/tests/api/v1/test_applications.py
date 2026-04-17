import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock, patch
import uuid
import datetime

# Import your actual app instance. 
# Adjust 'app.main' and 'app' if your instance is named differently (e.g., app_instance)
from app.main import app 
from app.api.deps import get_current_user
from app.db.base import get_db
from app.db import models
from unittest.mock import MagicMock, patch, AsyncMock

client = TestClient(app)

# --- Fixtures & Mocks ---

def override_get_current_user():
    user = models.User(id="test-user-123", email="test@example.com")
    return user

def override_get_db():
    db = MagicMock()
    return db

# Apply dependency overrides
app.dependency_overrides[get_current_user] = override_get_current_user
app.dependency_overrides[get_db] = override_get_db


# --- Tests for Job Application Tracking ---

def test_track_new_application():
    """Test the POST /apply endpoint successfully tracks a new job application."""
    mock_db = MagicMock()
    app.dependency_overrides[get_db] = lambda: mock_db
    
    payload = {
        "jobId": "job-456",
        "jobTitle": "AI/ML Engineer",
        "employerName": "Tech Corp"
    }
    
    # Assuming your router is mounted at /api/v1/applications in main.py
    response = client.post("/api/v1/applications/apply", json=payload)
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["status"] == "tracked"
    assert "id" in data
    
    # Verify the database add and commit were called
    mock_db.add.assert_called_once()
    mock_db.commit.assert_called_once()

def test_list_applications():
    """Test the GET / endpoint returns a user's job applications."""
    mock_db = MagicMock()
    
    # Mock the database query chain: db.query().filter().order_by().all()
    mock_query = MagicMock()
    mock_filter = MagicMock()
    mock_order = MagicMock()
    
    mock_db.query.return_value = mock_query
    mock_query.filter.return_value = mock_filter
    mock_filter.order_by.return_value = mock_order
    
    # Create a fake application to return
    fake_app = models.JobApplication(
        id="app-123",
        userId="test-user-123",
        jobId="job-456",
        jobTitle="AI/ML Engineer",
        employerName="Tech Corp",
        status="applied",
        appliedAt=datetime.datetime.now(datetime.UTC)
    )
    mock_order.all.return_value = [fake_app]
    
    app.dependency_overrides[get_db] = lambda: mock_db
    
    response = client.get("/api/v1/applications")
    
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["jobTitle"] == "AI/ML Engineer"
    assert data[0]["status"] == "applied"

def test_update_application_status_to_hired():
    """Test PATCH /{id}/status and verify the 90-day coaching plan is generated when hired."""
    mock_db = MagicMock()
    
    # Mock finding the existing application
    fake_app = models.JobApplication(
        id="app-123",
        userId="test-user-123",
        jobTitle="AI/ML Engineer",
        employerName="Tech Corp",
        status="interviewing"
    )
    
    mock_query = MagicMock()
    mock_filter = MagicMock()
    mock_db.query.return_value = mock_query
    mock_query.filter.return_value = mock_filter
    
    # IMPORTANT: Use a side_effect to return different values on sequential calls to .first()
    # Call 1: Looks for the JobApplication -> Returns fake_app
    # Call 2: Looks for an existing CareerMilestone -> Returns None (meaning no plan exists)
    mock_filter.first.side_effect = [fake_app, None]
    
    app.dependency_overrides[get_db] = lambda: mock_db
    
    payload = {"status": "hired"}
    response = client.patch(f"/api/v1/applications/{fake_app.id}/status", json=payload)
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["coaching_plan_generated"] is True
    assert fake_app.status == "hired"
    
    # The DB should have added 12 milestones + committed
    assert mock_db.add.call_count == 12
    assert mock_db.commit.called
# --- Tests for Cover Letter Generation ---

@patch("app.api.v1.applications.generate_cover_letter", new_callable=AsyncMock)
def test_generate_cover_letter_success(mock_generate_letter):
    """Test the POST /generate-letter endpoint successfully creates a cover letter."""
    mock_db = MagicMock()
    
    # 1. Mock the DB query so it finds a fake resume for the user
    fake_resume = models.Resume(userId="test-user-123", content="Python, FastAPI, Redis, Docker")
    
    mock_query = MagicMock()
    mock_filter = MagicMock()
    mock_db.query.return_value = mock_query
    mock_query.filter.return_value = mock_filter
    mock_filter.first.return_value = fake_resume
    
    # 2. Mock the AI generation response so we don't hit the real Gemini API
    mock_generate_letter.return_value = "Dear Hiring Manager, this is my brilliantly tailored AI cover letter."
    
    app.dependency_overrides[get_db] = lambda: mock_db
    
    payload = {
        "jobTitle": "AI/ML Engineer",
        "companyName": "Tech Corp",
        "jobDescription": "Looking for someone to build awesome AI models."
    }
    
    response = client.post("/api/v1/applications/generate-letter", json=payload)
    
    assert response.status_code == 200
    data = response.json()
    
    assert "content" in data
    assert data["content"] == "Dear Hiring Manager, this is my brilliantly tailored AI cover letter."
    assert "id" in data
    
    # Verify the new letter was saved to the database
    mock_db.add.assert_called_once()
    mock_db.commit.assert_called_once()

def test_generate_cover_letter_no_resume():
    """Test the POST /generate-letter endpoint fails safely if the user has no resume."""
    mock_db = MagicMock()
    
    # Mock the DB query to return None (simulating a user who hasn't uploaded a resume)
    mock_query = MagicMock()
    mock_filter = MagicMock()
    mock_db.query.return_value = mock_query
    mock_query.filter.return_value = mock_filter
    mock_filter.first.return_value = None
    
    app.dependency_overrides[get_db] = lambda: mock_db
    
    payload = {
        "jobTitle": "AI/ML Engineer",
        "companyName": "Tech Corp"
    }
    
    response = client.post("/api/v1/applications/generate-letter", json=payload)
    
    # Expect a 404 Not Found as handled by our HTTPException
    assert response.status_code == 404
    assert response.json()["detail"] == "Please upload a resume first"

def test_list_cover_letters():
    """Test the GET /cover-letters endpoint returns a user's generated letters."""
    mock_db = MagicMock()
    
    mock_query = MagicMock()
    mock_filter = MagicMock()
    mock_order = MagicMock()
    
    mock_db.query.return_value = mock_query
    mock_query.filter.return_value = mock_filter
    mock_filter.order_by.return_value = mock_order
    
    # Create a fake cover letter to return
    fake_letter = models.CoverLetter(
        id="letter-123",
        userId="test-user-123",
        companyName="Tech Corp",
        jobTitle="AI/ML Engineer",
        status="generated"
    )
    mock_order.all.return_value = [fake_letter]
    
    app.dependency_overrides[get_db] = lambda: mock_db
    
    response = client.get("/api/v1/applications/cover-letters")
    
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["companyName"] == "Tech Corp"

    
def teardown_module(module):
    """Clean up overrides after tests run."""
    app.dependency_overrides.clear()