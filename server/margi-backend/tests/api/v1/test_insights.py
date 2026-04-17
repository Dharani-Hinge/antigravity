import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock, patch, AsyncMock
from app.main import app
from app.api.deps import get_current_user
from app.db.base import get_db
from app.db import models
import json
import datetime

client = TestClient(app)

# --- Fixtures & Mocks ---

def override_get_current_user():
    user = models.User(
        id="test-user-123", 
        email="test@example.com",
        industry="Technology",
        specialization="AI/ML",
        experience=3,
        skills=["Python", "PyTorch"]
    )
    return user

def override_get_db():
    return MagicMock()

app.dependency_overrides[get_current_user] = override_get_current_user
app.dependency_overrides[get_db] = override_get_db


# --- Tests ---

@patch("app.api.v1.insights.redis_client.get", new_callable=AsyncMock)
@patch("app.api.v1.insights.redis_client.setex", new_callable=AsyncMock)
def test_get_market_pulse_cache_hit(mock_setex, mock_redis_get):
    """Test that requesting an industry returns instantly from Redis if cached."""
    
    # 1. Simulate a Redis Cache HIT
    cached_data = {
        "industry": "Technology",
        "demandLevel": "HIGH",
        "salaryRanges": [{"role": "AI Engineer", "min": 10, "max": 20}]
    }
    mock_redis_get.return_value = json.dumps(cached_data)
    
    # 2. Mock DB to ensure it is NEVER called
    mock_db = MagicMock()
    app.dependency_overrides[get_db] = lambda: mock_db
    
    # Assuming router is mounted at /api/v1/insights
    response = client.get("/api/v1/insights/Technology")
    
    assert response.status_code == 200
    data = response.json()
    assert data["demandLevel"] == "HIGH"
    
    # Verify Redis was checked, and the DB was entirely bypassed
    mock_redis_get.assert_called_once()
    mock_db.query.assert_not_called()


@patch("app.api.v1.insights.redis_client.get", new_callable=AsyncMock)
@patch("app.api.v1.insights.redis_client.setex", new_callable=AsyncMock)
@patch("app.api.v1.insights.generativeai_industry_trends", new_callable=AsyncMock)
def test_get_market_pulse_db_hit(mock_ai, mock_setex, mock_redis_get):
    """Test that a Redis miss queries the DB, sets the cache, and bypasses AI."""
    
    # 1. Simulate Redis MISS
    mock_redis_get.return_value = None
    
    # 2. Simulate Database HIT
    mock_db = MagicMock()
    mock_query = MagicMock()
    mock_filter = MagicMock()
    mock_db.query.return_value = mock_query
    mock_query.filter.return_value = mock_filter
    
    fake_insight = models.IndustryInsight(
        industry="Technology",
        demandLevel="MEDIUM",
        salaryRanges=[]
    )
    mock_filter.first.return_value = fake_insight
    app.dependency_overrides[get_db] = lambda: mock_db
    
    response = client.get("/api/v1/insights/Technology")
    
    assert response.status_code == 200
    assert response.json()["demandLevel"] == "MEDIUM"
    
    # Verify DB was queried, AI was NOT called, and Redis was updated with the new data
    mock_db.query.assert_called_once()
    mock_ai.assert_not_called()
    mock_setex.assert_called_once()


@patch("app.api.v1.insights.redis_client.get", new_callable=AsyncMock)
@patch("app.api.v1.insights.redis_client.setex", new_callable=AsyncMock)
@patch("app.api.v1.insights.generativeai_industry_trends", new_callable=AsyncMock)
def test_get_market_pulse_ai_generation(mock_ai, mock_setex, mock_redis_get):
    """Test that an empty DB triggers the Gemini AI generation."""
    
    # 1. Simulate Redis MISS & DB MISS
    mock_redis_get.return_value = None
    mock_db = MagicMock()
    mock_query = MagicMock()
    mock_filter = MagicMock()
    mock_db.query.return_value = mock_query
    mock_query.filter.return_value = mock_filter
    mock_filter.first.return_value = None # Empty DB!
    app.dependency_overrides[get_db] = lambda: mock_db
    
    # 2. Mock the AI response
    mock_ai.return_value = {
        "salaryRanges": [{"role": "Prompt Engineer", "min": 8, "max": 15}],
        "growthRate": 15.5,
        "demandLevel": "HIGH",
        "topSkills": ["Python", "LLMs"],
        "marketOutlook": "POSITIVE",
        "keyTrends": ["Agentic AI"],
        "recommendedSkills": ["LangChain"],
        "salaryCurrency": "INR",
        "salaryFrequency": "Lakhs"
    }
    
    response = client.get("/api/v1/insights/Technology")
    
    assert response.status_code == 200
    
    # Verify the AI was called with the correct parameters
    mock_ai.assert_called_once_with("Technology", "Global", None)
    
    # Verify the new data was saved to the DB
    mock_db.add.assert_called_once()
    mock_db.commit.assert_called_once()


@patch("app.api.v1.insights.get_market_pulse", new_callable=AsyncMock)
def test_get_industry_trends(mock_get_pulse):
    """Test the /trends endpoint correctly extracts roles from salaryRanges."""
    
    # Mock the internal function call to return data with salaryRanges
    mock_get_pulse.return_value = {
        "salaryRanges": [
            {"role": "Data Scientist"},
            {"role": "ML Engineer"}
        ]
    }
    
    response = client.get("/api/v1/insights/trends")
    
    assert response.status_code == 200
    data = response.json()
    assert "trendingRoles" in data
    assert "Data Scientist" in data["trendingRoles"]
    assert "ML Engineer" in data["trendingRoles"]


@patch("app.api.v1.insights.get_market_pulse", new_callable=AsyncMock)
def test_get_industry_skills(mock_get_pulse):
    """Test the /skills endpoint correctly formats user context and upgrade skills."""
    
    mock_get_pulse.return_value = {
        "recommendedSkills": ["TensorFlow", "Docker"]
    }
    
    response = client.get("/api/v1/insights/skills")
    
    assert response.status_code == 200
    data = response.json()
    
    # Check that it pulled the mock user data correctly
    assert data["currentStatus"]["industry"] == "Technology"
    assert data["currentStatus"]["role"] == "AI/ML"
    assert data["currentStatus"]["primarySkill"] == "Python"
    
    # Check that it populated the upgrade skills
    assert data["upgradeSkills"] == ["TensorFlow", "Docker"]

def teardown_module(module):
    app.dependency_overrides.clear()