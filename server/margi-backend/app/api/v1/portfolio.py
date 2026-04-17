from fastapi import APIRouter, Depends, HTTPException, Header, Body
from sqlalchemy.orm import Session
from typing import List, Optional
from app.db import models, base
from app.api.deps import get_current_user
from app.services.github_service import github_service
import uuid
import datetime
import os
import httpx

router = APIRouter()

@router.get("/ping")
async def ping_portfolio():
    return {"status": "ok", "app": "portfolio"}

@router.post("/sync-github")
async def sync_github(
    data: dict = Body(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Exchange GitHub code for a token and save it to the current user."""
    code = data.get("code")
    redirect_uri = data.get("redirect_uri")
    
    if not code:
        raise HTTPException(status_code=400, detail="Code required")
        
    github_id = os.getenv("GITHUB_ID")
    github_secret = os.getenv("GITHUB_SECRET")
    
    if not github_id or not github_secret:
        raise HTTPException(status_code=500, detail="GitHub OAuth not configured on server")

    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://github.com/login/oauth/access_token",
            headers={"Accept": "application/json"},
            data={
                "client_id": github_id,
                "client_secret": github_secret,
                "code": code,
                "redirect_uri": redirect_uri
            }
        )
        
        if response.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to exchange code for token")
            
        res_data = response.json()
        access_token = res_data.get("access_token")
        
        if not access_token:
            raise HTTPException(status_code=400, detail=f"No access token in response: {res_data.get('error_description', 'Unknown error')}")
            
        # Save token to current user
        current_user.githubToken = access_token
        current_user.updatedAt = datetime.datetime.utcnow()
        db.commit()
        
        return {
            "success": True, 
            "message": "GitHub connected successfully",
            "githubToken": access_token
        }

@router.get("/github-repos")
async def get_github_repos(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db),
    x_github_token: Optional[str] = Header(None)
):
    """Fetch user's GitHub repositories."""
    token = x_github_token or current_user.githubToken
    if not token:
        raise HTTPException(status_code=400, detail="GitHub account not connected")
    
    repos = await github_service.fetch_user_repos(token)
    return repos

@router.post("/projects")
async def add_projects(
    projects_data: List[dict] = Body(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db),
    x_github_token: Optional[str] = Header(None)
):
    """Save selected GitHub repositories to the portfolio vault."""
    saved_projects = []
    
    # Update githubToken if provided
    if x_github_token and current_user.githubToken != x_github_token:
        current_user.githubToken = x_github_token
        db.add(current_user)
    
    for p in projects_data:
        # Check if already exists
        existing = db.query(models.PortfolioProject).filter(
            models.PortfolioProject.userId == current_user.id,
            models.PortfolioProject.repoId == str(p.get("repoId"))
        ).first()
        
        if existing:
            continue
            
        new_project = models.PortfolioProject(
            id=str(uuid.uuid4()),
            userId=current_user.id,
            name=p.get("name"),
            description=p.get("description"),
            htmlUrl=p.get("htmlUrl"),
            techStack=p.get("techStack", []),
            repoId=str(p.get("repoId")),
            category=p.get("category", "Web App"),
            createdAt=datetime.datetime.utcnow(),
            updatedAt=datetime.datetime.utcnow()
        )
        db.add(new_project)
        saved_projects.append(new_project)
    
    current_user.profileAnalysis = None
    db.add(current_user)
    db.commit()
    return {"message": f"{len(saved_projects)} projects added", "count": len(saved_projects)}


@router.get("/projects")
async def list_projects(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """List all projects in the user's portfolio vault."""
    projects = db.query(models.PortfolioProject).filter(
        models.PortfolioProject.userId == current_user.id
    ).order_by(models.PortfolioProject.createdAt.desc()).all()
    
    return projects

@router.delete("/projects/{project_id}")
async def delete_project(
    project_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(base.get_db)
):
    """Delete a project from the portfolio vault."""
    project = db.query(models.PortfolioProject).filter(
        models.PortfolioProject.id == project_id,
        models.PortfolioProject.userId == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db.delete(project)
    current_user.profileAnalysis = None
    db.add(current_user)
    db.commit()

    
    return {"message": "Project deleted successfully"}
