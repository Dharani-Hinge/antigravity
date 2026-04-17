from fastapi import APIRouter, Depends, HTTPException,BackgroundTasks
from app.api.deps import get_current_user
from app.db import models, base
from app.core.redis import set_cache, get_cache, delete_cache
from sqlalchemy.orm import Session
import secrets
from app.core.email import schedule_email
from app.core.templates import get_otp_template

router = APIRouter()

@router.post("/request-otp")
async def request_otp(email:str,background_tasks: BackgroundTasks, db:Session =Depends(base.get_db)):

    otp ="".join([str(secrets.randbelow(10)) for _ in range(6)])

    await set_cache(f"otp:{email}", otp, expire_seconds=600)

    schedule_email(background_tasks,email,"Your Verification Code", get_otp_template(otp))
    return {"message": "OTP sent to your email."}

@router.post("/verify-otp")
async def verify_otp(email: str, code:str):
    stored_otp = await get_cache(f"otp:{email}")

    if not stored_otp or stored_otp != code:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")
    
    await delete_cache(f"otp:{email}")
    return {"message": "Verification successful"}
