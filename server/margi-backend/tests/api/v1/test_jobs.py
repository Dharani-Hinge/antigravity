import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

from app.api.v1.jobs import router
from app.api.deps import get_current_user
from app.db.base import get_db
from app.db import models

fastapi_app = FastAPI()
# FIX: Added the prefix to prevent the empty path FastAPIError
fastapi_app.include_router(router, prefix="/jobs")
client = TestClient(fastapi_app)

def get_mock_user():
    return models.User(id="user-123", email="test@example.com")

@pytest.fixture
def mock_dependencies():
    mock_user = get_mock_user()
    mock_db = MagicMock()
    
    fastapi_app.dependency_overrides[get_current_user] = lambda: mock_user
    fastapi_app.dependency_overrides[get_db] = lambda: mock_db
    
    yield mock_user, mock_db
    
    fastapi_app.dependency_overrides.clear()

@patch("app.services.job_service.fetch_recommended_jobs")
def test_get_recommended_jobs(mock_fetch, mock_dependencies):
    """Test fetching personalized job recommendations."""
    mock_user, mock_db = mock_dependencies
    
    # Fake response from the AI/JSearch service
    mock_fetch.return_value = [{"job_id": "123", "title": "AI Engineer"}]
    
    response = client.get("/jobs/")
    
    assert response.status_code == 200
    assert response.json() == [{"job_id": "123", "title": "AI Engineer"}]
    mock_fetch.assert_called_once_with(mock_user)

def test_save_new_job(mock_dependencies):
    """Test saving a completely new job post to the database."""
    mock_user, mock_db = mock_dependencies
    
    # Setup DB mock to return None (meaning job does not exist yet)
    mock_db.query.return_value.filter.return_value.first.return_value = None
    
    payload = {
        "job_id": "job-abc",
        "job_title": "Software Engineer",
        "employer_name": "Google",
        "job_city": "Mountain View",
        "job_country": "USA"
    }
    
    response = client.post("/jobs/", json=payload)
    
    assert response.status_code == 200
    assert response.json()["id"] == "job-abc"
    assert response.json()["location"] == "Mountain View, USA"
    
    # Ensure db.add was called to insert the new record
    mock_db.add.assert_called_once()
    mock_db.commit.assert_called_once()

def test_save_existing_job(mock_dependencies):
    """Test updating an existing job post."""
    mock_user, mock_db = mock_dependencies
    
    # Setup a fake existing job
    existing_job = models.JobPost(id="job-abc", title="Old Title", description="Old Desc")
    mock_db.query.return_value.filter.return_value.first.return_value = existing_job
    
    payload = {
        "job_id": "job-abc",
        "job_title": "New Title",
        "job_description": "New Desc"
    }
    
    response = client.post("/jobs/", json=payload)
    
    assert response.status_code == 200
    # Ensure properties were updated
    assert existing_job.title == "New Title"
    assert existing_job.description == "New Desc"
    # Ensure db.add was NOT called, but commit was
    mock_db.add.assert_not_called()
    mock_db.commit.assert_called_once()

def test_get_job_not_found(mock_dependencies):
    """Test retrieving a job that doesn't exist."""
    mock_user, mock_db = mock_dependencies
    mock_db.query.return_value.filter.return_value.first.return_value = None
    
    response = client.get("/jobs/invalid-id")
    
    assert response.status_code == 404
    assert response.json()["detail"] == "Job not found"

def test_submit_screening_pass(mock_dependencies):
    """Test submitting a passing job screening score."""
    mock_user, mock_db = mock_dependencies
    
    payload = {"score": 85.5, "transcript": {"q1": "a1"}}
    response = client.post("/jobs/job-123/screening/submit", json=payload)
    
    assert response.status_code == 200
    assert response.json()["passed"] is True
    mock_db.add.assert_called_once()

def test_submit_screening_fail(mock_dependencies):
    """Test submitting a failing job screening score."""
    mock_user, mock_db = mock_dependencies
    
    payload = {"score": 65.0, "transcript": {"q1": "bad answer"}}
    response = client.post("/jobs/job-123/screening/submit", json=payload)
    
    assert response.status_code == 200
    assert response.json()["passed"] is False
    mock_db.add.assert_called_once()