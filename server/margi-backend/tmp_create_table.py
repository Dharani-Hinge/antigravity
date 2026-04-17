from app.db.base import SessionLocal, engine
from sqlalchemy import text, inspect
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def create_events_table():
    db = SessionLocal()
    try:
        inspector = inspect(engine)
        if "CampusEvent" not in inspector.get_table_names():
            print("Creating CampusEvent table...")
            db.execute(text("""
                CREATE TABLE IF NOT EXISTS "CampusEvent" (
                    id VARCHAR PRIMARY KEY,
                    "instituteId" VARCHAR NOT NULL REFERENCES "Institute"(id),
                    title VARCHAR NOT NULL,
                    "eventType" VARCHAR NOT NULL,
                    "eventDate" TIMESTAMP NOT NULL,
                    company VARCHAR,
                    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """))
            db.commit()
            print("CampusEvent table created successfully.")
        else:
            print("CampusEvent table already exists.")
    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_events_table()
