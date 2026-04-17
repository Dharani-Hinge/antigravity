import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

# Import the specific router and dependencies we need to test
from app.api.v1.user import router
from app.api.deps import get_current_user
from app.db.base import get_db
from app.db import models

# Create a barebone FastAPI app just for testing this specific router
fastapi_app = FastAPI()
fastapi_app.include_router(router)
client = TestClient(fastapi_app)

# Helper function to generate a fake user for our tests
def get_mock_user():
    # Using a real User model instance makes testing hasattr() and setattr() perfect
    return models.User(
        id="user-123",
        email="test@example.com",
        name="Original Name",
        industry="Tech",
        plan="free",
        skills=["Python", "React"]
    )

@pytest.fixture
def mock_dependencies():
    """Intercepts FastAPI dependencies to inject our fake user and mock DB."""
    mock_user = get_mock_user()
    
    # Create a mock database session
    mock_db = MagicMock()
    # When the router calls db.merge(current_user), return our mock user
    mock_db.merge.return_value = mock_user 
    
    # Overriding the dependencies!
    fastapi_app.dependency_overrides[get_current_user] = lambda: mock_user
    fastapi_app.dependency_overrides[get_db] = lambda: mock_db
    
    yield mock_user, mock_db
    
    # Clean up overrides after the test finishes
    fastapi_app.dependency_overrides.clear()

@patch("app.api.v1.user.is_rate_limited", return_value=False)
def test_read_user_me_success(mock_rate_limit, mock_dependencies):
    """Test fetching user profile successfully."""
    response = client.get("/me")
    
    assert response.status_code == 200
    data = response.json()
    
    # Check if the data maps correctly from our mock user
    assert data["email"] == "test@example.com"
    assert data["onboarded"] is True
    assert "React" in data["skills"]

@patch("app.api.v1.user.is_rate_limited", return_value=True)
def test_read_user_me_rate_limited(mock_rate_limit, mock_dependencies):
    """Test the rate limiter blocking excessive requests."""
    response = client.get("/me")
    
    # FIXED: Used '==' instead of '=' for comparison
    assert response.status_code == 429
    assert response.json()["detail"] == "Too many requests"

def test_update_user_success(mock_dependencies):
    """Test updating user profile fields dynamically."""
    mock_user, mock_db = mock_dependencies
    
    # We want to change the name and industry, and try to inject a fake field
    update_payload = {
        "name": "Updated Name", 
        "industry": "Finance",
        "hacker_field": "Should be ignored"
    }
    
    response = client.post("/update", json=update_payload)
    
    assert response.status_code == 200
    assert response.json() == {"success": True}
    
    # 1. Verify DB merge was called
    mock_db.merge.assert_called_once_with(mock_user)
    
    # 2. Verify that the attributes were actually updated on the user object
    assert mock_user.name == "Updated Name"
    assert mock_user.industry == "Finance"
    
    # 3. Verify that the invalid field was safely ignored by the hasattr() check
    assert not hasattr(mock_user, "hacker_field")
    
    # 4. Verify that the DB saved the changes
    mock_db.commit.assert_called_once()
    mock_db.refresh.assert_called_once_with(mock_user)