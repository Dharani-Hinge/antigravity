import os

class Settings:
    SECRET_KEY: str = os.getenv("SECRET_KEY") or os.getenv("AUTH_SECRET") or "your-secret-key-change-this-in-production"
    ALGORITHM: str = "HS256"

    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

settings = Settings()
print(f"DEBUG: SECRET_KEY starts with: {settings.SECRET_KEY[:4]}... (length: {len(settings.SECRET_KEY)})")

