import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

from app.api.v1.interview import router, _generation_in_progress
from app.api.deps import get_current_user
from app.db.base import get_db
from app.db import models

fastapi_app= FastAPI()
fastapi_app.include_router(router, prefix="/interview")
client = TestClient(fastapi_app)

def get_mock_user():
    return models.User(
        id="user-123", 
        email="test@example.com",
        industry="Technology",
        experience=2,
        skills=["Python", "FastAPI"]
    )

@pytest.fixture
def mock_dependencies():
    mock_user = get_mock_user()
    mock_db = MagicMock()
    
    fastapi_app.dependency_overrides[get_current_user] = lambda: mock_user
    fastapi_app.dependency_overrides[get_db] = lambda: mock_db
    
    # Always clear the global lock before and after each test
    _generation_in_progress.clear()
    
    yield mock_user, mock_db
    
    _generation_in_progress.clear()
    fastapi_app.dependency_overrides.clear()

def test_test_interview_endpoint():
    response = client.get("/interview/test")
    assert response.status_code == 200
    assert response.json()["status"] == "interview api is working"

@patch("app.api.v1.interview.init_quiz_pool_worker")
def test_start_interview_new_generation(mock_worker, mock_dependencies):
    mock_user, mock_db = mock_dependencies
    
    # Mock the DB to pretend no fresh pools exist
    mock_db.query.return_value.filter.return_value.all.return_value = []
    
    response = client.post("/interview/start")
    
    assert response.status_code == 200
    assert "Generating your personalized interview pool" in response.json()["status"]
    
    # Because FastAPI TestClient runs background tasks synchronously, 
    # our mocked worker should have been called!
    mock_worker.assert_called_once()
    assert mock_user.id in _generation_in_progress

def test_start_interview_already_in_progress(mock_dependencies):
    mock_user, mock_db = mock_dependencies
    
    # Manually lock the generation state
    _generation_in_progress.add(mock_user.id)
    
    response = client.post("/interview/start")
    
    assert response.status_code == 200
    assert "already in progress" in response.json()["status"]

def test_get_pool_status(mock_dependencies):
    mock_user, mock_db = mock_dependencies
    
    # Setup a mock pool for Technical, but none for Aptitude/HR
    mock_tech_pool = models.QuizPool(questions=[{"q": "1"}, {"q": "2"}])
    
    # We have to side_effect the first() call to return the pool only for Technical
    def mock_first_behavior():
        yield mock_tech_pool
        yield None # Aptitude
        yield None # HR
        
    iterator = mock_first_behavior()
    mock_db.query.return_value.filter.return_value.first.side_effect = lambda: next(iterator, None)
    
    # Mock the fingerprint checking to return empty (no used questions)
    with patch("app.api.v1.interview._get_used_question_fingerprints", return_value=set()):
        response = client.get("/interview/pool/status")
        
    assert response.status_code == 200
    data = response.json()
    assert data["Technical"]["ready"] is True
    assert data["Technical"]["questionCount"] == 2
    assert data["Aptitude"]["ready"] is False
    assert data["generatingNow"] is False

@patch("app.api.v1.interview.update_user_metrics")
def test_save_assessment(mock_update_metrics, mock_dependencies):
    mock_user, mock_db = mock_dependencies
    
    payload = {
        "score": 85.5,
        "type": "Technical",
        "quizData": [{"question": "What is Python?", "answer": "Language"}]
    }
    
    response = client.post("/interview/assessment", json=payload)
    
    assert response.status_code == 200
    assert response.json()["quizScore"] == 85.5
    assert response.json()["category"] == "Technical"
    
    mock_db.add.assert_called_once()
    mock_db.commit.assert_called_once()
    mock_update_metrics.assert_called_once_with(mock_user.id)

def test_get_assessments(mock_dependencies):
    mock_user, mock_db = mock_dependencies
    
    mock_db.query.return_value.filter.return_value.order_by.return_value.all.return_value = [
        models.Assessment(id="a1", quizScore=90),
        models.Assessment(id="a2", quizScore=80)
    ]
    
    response = client.get("/interview/assessments")
    assert response.status_code == 200
    assert len(response.json()) == 2
    assert response.json()[0]["id"] == "a1"