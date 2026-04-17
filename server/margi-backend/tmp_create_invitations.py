import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from app.db.base import engine
from sqlalchemy import text

try:
    with engine.begin() as conn:
        # Create Notification table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS "Notification" (
                "id" VARCHAR PRIMARY KEY,
                "userId" VARCHAR NOT NULL REFERENCES "User"("id"),
                "title" VARCHAR NOT NULL,
                "message" VARCHAR NOT NULL,
                "type" VARCHAR DEFAULT 'PLATFORM',
                "isRead" BOOLEAN DEFAULT FALSE,
                "createdAt" TIMESTAMP WITHOUT TIME ZONE
            )
        """))
        
        # Create StudentInvitation table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS "StudentInvitation" (
                "id" VARCHAR PRIMARY KEY,
                "instituteId" VARCHAR NOT NULL REFERENCES "Institute"("id"),
                "email" VARCHAR NOT NULL,
                "name" VARCHAR,
                "rollNo" VARCHAR,
                "course" VARCHAR,
                "branch" VARCHAR,
                "status" VARCHAR DEFAULT 'PENDING',
                "createdAt" TIMESTAMP WITHOUT TIME ZONE
            )
        """))
        print("Invitation and Notification tables created successfully!")
except Exception as e:
    print(f"Error: {e}")
