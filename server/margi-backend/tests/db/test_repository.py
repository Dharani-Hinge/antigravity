import pytest
import uuid
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.dialects.postgresql import ARRAY, JSONB

from app.db.base import Base
from app.db import models
from app.db.repository import get_user_applications_optimized

import sqlite3
import json
# Teach SQLite how to safely insert Python lists and dicts
sqlite3.register_adapter(list, json.dumps)
sqlite3.register_adapter(dict, json.dumps)

# --- SQLITE POSTGRES HACKS ---
# Teach SQLite how to handle Postgres-specific types during tests
@compiles(ARRAY, 'sqlite')
def compile_array(element, compiler, **kw):
    return "TEXT"

@compiles(JSONB, 'sqlite')
def compile_jsonb(element, compiler, **kw):
    return "TEXT"
# -----------------------------

# 1. Setup the In-Memory SQLite Engine
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture()
def db_session():
    """Fixture to create a fresh DB for each test, then drop it."""
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)

def test_get_user_applications_optimized(db_session):
    """Test fetching job applications with their joined resumes."""
    
    # -- Arrange: Seed the database with fake data --
    user_id = str(uuid.uuid4())
    test_user = models.User(id=user_id, email="repo@test.com", name="Repo User")
    db_session.add(test_user)
    
    resume_id = str(uuid.uuid4())
    test_resume = models.Resume(id=resume_id, userId=user_id, content="Highly skilled AI Engineer")
    db_session.add(test_resume)
    
    fastapi_app = models.JobApplication(
        id=str(uuid.uuid4()),
        userId=user_id,
        jobId="job-999",
        jobTitle="Senior AI/ML Engineer",
        employerName="OpenAI",
        resumeId=resume_id
    )
    db_session.add(fastapi_app)
    db_session.commit()

    # -- Act: Call the function we are testing --
    applications = get_user_applications_optimized(db_session, user_id)

    # -- Assert: Ensure the data returned exactly what we expected --
    assert len(applications) == 1
    assert applications[0].jobTitle == "Senior AI/ML Engineer"
    
    # Crucial assertion: Ensure the `joinedload` successfully fetched the resume!
    assert applications[0].resume is not None
    assert applications[0].resume.content == "Highly skilled AI Engineer"
    assert applications[0].resumeId == resume_id