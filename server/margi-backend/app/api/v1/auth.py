from fastapi import APIRouter, Depends, HTTPException, Body, status, BackgroundTasks
from sqlalchemy.orm import Session
from app.db import models, base
from app.core.security import verify_password, get_password_hash, create_access_token
from app.core.redis import is_rate_limited
from app.core.email import schedule_email
from app.core.templates import get_otp_template, get_password_reset_template
import datetime
import os

import random
import string
import uuid

router = APIRouter()

@router.post("/login")
async def login(
    data: dict = Body(...),
    db: Session = Depends(base.get_db)
):
    email = data.get("email")
    password = data.get("password")
    
    if not email or not password:
        raise HTTPException(status_code=400, detail="Email and password required")

    # Rate limiting
    if await is_rate_limited(f"login_attempt:{email}", limit=5, window=300):
        raise HTTPException(status_code=429, detail="Too many failed login attempts. Please try again later.")

    user = db.query(models.User).filter(models.User.email == email).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    if user.bannedAt:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is banned"
        )
    
    if not user.password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="This account uses Google Sign-In. Please use 'Continue with Google'."
        )

    if not verify_password(password, user.password):
        # Increment failed attempts
        user.failedLoginAttempts += 1
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    # Success
    user.lastLogin = datetime.datetime.now(datetime.UTC)
    user.failedLoginAttempts = 0
    db.commit()
    db.refresh(user)

    access_token = create_access_token(subject=user.email)

    return {
        "access_token": access_token,
        "token": access_token, # Alias for frontend compatibility
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "role":user.role,
            "instituteId":user.instituteId,
            "name": user.name,
            "imageUrl": user.imageUrl,
            "plan": user.plan,
            "onboarded": bool(user.industry)
        }
    }


@router.post("/google-oauth")
async def google_oauth(
    data: dict = Body(...),
    db: Session = Depends(base.get_db)
):
    """
    Handles Google OAuth sign-in / sign-up.
    Accepts a Google ID token (from NextAuth), verifies it against Google's public certs,
    then:
      - Creates a new user if they don't exist (saves imageUrl from Google profile)
      - Logs in an existing user
    Returns a JWT access_token + user data + is_new_user flag.
    """
    google_id_token = data.get("id_token")
    
    if not google_id_token:
        raise HTTPException(status_code=400, detail="Google ID token required")

    # Verify the Google ID token
    try:
        from google.oauth2 import id_token as google_id_token_lib
        from google.auth.transport import requests as google_requests

        google_client_id = os.getenv("GOOGLE_CLIENT_ID")
        if not google_client_id:
            raise HTTPException(status_code=500, detail="Google OAuth not configured on server")

        id_info = google_id_token_lib.verify_oauth2_token(
            google_id_token,
            google_requests.Request(),
            google_client_id
        )

        # Extract user info from the verified token
        google_email = id_info.get("email")
        google_name = id_info.get("name")
        google_picture = id_info.get("picture")  # This is the profile image URL
        email_verified = id_info.get("email_verified", False)

        if not google_email:
            raise HTTPException(status_code=400, detail="Could not extract email from Google token")

        if not email_verified:
            raise HTTPException(status_code=400, detail="Google email is not verified")

    except ValueError as e:
        # google-auth raises ValueError for invalid tokens
        raise HTTPException(status_code=401, detail=f"Invalid Google token: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Failed to verify Google token: {str(e)}")

    # Rate limiting
    if await is_rate_limited(f"google_oauth:{google_email}", limit=10, window=300):
        raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")

    # Check if user already exists
    existing_user = db.query(models.User).filter(models.User.email == google_email).first()

    is_new_user = False

    if existing_user:
        # Existing user — log them in
        if existing_user.bannedAt:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is banned"
            )

        # Update their profile picture if it changed (Google pic can change)
        # BUT: Don't overwrite if they uploaded a custom image (starts with data:image/)
        if google_picture and existing_user.imageUrl != google_picture:
            is_custom = existing_user.imageUrl and existing_user.imageUrl.startswith("data:image/")
            if not is_custom:
                existing_user.imageUrl = google_picture

        existing_user.lastLogin = datetime.datetime.now(datetime.UTC)
        db.commit()
        db.refresh(existing_user)

        user = existing_user

    else:
        # New user — create account with Google profile data
        is_new_user = True
        new_user = models.User(
            id=str(uuid.uuid4()),
            email=google_email,
            name=google_name,
            imageUrl=google_picture,  # Save Google profile photo URL
            password=None,            # No password — Google OAuth account
            createdAt=datetime.datetime.now(datetime.UTC),
            lastLogin=datetime.datetime.now(datetime.UTC),
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        user = new_user

    access_token = create_access_token(subject=user.email)

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "is_new_user": is_new_user,
        "user": {
            "id": user.id,
            "email": user.email,
            "role":user.role,
            "instituteId":user.instituteId,
            "name": user.name,
            "imageUrl": user.imageUrl,
            "plan": user.plan,
            "onboarded": bool(user.industry)
        }
    }


@router.post("/github-oauth")
async def github_oauth(
    data: dict = Body(...),
    db: Session = Depends(base.get_db)
):
    """
    Handles GitHub OAuth sync/login.
    Accepts a GitHub access token, verifies it, and returns a backend JWT.
    """
    github_access_token = data.get("access_token")
    if not github_access_token:
        raise HTTPException(status_code=400, detail="GitHub access token required")

    from app.services.github_service import github_service

    # 1. Fetch GitHub profile
    gh_profile = await github_service.fetch_user_profile(github_access_token)
    if not gh_profile:
        raise HTTPException(status_code=401, detail="Invalid GitHub token or could not fetch profile")

    # 2. Fetch emails (GitHub can have hidden emails)
    gh_emails = await github_service.fetch_user_emails(github_access_token)
    email = None
    
    # Try to find primary verified email
    for e_info in gh_emails:
        if e_info.get("primary") and e_info.get("verified"):
            email = e_info.get("email")
            break
    
    # Fallback to any verified email
    if not email:
        for e_info in gh_emails:
            if e_info.get("verified"):
                email = e_info.get("email")
                break
    
    # Fallback to profile email
    if not email:
        email = gh_profile.get("email")

    if not email:
        raise HTTPException(status_code=400, detail="Could not retrieve a verified email from GitHub")

    # 3. Upsert user
    user = db.query(models.User).filter(models.User.email == email).first()
    is_new_user = False

    if not user:
        is_new_user = True
        user = models.User(
            id=str(uuid.uuid4()),
            email=email,
            name=gh_profile.get("name") or gh_profile.get("login"),
            imageUrl=gh_profile.get("avatar_url"),
            createdAt=datetime.datetime.now(datetime.UTC),
        )
        db.add(user)
    
    # 4. Always update githubToken
    user.githubToken = github_access_token
    user.lastLogin = datetime.datetime.now(datetime.UTC)
    
    db.commit()
    db.refresh(user)

    # 5. Create backend JWT
    access_token = create_access_token(subject=user.email)

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "is_new_user": is_new_user,
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "imageUrl": user.imageUrl,
            "plan": user.plan,
            "onboarded": bool(user.industry)
        }
    }


@router.post("/send-otp")
async def send_otp(background_tasks: BackgroundTasks, data: dict = Body(...), db: Session = Depends(base.get_db)):
    email = data.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="Email required")
    
    if await is_rate_limited(f"otp_send:{email}", limit=3, window=600):
        raise HTTPException(status_code=429, detail="Too many OTP requests. Try again in 10 minutes.")

    code = "".join(random.choices(string.digits, k=6))
    expires_at = datetime.datetime.utcnow() + datetime.timedelta(minutes=10)

    # Clean up old codes
    db.query(models.VerificationCode).filter(models.VerificationCode.email == email).delete()
    
    verification = models.VerificationCode(
        email=email,
        code=code,
        expiresAt=expires_at
    )
    db.add(verification)
    db.commit()

    # Log the OTP for debugging
    print(f"[DEBUG] Registration OTP for {email}: {code}")
    
    # Schedule the email
    schedule_email(background_tasks, email, "Your Gradvaly Verification Code", get_otp_template(code))

    return {"success": True, "message": "Verification code sent"}


@router.post("/register")
async def register(data: dict = Body(...), db: Session = Depends(base.get_db)):
    email = data.get("email")
    otp = data.get("otp")
    password = data.get("password")
    name = data.get("name")
    referralCode = data.get("referralCode")

    if not all([email, otp, password, name]):
        raise HTTPException(status_code=400, detail="All fields required")

    verification = db.query(models.VerificationCode).filter(
        models.VerificationCode.email == email,
        models.VerificationCode.code == otp
    ).first()

    if not verification or verification.expiresAt < datetime.datetime.utcnow():
        raise HTTPException(status_code=400, detail="Invalid or expired verification code")

    existing_user = db.query(models.User).filter(models.User.email == email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")

    new_user = models.User(
        id=str(uuid.uuid4()),
        email=email,
        name=name,
        password=get_password_hash(password),
        referralCode=referralCode,
        createdAt=datetime.datetime.now(datetime.UTC)
    )
    db.add(new_user)
    db.delete(verification)
    db.commit()
    db.refresh(new_user)

    return {"success": True, "userId": new_user.id}



@router.post("/send-password-reset-otp")
async def send_password_reset_otp(background_tasks: BackgroundTasks, data: dict = Body(...), db: Session = Depends(base.get_db)):
    email = data.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="Email required")
    
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        return {"success": True} # Silent return for security

    code = "".join(random.choices(string.digits, k=6))
    expires_at = datetime.datetime.utcnow() + datetime.timedelta(minutes=10)

    db.query(models.PasswordResetToken).filter(models.PasswordResetToken.email == email).delete()
    
    reset_token = models.PasswordResetToken(
        email=email,
        token=code,
        expiresAt=expires_at
    )
    db.add(reset_token)
    db.commit()

    # Log the OTP for debugging
    print(f"[DEBUG] Password Reset OTP for {email}: {code}")

    # Schedule the email
    schedule_email(background_tasks, email, "Gradvaly Password Reset", get_password_reset_template(code))

    return {"success": True}


@router.post("/verify-password-reset-otp")
async def verify_password_reset_otp(data: dict = Body(...), db: Session = Depends(base.get_db)):
    email = data.get("email")
    otp = data.get("otp")
    
    token_record = db.query(models.PasswordResetToken).filter(
        models.PasswordResetToken.email == email,
        models.PasswordResetToken.token == otp
    ).first()

    if not token_record or token_record.expiresAt < datetime.datetime.utcnow():
        raise HTTPException(status_code=400, detail="Invalid or expired code")

    return {"success": True}

@router.post("/reset-password")
async def reset_password(data: dict = Body(...), db: Session = Depends(base.get_db)):
    email = data.get("email")
    otp = data.get("otp")
    new_password = data.get("password")

    token_record = db.query(models.PasswordResetToken).filter(
        models.PasswordResetToken.email == email,
        models.PasswordResetToken.token == otp
    ).first()

    if not token_record or token_record.expiresAt < datetime.datetime.utcnow():
        raise HTTPException(status_code=400, detail="Invalid or expired session")

    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    
    user.password = get_password_hash(new_password)
    db.delete(token_record)
    db.commit()

    return {"success": True}
