import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock, patch, AsyncMock
from app.main import app
from app.api.deps import get_current_user
from app.db.base import get_db
from app.db import models

client = TestClient(app)

# --- Fixtures & Mocks ---
def override_get_current_user():
    user = models.User(id="test-user-123", email="test@example.com")
    return user

app.dependency_overrides[get_current_user] = override_get_current_user

# --- Tests ---

@patch("app.api.v1.dashboard.get_cache", new_callable=AsyncMock)
@patch("app.api.v1.dashboard.set_cache", new_callable=AsyncMock)
def test_dashboard_stats_cache_miss(mock_set_cache, mock_get_cache):
    """Test that the dashboard queries the DB and sets the cache if no cache exists."""
    # 1. Simulate a cache miss (Redis returns None)
    mock_get_cache.return_value = None
    
    mock_db = MagicMock()
    mock_query = MagicMock()
    mock_options = MagicMock()
    mock_filter = MagicMock()
    
    # Mock the database chain
    mock_db.query.return_value = mock_query
    mock_query.options.return_value = mock_options
    mock_options.filter.return_value = mock_filter
    
    # Fake user with empty relationships to satisfy the full_data builder
    fake_user = models.User(id="test-user-123", email="test@example.com")
    mock_filter.first.return_value = fake_user
    
    app.dependency_overrides[get_db] = lambda: mock_db
    
    # We also need to mock the internal get_app_count to avoid real DB calls
    with patch("app.api.v1.dashboard.get_app_count", new_callable=AsyncMock) as mock_app_count:
        mock_app_count.return_value = 5
        
        response = client.get("/api/v1/dashboard/stats")
        
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "test@example.com"
        assert data["total_applications"] == 5
        
        # Verify the DB was actually queried
        mock_db.query.assert_called_once()
        
        # Verify the result was saved to Redis!
        mock_set_cache.assert_called_once()
        args, kwargs = mock_set_cache.call_args
        assert args[0] == "dashboard_stats:test-user-123" # The cache key

@patch("app.api.v1.dashboard.get_cache", new_callable=AsyncMock)
@patch("app.api.v1.dashboard.set_cache", new_callable=AsyncMock)
def test_dashboard_stats_cache_hit(mock_set_cache, mock_get_cache):
    """Test that the dashboard returns data instantly from Redis without hitting the DB."""
    
    # 1. Simulate a cache HIT (Redis has our data)
    cached_payload = {
        "id": "test-user-123",
        "email": "cached@example.com",
        "total_applications": 42
    }
    mock_get_cache.return_value = cached_payload
    
    # We will use a MagicMock for the DB, but we expect it to NEVER be called
    mock_db = MagicMock()
    app.dependency_overrides[get_db] = lambda: mock_db
    
    response = client.get("/api/v1/dashboard/stats")
    
    assert response.status_code == 200
    data = response.json()
    
    # Verify it returned the cached data
    assert data["email"] == "cached@example.com"
    assert data["total_applications"] == 42
    
    # The ultimate test: Make sure the database was completely bypassed!
    mock_db.query.assert_not_called()
    mock_set_cache.assert_not_called()

@patch("app.api.v1.dashboard.delete_cache", new_callable=AsyncMock)
@patch("app.api.v1.dashboard.update_user_metrics", new_callable=AsyncMock)
def test_force_sync_stats(mock_update_metrics, mock_delete_cache):
    """Test that syncing stats recalculates metrics and clears the Redis cache."""
    response = client.post("/api/v1/dashboard/stats/sync")
    
    assert response.status_code == 200
    assert response.json()["message"] == "Metrics synchronized successfully."
    
    # Verify the stats engine ran
    mock_update_metrics.assert_called_once_with("test-user-123")
    
    # Verify the old cache was deleted
    mock_delete_cache.assert_called_once_with("dashboard_stats:test-user-123")

def teardown_module(module):
    app.dependency_overrides.clear()