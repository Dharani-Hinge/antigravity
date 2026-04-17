import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv()

print(f"BOOT-DB: Loading DATABASE_URL...")
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    print("BOOT-DB: ERROR: DATABASE_URL is not set!")
else:
    print(f"BOOT-DB: DATABASE_URL found (length: {len(DATABASE_URL)})")

print("BOOT-DB: Creating SQLAlchemy engine...")
engine = create_engine(DATABASE_URL,
    pool_size=10,
    max_overflow=20,
    pool_recycle=3600,
    pool_pre_ping=True)
print("BOOT-DB: Engine created.")

print("BOOT-DB: Creating sessionmaker...")
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
print("BOOT-DB: Sessionmaker created.")

Base = declarative_base()
print("BOOT-DB: Base class created.")


def get_db():
    print("[DB] Creating session...")
    db = SessionLocal()
    try:
        yield db
    except Exception as e:
        print(f"[DB] Session error: {e}")
        raise e
    finally:
        print("[DB] Closing session.")
        db.close()
