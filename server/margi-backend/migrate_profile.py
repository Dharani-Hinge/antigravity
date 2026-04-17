import os
from sqlalchemy import create_engine, text

DATABASE_URL = "postgresql://margi:npg_digoGqMb24xE@ep-nameless-feather-ad6tn4kj-pooler.c-2.us-east-1.aws.neon.tech/margi?sslmode=require&channel_binding=require"
engine = create_engine(DATABASE_URL)
with engine.connect() as conn:
    try:
        conn.execute(text('ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "profileAnalysis" JSONB;'))
        conn.commit()
        print("Migration successful")
    except Exception as e:
        print(f"Migration failed: {e}")
