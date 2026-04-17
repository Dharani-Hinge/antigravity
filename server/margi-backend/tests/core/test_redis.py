import pytest
from unittest.mock import patch, AsyncMock, MagicMock
from app.core.redis import is_rate_limited

@pytest.fixture
def anyio_backend():
    return 'asyncio'

@pytest.mark.anyio
@patch("app.core.redis.redis_client")
async def test_is_rate_limited_under_limit(mock_redis):
    """Test when the user has made fewer requests than the limit."""
    
    mock_pipe = AsyncMock()
    # Let's pretend the user has only made 3 requests.
    mock_pipe.execute.return_value = [1, 1, 3, 1] 
    
    # FIX: Force pipeline() to return the mock_pipe synchronously
    mock_redis.pipeline = MagicMock(return_value=mock_pipe)

    # Run the function: Limit is 5, user has 3
    result = await is_rate_limited("user@test.com", limit=5, window=60)
    
    assert result is False
    # Ensure all pipeline commands were queued
    mock_pipe.zremrangebyscore.assert_called_once()
    mock_pipe.zadd.assert_called_once()
    mock_pipe.zcard.assert_called_once()
    mock_pipe.expire.assert_called_once()
    mock_pipe.execute.assert_called_once()

@pytest.mark.anyio
@patch("app.core.redis.redis_client")
async def test_is_rate_limited_over_limit(mock_redis):
    """Test when the user has exceeded the request limit."""
    
    mock_pipe = AsyncMock()
    # Pretend the user has made 6 requests
    mock_pipe.execute.return_value = [1, 1, 6, 1] 
    
    # FIX: Force pipeline() to return the mock_pipe synchronously
    mock_redis.pipeline = MagicMock(return_value=mock_pipe)

    # Run the function: Limit is 5, user has 6
    result = await is_rate_limited("spammer@test.com", limit=5, window=60)
    
    assert result is True