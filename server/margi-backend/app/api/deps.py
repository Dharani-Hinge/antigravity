from fastapi import Depends, HTTPException, Header
from app.core.security import verify_token
from app.db.base import get_db
from app.db import models
from sqlalchemy.orm import Session

async def get_current_user(authorization: str = Header(None), db: Session = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        token = authorization.split(" ")[1]
        payload = verify_token(token)
        if not payload:
            print(f"[AUTH-DEBUG] Token verification returned None for token: {token[:10]}...")
            raise HTTPException(status_code=401, detail="Invalid token")
            
        print(f"[AUTH-DEBUG] Token payload received: {payload}")
        email = payload.get("email") or payload.get("sub")
        user_id = payload.get("id") or payload.get("userId")
        
        if email:
            user = db.query(models.User).filter(models.User.email == email).first()
        elif user_id:
            user = db.query(models.User).filter(models.User.id == user_id).first()
        else:
            print("[AUTH-DEBUG] No email or userId in payload")
            raise HTTPException(status_code=401, detail="Invalid token payload")
            
        if not user:
            print(f"[AUTH-DEBUG] User not found for email/id: {email or user_id}")
            raise HTTPException(status_code=401, detail="Invalid user")

        return user
    except HTTPException:
        raise
    except Exception as e:
        print(f"[AUTH] Error in get_current_user: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=401, detail="Authentication error")