from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, JSON, Enum, ForeignKey, Index, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID, ARRAY, JSONB
from sqlalchemy.orm import relationship
from .base import Base
import datetime
import enum
import uuid

class DemandLevel(enum.Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"
    
class MarketOutlook(enum.Enum):
    POSITIVE = "POSITIVE"
    NEGATIVE = "NEGATIVE"
    NEUTRAL = "NEUTRAL"

class User(Base):
    __tablename__ = "User"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=True)
    imageUrl = Column(String, nullable=True)
    industry = Column(String, nullable=True)
    specialization = Column(String, nullable=True)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    bio = Column(String, nullable=True)
    experience = Column(Integer, nullable=True)
    skills = Column(ARRAY(String), default=[])
    branch = Column(String, nullable=True)
    college = Column(String, nullable=True)
    role = Column(String, default="STUDENT")
    instituteId = Column(String, ForeignKey("Institute.id"), nullable=True)

    
    # Missing fields from Prisma
    currentPeriodEnd = Column(DateTime, nullable=True)
    currentYear = Column(Integer, nullable=True)
    degree = Column(String, nullable=True)
    graduationYear = Column(Integer, nullable=True)
    isGraduated = Column(Boolean, nullable=True)
    location = Column(String, nullable=True)
    monthlyUsage = Column(JSONB, default={"resume": 0, "interview": 0, "coverLetter": 0, "voiceInterview": 0})
    plan = Column(String, default="FREE")
    razorpayCustomerId = Column(String, nullable=True)
    razorpaySubscriptionId = Column(String, unique=True, nullable=True)
    userType = Column(String, nullable=True)
    password = Column(String, nullable=True)
    
    # New Onboarding Fields
    currentLevel = Column(String, nullable=True)
    department = Column(String, nullable=True)
    workMode = Column(String, nullable=True)
    expectedCurrency = Column(String, nullable=True)
    dashboardInsights = Column(JSONB, nullable=True)
    
    bannedAt = Column(DateTime, nullable=True)
    failedLoginAttempts = Column(Integer, default=0)
    lastLogin = Column(DateTime, nullable=True)
    referralCode = Column(String, nullable=True)
    weakAreas = Column(ARRAY(String), default=[])
    learnabilityScore = Column(Float, nullable=True)
    decisionQuality = Column(JSONB, nullable=True)
    actionCount = Column(Integer, default=0)
    secretInsight = Column(String, nullable=True)
    githubToken = Column(String, nullable=True)
    profileAnalysis = Column(JSONB, nullable=True)

    # Relationships
    assessments = relationship("Assessment", back_populates="user")
    resumes = relationship("Resume", back_populates="user")
    voiceAssessments = relationship("VoiceAssessment", back_populates="user")
    voiceQuestionPools = relationship("VoiceQuestionPool", back_populates="user")
    milestones = relationship("CareerMilestone", back_populates="user")
    badges = relationship("VerificationBadge", back_populates="user")
    jobApplications = relationship("JobApplication", back_populates="user")
    coverLetters = relationship("CoverLetter", back_populates="user")
    quizPools = relationship("QuizPool", back_populates="user")
    instituteJoinRequests = relationship("InstituteJoinRequest", back_populates="student")
    interviews = relationship("Interview", back_populates="user")
    portfolioProjects = relationship("PortfolioProject", back_populates="user")
    institute = relationship("Institute", back_populates="admins", overlaps="enrolledInstitute,students")
    enrolledInstitute = relationship("Institute", foreign_keys=[instituteId], back_populates="students", overlaps="admins,institute")
    

class PortfolioProject(Base):
    __tablename__ = "PortfolioProject"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    htmlUrl = Column(String, nullable=False)
    techStack = Column(ARRAY(String), default=[])
    repoId = Column(String, nullable=True) # GitHub repository ID
    category = Column(String, nullable=True) # e.g., Web App, ML Project, Backend
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    user = relationship("User", back_populates="portfolioProjects")

class JobApplication(Base):
    __tablename__ = "JobApplication"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    jobId = Column(String, nullable=False)
    jobTitle = Column(String, nullable=False)
    employerName = Column(String, nullable=False)
    employerLogo = Column(String, nullable=True)
    jobApplyLink = Column(String, nullable=True)
    resumeId = Column(String, ForeignKey("Resume.id"), nullable=True)
    status = Column(String, default="applied")
    appliedAt = Column(DateTime, default=datetime.datetime.utcnow)
    analysis = Column(JSONB, nullable=True)
    feedback = Column(String, nullable=True)
    isVetted = Column(Boolean, default=False)
    
    user = relationship("User", back_populates="jobApplications")
    resume = relationship("Resume", back_populates="applications")

class Assessment(Base):
    __tablename__ = "Assessment"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    quizScore = Column(Float, nullable=False)
    questions = Column(JSONB, nullable=False)
    category = Column(String, nullable=False)
    improvementTip = Column(String, nullable=True)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    interviewType = Column(String, default="Technical")
    inputHash = Column(String, nullable=True)
    
    user = relationship("User", back_populates="assessments")

class VoiceAssessment(Base):
    __tablename__ = "VoiceAssessment"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    quizScore = Column(Float, nullable=False)
    questions = Column(JSONB, nullable=False)
    category = Column(String, default="Voice")
    improvementTip = Column(String, nullable=True)
    strengths = Column(ARRAY(String), default=[])
    communicationQuality = Column(String, default="average")
    clarityScore = Column(Float, nullable=True)
    confidenceScore = Column(Float, nullable=True)
    fillerWordCount = Column(Integer, default=0)
    improvePoints = Column(ARRAY(String), default=[])
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    inputHash = Column(String, nullable=True)
    
    user = relationship("User", back_populates="voiceAssessments")

class Resume(Base):
    __tablename__ = "Resume"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    content = Column(String, nullable=False)
    atsScore = Column(Float, nullable=True)
    feedback = Column(String, nullable=True)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    inputHash = Column(String, nullable=True)
    title = Column(String, default="My Resume")
    fileUrl = Column(String, nullable=True)
    
    user = relationship("User", back_populates="resumes")
    applications = relationship("JobApplication", back_populates="resume")

class CoverLetter(Base):
    __tablename__ = "CoverLetter"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    content = Column(String, nullable=False)
    jobDescription = Column(String, nullable=True)
    companyName = Column(String, nullable=False)
    jobTitle = Column(String, nullable=False)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    inputHash = Column(String, nullable=True)
    status = Column(String, default="generated")
    
    user = relationship("User", back_populates="coverLetters")

class QuizPool(Base):
    __tablename__ = "QuizPool"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    interviewType = Column(String, nullable=False)
    questions = Column(JSONB, nullable=False)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="quizPools")

class VoiceQuestionPool(Base):
    __tablename__ = "VoiceQuestionPool"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    industry = Column(String, nullable=False)
    questions = Column(JSONB, nullable=False)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="voiceQuestionPools")

class IndustryInsight(Base):
    __tablename__ = "IndustryInsight"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    industry = Column(String, index=True, nullable=False)
    salaryRanges = Column(JSONB, nullable=True)
    growthRate = Column(Float, nullable=False)
    demandLevel = Column(String, nullable=False)
    topSkills = Column(ARRAY(String), default=[])
    marketOutlook = Column(String, nullable=False)
    keyTrends = Column(ARRAY(String), default=[])
    recommendedSkills = Column(ARRAY(String), default=[])
    lastUpdated = Column(DateTime, default=datetime.datetime.utcnow)
    nextUpdate = Column(DateTime, nullable=True)
    location = Column(String, nullable=False)
    salaryCurrency = Column(String, default="INR")
    salaryFrequency = Column(String, default="Lakhs")
    
    __table_args__ = (UniqueConstraint('industry', 'location', name='_industry_location_uc'),)

class InstituteJoinRequest(Base):
    __tablename__ = "InstituteJoinRequest"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    instituteId = Column(String, ForeignKey("Institute.id"), nullable=False)
    studentId = Column(String, ForeignKey("User.id"), nullable=False)
    status = Column(String, default="PENDING") # PENDING, APPROVED, REJECTED
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    
    institute = relationship("Institute", back_populates="joinRequests")
    student = relationship("User", back_populates="instituteJoinRequests")

class CareerMilestone(Base):
    __tablename__ = "CareerMilestone"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    week = Column(Integer, nullable=False)
    title = Column(String, nullable=False)
    content = Column(String, nullable=False)
    tasks = Column(JSON, default=list)  # List of sub-tasks: [{"id": str, "text": str, "completed": bool}]
    status = Column(String, default="PENDING")
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="milestones")

class Interview(Base):
    __tablename__ = "Interview"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    deltaScore = Column(Float, nullable=True)
    learnabilityScore = Column(Float, nullable=True)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="interviews")

class VerificationBadge(Base):
    __tablename__ = "VerificationBadge"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    uniqueShareableId = Column(String, unique=True, index=True, nullable=False)
    percentileRank = Column(Float, nullable=False)
    roleNiche = Column(String, nullable=False)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    updatedAt = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="badges")
    __table_args__ = (UniqueConstraint('userId', 'roleNiche', name='_user_role_niche_uc'),)

class VerificationCode(Base):
    __tablename__ = "VerificationCode"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, nullable=False)
    code = Column(String, nullable=False)
    expiresAt = Column(DateTime, nullable=False)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)
    
    __table_args__ = (UniqueConstraint('email', 'code', name='_email_code_uc'),)

class PasswordResetToken(Base):
    __tablename__ = "PasswordResetToken"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, nullable=False, index=True)
    token = Column(String, unique=True, nullable=False)
    expiresAt = Column(DateTime, nullable=False)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)

class ProcessedWebhook(Base):
    __tablename__ = "ProcessedWebhook"
    id = Column(String, primary_key=True)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)

class Institute (Base):
    __tablename__ = "Institute"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    adminEmail = Column(String, unique=True, index=True)
    inviteCode = Column(String, unique=True)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)

    # New institution profile fields
    institutionType = Column(String, nullable=True)  # School, College, University, etc.
    phone = Column(String, nullable=True)
    website = Column(String, nullable=True)
    country = Column(String, nullable=True)
    state = Column(String, nullable=True)
    city = Column(String, nullable=True)
    fullAddress = Column(String, nullable=True)
    yearEstablished = Column(Integer, nullable=True)
    studentCount = Column(Integer, nullable=True)
    logoUrl = Column(String, nullable=True)

    # Primary admin info (stored on the institute record for reference)
    adminName = Column(String, nullable=True)
    adminPhone = Column(String, nullable=True)
    adminDesignation = Column(String, nullable=True)  # Principal, HOD, Director, etc.

    # Control Center Settings
    minCgpa = Column(Float, default=7.0)
    allowBacklogStudents = Column(Boolean, default=False)
    autoSendOffers = Column(Boolean, default=True)
    emailNotifications = Column(Boolean, default=True)
    whatsappAlerts = Column(Boolean, default=True)

    admins = relationship("User", back_populates="institute", overlaps="enrolledInstitute,students")
    students = relationship("User", foreign_keys="[User.instituteId]", back_populates="enrolledInstitute", overlaps="admins,institute")
    joinRequests = relationship("InstituteJoinRequest", back_populates="institute")
    events = relationship("CampusEvent", back_populates="institute")
    certifications = relationship("InstituteCertification", back_populates="institute")
    faculty = relationship("InstituteFaculty", back_populates="institute")
    companies = relationship("InstituteCompany", back_populates="institute")
    jobs = relationship("InstituteJob", back_populates="institute")
    studentInvitations = relationship("StudentInvitation", back_populates="institute")

class InstituteJob(Base):
    __tablename__ = "InstituteJob"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    instituteId = Column(String, ForeignKey("Institute.id"), nullable=False)
    title = Column(String, nullable=False) # e.g. "SDE-1 @ Google"
    status = Column(String, default="Active")
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)

    institute = relationship("Institute", back_populates="jobs")

class CampusEvent(Base):
    __tablename__ = "CampusEvent"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    instituteId = Column(String, ForeignKey("Institute.id"), nullable=False)
    title = Column(String, nullable=False)
    eventType = Column(String, nullable=False) # e.g., 'Placement', 'Training', 'Event', 'Workshop'
    eventDate = Column(DateTime, nullable=False)
    company = Column(String, nullable=True)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)

    institute = relationship("Institute", back_populates="events")

class InstituteCertification(Base):
    __tablename__ = "InstituteCertification"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    instituteId = Column(String, ForeignKey("Institute.id"), nullable=False)
    name = Column(String, nullable=False)
    enrolledCount = Column(Integer, default=0)
    completedCount = Column(Integer, default=0)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)

    institute = relationship("Institute", back_populates="certifications")

class InstituteFaculty(Base):
    __tablename__ = "InstituteFaculty"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    instituteId = Column(String, ForeignKey("Institute.id"), nullable=False)
    name = Column(String, nullable=False)
    department = Column(String, nullable=False)
    modules = Column(ARRAY(String), default=[])
    studentsCount = Column(Integer, default=0)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)

    institute = relationship("Institute", back_populates="faculty")

class InstituteCompany(Base):
    __tablename__ = "InstituteCompany"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    instituteId = Column(String, ForeignKey("Institute.id"), nullable=False)
    name = Column(String, nullable=False)
    hrName = Column(String, nullable=True)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    status = Column(String, default="Active") # Active, Pending, Inactive
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)

    institute = relationship("Institute", back_populates="companies")

class Notification(Base):
    __tablename__ = "Notification"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    userId = Column(String, ForeignKey("User.id"), nullable=False)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    type = Column(String, default="PLATFORM") # PLATFORM, EMAIL, SYSTEM
    isRead = Column(Boolean, default=False)
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", backref="notifications")

class StudentInvitation(Base):
    __tablename__ = "StudentInvitation"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    instituteId = Column(String, ForeignKey("Institute.id"), nullable=False)
    email = Column(String, nullable=False, index=True)
    name = Column(String, nullable=True)
    rollNo = Column(String, nullable=True)
    course = Column(String, nullable=True)
    branch = Column(String, nullable=True)
    status = Column(String, default="PENDING") # PENDING, ACCEPTED
    createdAt = Column(DateTime, default=datetime.datetime.utcnow)

    institute = relationship("Institute", back_populates="studentInvitations")