import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock, patch, AsyncMock
from app.main import app
from app.api.deps import get_current_user
from app.db.base import get_db
from app.db import models
import datetime

client = TestClient(app)

# --- Fixtures & Mocks ---
def override_get_current_user():
    # Setup a mock user with enough data to trigger the context builders
    user = models.User(
        id="test-user-123", 
        email="test@example.com",
        industry="Technology",
        userType="professional",
        experience=3,
        skills=["Python", "FastAPI"]
    )
    return user

def override_get_db():
    return MagicMock()

app.dependency_overrides[get_current_user] = override_get_current_user
app.dependency_overrides[get_db] = override_get_db

# --- Tests ---

@patch("app.api.v1.voice.start_voice_interview", new_callable=AsyncMock)
def test_start_voice_session(mock_start_voice):
    """Test the POST /start endpoint initializes an AI voice session successfully."""
    # Mock the AI service response
    mock_start_voice.return_value = {
        "greeting": "Hello, let's begin the interview.",
        "question": "Tell me about your experience with FastAPI."
    }
    
    # Assuming your router is mounted at /api/v1/voice in main.py
    response = client.post("/api/v1/voice/start")
    
    assert response.status_code == 200
    data = response.json()
    assert data["greeting"] == "Hello, let's begin the interview."
    assert data["question"] == "Tell me about your experience with FastAPI."
    
    # Verify the AI service was called with the correct user context string
    mock_start_voice.assert_called_once()
    args, kwargs = mock_start_voice.call_args
    assert "a professional with 3 years in Technology" in args[2]

@patch("app.api.v1.voice.generate_voice_turn", new_callable=AsyncMock)
def test_voice_turn_success(mock_voice_turn):
    """Test the POST /turn endpoint processes user speech and returns the next AI response."""
    mock_voice_turn.return_value = {
        "reply": "That is an excellent answer.",
        "next_question": "Now, how do you handle Redis caching?"
    }
    
    payload = {
        "history": [{"role": "assistant", "content": "Tell me about your experience with FastAPI."}],
        "userResponse": "I use it for building async APIs."
    }
    
    response = client.post("/api/v1/voice/turn", json=payload)
    
    assert response.status_code == 200
    data = response.json()
    assert data["reply"] == "That is an excellent answer."
    
    mock_voice_turn.assert_called_once_with(payload["history"], payload["userResponse"], "Technology")

def test_voice_turn_missing_response():
    """Test the POST /turn endpoint safely rejects requests with no user speech."""
    payload = {
        "history": [],
        "userResponse": "" # Empty response should trigger a 400
    }
    
    response = client.post("/api/v1/voice/turn", json=payload)
    
    assert response.status_code == 400
    assert response.json()["detail"] == "userResponse is required"

def test_save_voice_assessment():
    """Test the POST /save endpoint properly logs the assessment and triggers the background stats update."""
    mock_db = MagicMock()
    
    # Mock the duplicate check query to return None (meaning it's a new assessment)
    mock_query = MagicMock()
    mock_filter = MagicMock()
    mock_db.query.return_value = mock_query
    mock_query.filter.return_value = mock_filter
    mock_filter.first.return_value = None
    
    app.dependency_overrides[get_db] = lambda: mock_db
    
    payload = {
        "inputHash": "unique-hash-123",
        "result": {
            "score": 85.5,
            "questions": [{"q": "FastAPI?", "a": "Yes"}],
            "tips": ["Speak louder", "Use more technical terms"]
        }
    }
    
    # We patch the background tasks to ensure it doesn't actually try to update stats during the test
    with patch("fastapi.BackgroundTasks.add_task") as mock_bg_task:
        response = client.post("/api/v1/voice/save", json=payload)
        
        assert response.status_code == 200
        
        # Verify it was added to the DB
        mock_db.add.assert_called_once()
        mock_db.commit.assert_called_once()
        
        # Verify the background task for the stats engine was triggered!
        mock_bg_task.assert_called_once()
        args, kwargs = mock_bg_task.call_args
        # Should be called with the update_user_metrics function and the user's ID
        assert args[1] == "test-user-123" 

def test_get_voice_assessments():
    """Test the GET /assessments endpoint fetches history for the current user."""
    mock_db = MagicMock()
    
    mock_query = MagicMock()
    mock_filter = MagicMock()
    mock_order = MagicMock()
    
    mock_db.query.return_value = mock_query
    mock_query.filter.return_value = mock_filter
    mock_filter.order_by.return_value = mock_order
    
    fake_assessment = models.VoiceAssessment(
        id="voice-123",
        userId="test-user-123",
        quizScore=90.0,
        category="Voice"
    )
    mock_order.all.return_value = [fake_assessment]
    
    app.dependency_overrides[get_db] = lambda: mock_db
    
    response = client.get("/api/v1/voice/assessments")
    
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["quizScore"] == 90.0

def teardown_module(module):
    app.dependency_overrides.clear()
    