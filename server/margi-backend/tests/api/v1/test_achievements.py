import pytest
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
        id="user-999", 
        name="Test Candidate",
        industry="Data Science", 
        learnabilityScore=85.0
    )

app.dependency_overrides[get_current_user] = override_get_current_user

# --- Tests ---

def test_issue_badge_new():
    """Test that a badge is created with a unique shareable ID."""
    mock_db = MagicMock()
    # Mock the percentile calculation to return 90th percentile
    with patch("app.api.v1.achievements.calculate_percentile", return_value=90.0):
        # Mock the DB check to return None (no existing badge)
        mock_db.query.return_value.filter_by.return_value.first.return_value = None
        app.dependency_overrides[get_db] = lambda: mock_db
        
        response = client.post("/api/v1/achievements/badge/issue")
        
        assert response.status_code == 200
        data = response.json()
        assert "BADGE-" in data["uniqueShareableId"]
        assert data["percentileRank"] == 90.0
        mock_db.add.assert_called_once()

def test_verify_badge_public():
    """Test the public verification endpoint returns correct user data."""
    mock_db = MagicMock()
    # Create a mock badge object
    fake_user = MagicMock(name="Test Candidate")
    fake_badge = models.VerificationBadge(
        uniqueShareableId="BADGE-12345",
        roleNiche="Data Science",
        percentileRank=95.0,
        user=fake_user
    )
    fake_user.name = "Test Candidate"
    
    mock_db.query.return_value.filter.return_value.first.return_value = fake_badge
    app.dependency_overrides[get_db] = lambda: mock_db
    
    response = client.get("/api/v1/achievements/badge/verify/BADGE-12345")
    
    assert response.status_code == 200
    assert response.json()["user"] == "Test Candidate"
    assert response.json()["rank"] == 95.0

@patch("app.api.v1.achievements.create_user_milestones", new_callable=AsyncMock)
def test_generate_milestones_trigger(mock_service):
    """Test that the milestone endpoint triggers the AI service."""
    mock_service.return_value = True
    
    response = client.post("/api/v1/achievements/milestones/generate")
    
    assert response.status_code == 200
    assert response.json()["status"] == "success"
    mock_service.assert_called_once()

def teardown_module(module):
    app.dependency_overrides.clear()