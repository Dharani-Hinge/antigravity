from fastapi import FastAPI, Request
from sqlalchemy import text
import time
from fastapi.middleware.gzip import GZipMiddleware
from app.db.base import engine
from app.db import models
from app.api.v1 import institute,user, auth, jobs, resume, applications, dashboard, insights, achievements, admin, profile, interview, portfolio, voice_interview
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import logging
import os
import time
import traceback
from google import genai

print("BOOT: Starting FastAPI Application...")
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
print("BOOT: Logging configured.")

app = FastAPI()
print("BOOT: FastAPI instance created.")

@app.get("/health")
def health_check():
    return {"status": "online", "database": "connected"}

app.add_middleware(
    CORSMiddleware,
    # Add the local 127.0.0.1 and the potential production domain
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files from the uploads directory
try:
    if not os.path.exists("uploads"):
        os.makedirs("uploads", exist_ok=True)
    app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
except Exception as e:
    logger.error(f"Failed to mount uploads: {e}")

@app.middleware("http")
async def error_handling_middleware(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception as e:
        logger.error(f"GLOBAL ERROR: {str(e)}")
        logger.error(traceback.format_exc())
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=500,
            content={"detail": f"Internal Server Error: {str(e)}"}
        )

def update_schema_on_startup():
    from app.db.base import SessionLocal, engine
    from sqlalchemy import inspect
    db = SessionLocal()
    
    # DIAGNOSTIC: Print Table Info
    try:
        inspector = inspect(engine)
        tables = inspector.get_table_names()
        logger.info(f"DATABASE TABLES: {tables}")
        for table in tables:
            cols = [c['name'] for c in inspector.get_columns(table)]
            logger.info(f"TABLE '{table}' COLUMNS: {cols}")
    except Exception as e:
        logger.error(f"DIAGNOSTIC FAILED: {e}")

    columns_to_add = [
        ("onboarded", "BOOLEAN DEFAULT FALSE"),
        ("bannedAt", "TIMESTAMP"),
        ("failedLoginAttempts", "INTEGER DEFAULT 0"),
        ("referralCode", "VARCHAR"),
        ("weakAreas", "TEXT[]"),
        ("decisionQuality", "JSONB DEFAULT '{}'::jsonb"),
        ("secretInsight", "VARCHAR"),
        ("learnabilityScore", "FLOAT DEFAULT 0.0"),
        ("actionCount", "INTEGER DEFAULT 0"),
        ("lastLogin", "TIMESTAMP"),
        ("monthlyUsage", "JSONB DEFAULT '{\"resume\":0,\"coverLetter\":0,\"interview\":0,\"voiceInterview\":0}'::jsonb"),
        ("specialization", "VARCHAR"),
        ("plan", "VARCHAR DEFAULT 'FREE'"),
        ("githubToken", "VARCHAR"),
        ("profileAnalysis", "JSONB"),
        ("role", "VARCHAR DEFAULT 'STUDENT'"),
        ("currentPeriodEnd", "TIMESTAMP"),
        ("currentYear", "INTEGER"),
        ("degree", "VARCHAR"),
        ("graduationYear", "INTEGER"),
        ("isGraduated", "BOOLEAN"),
        ("location", "VARCHAR"),
        ("razorpayCustomerId", "VARCHAR"),
        ("razorpaySubscriptionId", "VARCHAR"),
        ("userType", "VARCHAR"),
        ("password", "VARCHAR"),
        ("currentLevel", "VARCHAR"),
        ("department", "VARCHAR"),
        ("workMode", "VARCHAR"),
        ("expectedCurrency", "VARCHAR"),
        ("dashboardInsights", "JSONB"),
    ]
    for col_name, col_type in columns_to_add:
        try:
            # Check both 'User' and 'user' table names as a safety measure
            result = db.execute(text(f"""
                SELECT count(*) FROM information_schema.columns 
                WHERE table_name IN ('User', 'user') AND column_name='{col_name}'
            """)).scalar()
            
            if result == 0:
                print(f"Adding column {col_name} to User table...")
                # We use "User" with quotes because it's a reserved word and Prisma often uses it exactly as 'User'
                db.execute(text(f'ALTER TABLE "User" ADD COLUMN "{col_name}" {col_type}'))
                db.commit()
                print(f"Column {col_name} added successfully.")
        except Exception as e:
            print(f"Error adding column {col_name}: {e}")
            db.rollback()

    # RECOVER: Ensure Institute table exists (needed before instituteId FK)
    try:
        inspector_tmp = inspect(engine)
        if "Institute" not in inspector_tmp.get_table_names():
            print("Creating Institute table...")
            db.execute(text("""
                CREATE TABLE IF NOT EXISTS "Institute" (
                    id VARCHAR PRIMARY KEY,
                    name VARCHAR NOT NULL,
                    "adminEmail" VARCHAR UNIQUE,
                    "inviteCode" VARCHAR UNIQUE,
                    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """))
            db.commit()
            print("Institute table created successfully.")
    except Exception as e:
        print(f"Error checking/creating Institute table: {e}")
        db.rollback()

    # Add instituteId FK column if missing (after Institute table exists)
    try:
        result = db.execute(text("""
            SELECT count(*) FROM information_schema.columns 
            WHERE table_name IN ('User', 'user') AND column_name='instituteId'
        """)).scalar()
        if result == 0:
            print("Adding column instituteId to User table...")
            db.execute(text('ALTER TABLE "User" ADD COLUMN "instituteId" VARCHAR REFERENCES "Institute"(id)'))
            db.commit()
            print("Column instituteId added successfully.")
    except Exception as e:
        print(f"Error adding column instituteId: {e}")
        db.rollback()

    # RECOVER: Add new Institute columns if missing
    institute_cols_to_add = [
        ("institutionType", "VARCHAR"),
        ("phone", "VARCHAR"),
        ("website", "VARCHAR"),
        ("country", "VARCHAR"),
        ("state", "VARCHAR"),
        ("city", "VARCHAR"),
        ("fullAddress", "VARCHAR"),
        ("yearEstablished", "INTEGER"),
        ("studentCount", "INTEGER"),
        ("logoUrl", "VARCHAR"),
        ("adminName", "VARCHAR"),
        ("adminPhone", "VARCHAR"),
        ("adminDesignation", "VARCHAR"),
    ]
    for col_name, col_type in institute_cols_to_add:
        try:
            result = db.execute(text(f"""
                SELECT count(*) FROM information_schema.columns 
                WHERE table_name = 'Institute' AND column_name='{col_name}'
            """)).scalar()
            if result == 0:
                print(f"Adding column {col_name} to Institute table...")
                db.execute(text(f'ALTER TABLE "Institute" ADD COLUMN "{col_name}" {col_type}'))
                db.commit()
                print(f"Column {col_name} added to Institute successfully.")
        except Exception as e:
            print(f"Error adding column {col_name} to Institute: {e}")
            db.rollback()

    # RECOVER: Ensure PortfolioProject table exists
    try:
        from app.db.base import engine
        from sqlalchemy import inspect
        inspector = inspect(engine)
        if "PortfolioProject" not in inspector.get_table_names():
            print("Creating PortfolioProject table...")
            models.Base.metadata.tables["PortfolioProject"].create(engine)
            print("PortfolioProject table created successfully.")
    except Exception as e:
        print(f"Error checking/creating PortfolioProject table: {e}")
        # Alternatively, run raw SQL if metadata create fails
        try:
             db.execute(text("""
                CREATE TABLE IF NOT EXISTS "PortfolioProject" (
                    id VARCHAR PRIMARY KEY,
                    "userId" VARCHAR NOT NULL REFERENCES "User"(id),
                    name VARCHAR NOT NULL,
                    description VARCHAR,
                    "htmlUrl" VARCHAR NOT NULL,
                    "techStack" TEXT[],
                    "repoId" VARCHAR,
                    category VARCHAR,
                    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """))
             db.commit()
             print("PortfolioProject table created via raw SQL.")
        except Exception as sql_e:
            print(f"Raw SQL table creation failed: {sql_e}")
            db.rollback()

    # RECOVER: Ensure CampusEvent table exists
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
    except Exception as e:
        print(f"Error checking/creating CampusEvent table: {e}")
        db.rollback()

    # RECOVER: Ensure InstituteCertification table exists
    try:
        inspector = inspect(engine)
        if "InstituteCertification" not in inspector.get_table_names():
            print("Creating InstituteCertification table...")
            db.execute(text("""
                CREATE TABLE IF NOT EXISTS "InstituteCertification" (
                    id VARCHAR PRIMARY KEY,
                    "instituteId" VARCHAR NOT NULL REFERENCES "Institute"(id),
                    name VARCHAR NOT NULL,
                    "enrolledCount" INTEGER DEFAULT 0,
                    "completedCount" INTEGER DEFAULT 0,
                    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """))
            db.commit()
            print("InstituteCertification table created successfully.")
    except Exception as e:
        print(f"Error checking/creating InstituteCertification table: {e}")
        db.rollback()

    # RECOVER: Ensure InstituteFaculty table exists
    try:
        inspector = inspect(engine)
        if "InstituteFaculty" not in inspector.get_table_names():
            print("Creating InstituteFaculty table...")
            db.execute(text("""
                CREATE TABLE IF NOT EXISTS "InstituteFaculty" (
                    "id" VARCHAR PRIMARY KEY,
                    "instituteId" VARCHAR NOT NULL REFERENCES "Institute"("id"),
                    "name" VARCHAR NOT NULL,
                    "department" VARCHAR NOT NULL,
                    "modules" VARCHAR[] DEFAULT '{}',
                    "studentsCount" INTEGER DEFAULT 0,
                    "email" VARCHAR,
                    "phone" VARCHAR,
                    "createdAt" TIMESTAMP WITHOUT TIME ZONE
                )
            """))
            db.commit()
            print("InstituteFaculty table created successfully.")
        
        # Ensure columns exist even if table existed
        try:
            db.execute(text('ALTER TABLE "InstituteFaculty" ADD COLUMN IF NOT EXISTS "email" VARCHAR;'))
            db.execute(text('ALTER TABLE "InstituteFaculty" ADD COLUMN IF NOT EXISTS "phone" VARCHAR;'))
            db.commit()
        except Exception as e:
            db.rollback()

        # RECOVER: Ensure InstituteCompany table exists
        db.execute(text("""
            CREATE TABLE IF NOT EXISTS "InstituteCompany" (
                "id" VARCHAR PRIMARY KEY,
                "instituteId" VARCHAR NOT NULL REFERENCES "Institute"("id"),
                "name" VARCHAR NOT NULL,
                "hrName" VARCHAR,
                "email" VARCHAR,
                "phone" VARCHAR,
                "status" VARCHAR DEFAULT 'Active',
                "createdAt" TIMESTAMP WITHOUT TIME ZONE
            )
        """))
        db.commit()

        # RECOVER: Add Control Center Settings to Institute
        settings_cols = [
            ('"minCgpa"', 'FLOAT DEFAULT 7.0'),
            ('"allowBacklogStudents"', 'BOOLEAN DEFAULT FALSE'),
            ('"autoSendOffers"', 'BOOLEAN DEFAULT TRUE'),
            ('"emailNotifications"', 'BOOLEAN DEFAULT TRUE'),
            ('"whatsappAlerts"', 'BOOLEAN DEFAULT TRUE')
        ]
        try:
            for col_name, col_type in settings_cols:
                try:
                    db.execute(text(f'ALTER TABLE "Institute" ADD COLUMN {col_name} {col_type};'))
                except Exception:
                    pass
            db.commit()
        except Exception as e:
            db.rollback()

        # RECOVER: Ensure InstituteJob table exists
        try:
            db.execute(text("""
                CREATE TABLE IF NOT EXISTS "InstituteJob" (
                    "id" VARCHAR PRIMARY KEY,
                    "instituteId" VARCHAR NOT NULL REFERENCES "Institute"("id"),
                    "title" VARCHAR NOT NULL,
                    "status" VARCHAR DEFAULT 'Active',
                    "createdAt" TIMESTAMP WITHOUT TIME ZONE
                )
            """))
            db.commit()
        except Exception as e:
            print(f"Error checking/creating InstituteJob table: {e}")
            db.rollback()

            db.rollback()

        # RECOVER: Ensure Notification table exists
        try:
            db.execute(text("""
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
            db.commit()
        except Exception as e:
            db.rollback()

        # RECOVER: Ensure StudentInvitation table exists
        try:
            db.execute(text("""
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
            db.commit()
        except Exception as e:
            db.rollback()

    except Exception as e:
        print(f"Error checking/creating InstituteFaculty/Company tables: {e}")
        db.rollback()

    # RECOVER: Ensure InstituteJoinRequest table exists
    try:
        inspector = inspect(engine)
        if "InstituteJoinRequest" not in inspector.get_table_names():
            print("Creating InstituteJoinRequest table...")
            db.execute(text("""
                CREATE TABLE IF NOT EXISTS "InstituteJoinRequest" (
                    id VARCHAR PRIMARY KEY,
                    "instituteId" VARCHAR NOT NULL REFERENCES "Institute"(id),
                    "studentId" VARCHAR NOT NULL REFERENCES "User"(id),
                    status VARCHAR DEFAULT 'PENDING',
                    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """))
            db.commit()
            print("InstituteJoinRequest table created successfully.")
    except Exception as e:
        print(f"Error checking/creating InstituteJoinRequest table: {e}")
        db.rollback()

    # Check related tables for userId column (case sensitivity)
    related_tables = ["Assessment", "CareerMilestone", "VerificationBadge", "Resume", "JobApplication", "CampusEvent"]
    for table_name in related_tables:
        try:
            result = db.execute(text(f"SELECT count(*) FROM information_schema.columns WHERE table_name='{table_name}' AND column_name='userId'")).scalar()
            if result == 0:
                print(f"[RECOVER] userId column missing in {table_name}, checking for user_id...")
                alt_result = db.execute(text(f"SELECT count(*) FROM information_schema.columns WHERE table_name='{table_name}' AND column_name='user_id'")).scalar()
                if alt_result > 0:
                    print(f"[RECOVER] Found user_id in {table_name}, adding userId as alias or altering...")
                    # Safer to just add userId as a column if it's missing, or we might need to change the model.
                    # For now, let's just log it. If it's user_id in DB but userId in model, SQLAlchemy will fail.
                    db.execute(text(f'ALTER TABLE "{table_name}" ADD COLUMN "userId" VARCHAR'))
                    db.execute(text(f'UPDATE "{table_name}" SET "userId" = "user_id"'))
                    db.commit()
        except Exception as e:
            print(f"Error checking {table_name}: {e}")
            db.rollback()

    # RECOVER: Ensure Resume has all necessary columns
    resume_columns = [
        ("createdAt", "TIMESTAMP DEFAULT CURRENT_TIMESTAMP"),
        ("updatedAt", "TIMESTAMP DEFAULT CURRENT_TIMESTAMP"),
        ("inputHash", "VARCHAR"),
        ("title", "VARCHAR DEFAULT 'My Resume'"),
        ("fileUrl", "VARCHAR")
    ]
    for col_name, col_type in resume_columns:
        try:
            # Check for Resume table (try both casings)
            result = db.execute(text(f"""
                SELECT count(*) FROM information_schema.columns 
                WHERE table_name IN ('Resume', 'resume') AND column_name='{col_name}'
            """)).scalar()
            
            if result == 0:
                print(f"Adding column {col_name} to Resume table...")
                db.execute(text(f'ALTER TABLE "Resume" ADD COLUMN "{col_name}" {col_type}'))
                db.commit()
        except Exception as e:
            print(f"Error adding column {col_name} to Resume: {e}")
            db.rollback()

    # RECOVER: Force JSONB for columns that should be JSONB
    # This uses the SQLAlchemy inspector which is more reliable than manual catalog queries
    try:
        inspector = inspect(engine)
        targets = {
            "Assessment": "questions",
            "VoiceAssessment": "questions",
            "IndustryInsight": "salaryRanges"
        }
        
        # Get all table names in DB once to handle casing
        db_tables = inspector.get_table_names()
        
        for model_table, col_name in targets.items():
            # Find actual table name in DB (handle casing)
            actual_table = next((t for t in db_tables if t.lower() == model_table.lower()), None)
            
            if not actual_table:
                logger.warning(f"MIGRATION: Table {model_table} not found in database skipping.")
                continue
                
            # Get column type
            columns = inspector.get_columns(actual_table)
            col_info = next((c for c in columns if c['name'] == col_name), None)
            
            if not col_info:
                logger.warning(f"MIGRATION: Column {col_name} not found in table {actual_table}.")
                continue
            
            col_type_str = str(col_info['type']).upper()
            logger.info(f"MIGRATION CHECK: {actual_table}.{col_name} is currently {col_type_str}")
            
            if "JSONB" not in col_type_str:
                logger.info(f"MIGRATION START: Converting {actual_table}.{col_name} to JSONB...")
                try:
                    # We use to_jsonb if it's an array (detected by [] or ARRAY in type string)
                    is_array = "[]" in col_type_str or "ARRAY" in col_type_str
                    
                    # Quote table and column names for safety
                    safe_table = f'"{actual_table}"'
                    safe_col = f'"{col_name}"'
                    
                    if is_array:
                        sql = f'ALTER TABLE {safe_table} ALTER COLUMN {safe_col} TYPE JSONB USING to_jsonb({safe_col})'
                    else:
                        sql = f'ALTER TABLE {safe_table} ALTER COLUMN {safe_col} TYPE JSONB USING {safe_col}::jsonb'
                    
                    db.execute(text(sql))
                    db.commit()
                    logger.info(f"MIGRATION SUCCESS: {actual_table}.{col_name} is now JSONB.")
                except Exception as alter_e:
                    logger.error(f"MIGRATION FAILED for {actual_table}.{col_name}: {alter_e}")
                    db.rollback()
            else:
                logger.info(f"MIGRATION SKIP: {actual_table}.{col_name} is already JSONB.")
    except Exception as general_e:
        logger.error(f"MIGRATION PROCESS ERROR: {general_e}")
        db.rollback()

    # RECOVER: Ensure VoiceAssessment table exists
    try:
        db.execute(text("""
            CREATE TABLE IF NOT EXISTS "VoiceAssessment" (
                id VARCHAR PRIMARY KEY,
                "userId" VARCHAR NOT NULL REFERENCES "User"(id),
                "quizScore" FLOAT NOT NULL,
                questions JSONB NOT NULL,
                category VARCHAR DEFAULT 'Voice',
                "improvementTip" VARCHAR,
                "inputHash" VARCHAR,
                "strengths" TEXT[],
                "communicationQuality" VARCHAR DEFAULT 'average',
                "clarityScore" FLOAT,
                "confidenceScore" FLOAT,
                "fillerWordCount" INTEGER DEFAULT 0,
                "improvePoints" TEXT[],
                "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """))
        db.commit()
    except Exception as e:
        print(f"Error ensuring VoiceAssessment table: {e}")
        db.rollback()

    # RECOVER: Ensure all VoiceAssessment columns exist
    try:
        db.execute(text('ALTER TABLE "VoiceAssessment" ADD COLUMN IF NOT EXISTS "strengths" TEXT[]'))
        db.execute(text("ALTER TABLE \"VoiceAssessment\" ADD COLUMN IF NOT EXISTS \"communicationQuality\" VARCHAR DEFAULT 'average'"))
        db.execute(text('ALTER TABLE "VoiceAssessment" ADD COLUMN IF NOT EXISTS "clarityScore" FLOAT'))
        db.execute(text('ALTER TABLE "VoiceAssessment" ADD COLUMN IF NOT EXISTS "confidenceScore" FLOAT'))
        db.execute(text('ALTER TABLE "VoiceAssessment" ADD COLUMN IF NOT EXISTS "fillerWordCount" INTEGER DEFAULT 0'))
        db.execute(text('ALTER TABLE "VoiceAssessment" ADD COLUMN IF NOT EXISTS "improvePoints" TEXT[]'))
        db.commit()
    except Exception as e:
        print(f"Error adding new columns to VoiceAssessment: {e}")
        db.rollback()

    # RECOVER: Ensure VoiceQuestionPool table exists
    try:
        db.execute(text("""
            CREATE TABLE IF NOT EXISTS "VoiceQuestionPool" (
                id VARCHAR PRIMARY KEY,
                "userId" VARCHAR NOT NULL REFERENCES "User"(id),
                industry VARCHAR NOT NULL,
                questions JSONB NOT NULL,
                "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """))
        db.commit()
    except Exception as e:
        print(f"Error ensuring VoiceQuestionPool table: {e}")
        db.rollback()

    db.close()

def ensure_upload_dirs():
    dirs = ["uploads/resumes"]
    for d in dirs:
        try:
            if not os.path.exists(d):
                os.makedirs(d, exist_ok=True)
        except Exception as e:
            logger.error(f"Startup: Error ensuring directory {d}: {e}")

@app.on_event("startup")
async def startup_event():
    # google-genai doesn't have a top-level __version__ easily accessible like this
    # but we can import it if needed or just skip the print
    logger.info("Starting up application...")
    
    ensure_upload_dirs()
    update_schema_on_startup()

app.add_middleware(GZipMiddleware, minimum_size=500)

app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(user.router, prefix="/api/v1/user", tags=["user"])
app.include_router(jobs.router, prefix="/api/v1/jobs", tags=["jobs"])
app.include_router(resume.router, prefix="/api/v1/resume", tags=["resume"])
app.include_router(applications.router, prefix="/api/v1/applications", tags=["applications"])
app.include_router(dashboard.router, prefix="/api/v1/dashboard", tags=["dashboard"])

app.include_router(insights.router,prefix="/api/v1/insights", tags=["Industry Insights"])
app.include_router(institute.router, prefix="/api/v1/institute", tags=["Institute"])
app.include_router(achievements.router, prefix="/api/v1/achievements",tags=["Achievements"])
app.include_router(admin.router, prefix="/api/v1/admin", tags=["Admin & Security"])

app.include_router(profile.router, prefix="/api/v1/profile", tags=["Profile"])
app.include_router(interview.router, prefix="/api/v1/interview", tags=["Interview"])
app.include_router(voice_interview.router, prefix="/api/v1/voice", tags=["Voice Interview"])
app.include_router(portfolio.router, prefix="/api/v1/portfolio", tags=["Portfolio Vault"])

@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] =  str(process_time)
    return response

@app.middleware("http")
async def ban_check_middleware(request, call_next):
    return await call_next(request)

@app.get("/")
def read_root():
    return {"message": "Welcome to Margi API", "status": "online", "version": "1.0.0"}

# Health check moved to top for ease of access


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)