"""
Rocket Resume - Main FastAPI Server
"""
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, Header, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
import uuid
import jwt
import bcrypt
import json
import io
import base64
import random
import re
from reportlab.lib.pagesizes import letter, A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

from models import (
    User, UserCreate, UserLogin, UserUpdate, UserRole, PaymentStatus, SubscriptionTier,
    UserSession, Resume, ResumeCreate, ResumeUpdate, ResumeTemplate, KnowledgeArticle,
    SiteIntelligence, Banner, MotivationalPhrase, FilterCategory, UserPermission,
    PaymentTransaction, VisitorActivity, DashboardStats, ChatMessage, ChatSession,
    Education, Experience, Skill, RESUME_SECTORS, TEMPLATE_COLOR_SCHEMES,
    DEFAULT_MOTIVATIONAL_PHRASES, generate_id
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'rocket_resume_secret_key')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRATION_HOURS = 168  # 7 days

# Create the main app
app = FastAPI(title="Rocket Resume API", version="0.1.0")

# Create routers
api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/auth", tags=["Authentication"])
resume_router = APIRouter(prefix="/resumes", tags=["Resumes"])
admin_router = APIRouter(prefix="/admin", tags=["Admin"])
superadmin_router = APIRouter(prefix="/superadmin", tags=["Super Admin"])
ai_router = APIRouter(prefix="/ai", tags=["Rocket AI"])
knowledge_router = APIRouter(prefix="/knowledge", tags=["Knowledge Base"])
payment_router = APIRouter(prefix="/payments", tags=["Payments"])
search_router = APIRouter(prefix="/search", tags=["Search"])

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ============ HELPER FUNCTIONS ============
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))


def create_jwt_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS),
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_jwt_token(token: str) -> Optional[Dict]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


async def get_current_user(request: Request) -> Optional[Dict]:
    """Get current user from cookie or Authorization header"""
    # Check cookie first
    session_token = request.cookies.get("session_token")
    if session_token:
        session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if session:
            expires_at = session.get("expires_at")
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at > datetime.now(timezone.utc):
                user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
                if user:
                    return user
    
    # Check Authorization header
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        payload = decode_jwt_token(token)
        if payload:
            user = await db.users.find_one({"user_id": payload["user_id"]}, {"_id": 0})
            if user:
                return user
    
    return None


async def require_auth(request: Request) -> Dict:
    """Require authentication"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


async def require_admin(request: Request) -> Dict:
    """Require admin or super admin role"""
    user = await require_auth(request)
    if user["role"] not in [UserRole.ADMIN.value, UserRole.SUB_ADMIN.value, UserRole.SUPER_ADMIN.value]:
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


async def require_super_admin(request: Request) -> Dict:
    """Require super admin role"""
    user = await require_auth(request)
    if user["role"] != UserRole.SUPER_ADMIN.value:
        raise HTTPException(status_code=403, detail="Super Admin access required")
    return user


def get_random_motivational_phrase() -> str:
    """Get a random motivational phrase"""
    return random.choice(DEFAULT_MOTIVATIONAL_PHRASES)


# ============ AUTHENTICATION ROUTES ============
@auth_router.post("/register")
async def register(user_data: UserCreate):
    """Register a new user"""
    # Check if email exists
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=user_data.email,
        name=user_data.name,
        password_hash=hash_password(user_data.password) if user_data.password else None,
        phone=user_data.phone,
        role=user_data.role
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    user_dict['updated_at'] = user_dict['updated_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create JWT token
    token = create_jwt_token(user.user_id, user.email, user.role.value)
    
    return {
        "message": "Registration successful",
        "token": token,
        "user": {
            "user_id": user.user_id,
            "email": user.email,
            "name": user.name,
            "role": user.role.value,
            "subscription_tier": user.subscription_tier.value
        }
    }


@auth_router.post("/login")
async def login(credentials: UserLogin, response: Response):
    """Login with email and password"""
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Please use Google login for this account")
    
    if not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Update last login
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"last_login": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Create JWT token
    token = create_jwt_token(user["user_id"], user["email"], user["role"])
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=JWT_EXPIRATION_HOURS * 3600,
        path="/"
    )
    
    return {
        "message": "Login successful",
        "token": token,
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
            "subscription_tier": user.get("subscription_tier", "free"),
            "picture": user.get("picture")
        }
    }


@auth_router.post("/quick-login")
async def quick_login(response: Response):
    """Quick test login - creates or uses test user"""
    test_email = "test@rocketresume.com"
    
    user = await db.users.find_one({"email": test_email}, {"_id": 0})
    
    if not user:
        # Create test user
        user = User(
            email=test_email,
            name="Test User",
            password_hash=hash_password("test123"),
            role=UserRole.MEMBER,
            subscription_tier=SubscriptionTier.PLATINUM  # Give full access for testing
        )
        user_dict = user.model_dump()
        user_dict['created_at'] = user_dict['created_at'].isoformat()
        user_dict['updated_at'] = user_dict['updated_at'].isoformat()
        await db.users.insert_one(user_dict)
        user = user_dict
    
    # Create JWT token
    token = create_jwt_token(user["user_id"], user["email"], user["role"])
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=JWT_EXPIRATION_HOURS * 3600,
        path="/"
    )
    
    return {
        "message": "Quick login successful",
        "token": token,
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
            "subscription_tier": user.get("subscription_tier", "free"),
            "picture": user.get("picture")
        }
    }


@auth_router.post("/google/session")
async def google_session(request: Request, response: Response):
    """Process Google OAuth session from Emergent Auth"""
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="Session ID required")
    
    import httpx
    # REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session")
        
        google_data = resp.json()
    
    # Check if user exists
    user = await db.users.find_one({"email": google_data["email"]}, {"_id": 0})
    
    if user:
        # Update existing user
        await db.users.update_one(
            {"email": google_data["email"]},
            {"$set": {
                "name": google_data.get("name", user["name"]),
                "picture": google_data.get("picture"),
                "last_login": datetime.now(timezone.utc).isoformat()
            }}
        )
        user = await db.users.find_one({"email": google_data["email"]}, {"_id": 0})
    else:
        # Create new user
        new_user = User(
            email=google_data["email"],
            name=google_data.get("name", "User"),
            picture=google_data.get("picture"),
            role=UserRole.MEMBER
        )
        user_dict = new_user.model_dump()
        user_dict['created_at'] = user_dict['created_at'].isoformat()
        user_dict['updated_at'] = user_dict['updated_at'].isoformat()
        await db.users.insert_one(user_dict)
        user = user_dict
    
    # Store session
    session_token = google_data.get("session_token", str(uuid.uuid4()))
    session = UserSession(
        user_id=user["user_id"],
        session_token=session_token,
        expires_at=datetime.now(timezone.utc) + timedelta(days=7)
    )
    session_dict = session.model_dump()
    session_dict['expires_at'] = session_dict['expires_at'].isoformat()
    session_dict['created_at'] = session_dict['created_at'].isoformat()
    await db.user_sessions.insert_one(session_dict)
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7 * 24 * 3600,
        path="/"
    )
    
    return {
        "message": "Google login successful",
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
            "subscription_tier": user.get("subscription_tier", "free"),
            "picture": user.get("picture")
        }
    }


@auth_router.get("/me")
async def get_me(request: Request):
    """Get current authenticated user"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    return {
        "user_id": user["user_id"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "subscription_tier": user.get("subscription_tier", "free"),
        "picture": user.get("picture"),
        "phone": user.get("phone"),
        "two_factor_enabled": user.get("two_factor_enabled", False)
    }


@auth_router.post("/logout")
async def logout(request: Request, response: Response):
    """Logout user"""
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}


# ============ RESUME ROUTES ============
@resume_router.get("/sectors")
async def get_sectors():
    """Get all available resume sectors"""
    return {"sectors": RESUME_SECTORS}


@resume_router.get("/templates")
async def get_templates():
    """Get all resume templates"""
    templates = await db.resume_templates.find({"is_active": True}, {"_id": 0}).to_list(100)
    if not templates:
        # Return default templates
        default_templates = [
            {"template_id": "classic", "name": "Classic", "description": "Traditional professional layout", "category": "general", "is_premium": False},
            {"template_id": "modern", "name": "Modern", "description": "Clean and contemporary design", "category": "general", "is_premium": False},
            {"template_id": "creative", "name": "Creative", "description": "Bold and artistic layout", "category": "creative", "is_premium": False},
            {"template_id": "executive", "name": "Executive", "description": "Sophisticated senior-level design", "category": "executive", "is_premium": True},
            {"template_id": "minimal", "name": "Minimal", "description": "Simple and elegant", "category": "general", "is_premium": False},
            {"template_id": "tech", "name": "Tech", "description": "Perfect for IT professionals", "category": "technical", "is_premium": False},
            {"template_id": "academic", "name": "Academic", "description": "Ideal for research and academia", "category": "technical", "is_premium": False},
            {"template_id": "compact", "name": "Compact", "description": "Fits more content in less space", "category": "general", "is_premium": False},
            {"template_id": "bold", "name": "Bold", "description": "Stand out from the crowd", "category": "creative", "is_premium": True},
            {"template_id": "professional", "name": "Professional", "description": "Timeless corporate style", "category": "executive", "is_premium": False}
        ]
        return {"templates": default_templates, "color_schemes": TEMPLATE_COLOR_SCHEMES}
    return {"templates": templates, "color_schemes": TEMPLATE_COLOR_SCHEMES}


@resume_router.get("/")
async def get_resumes(request: Request):
    """Get all resumes for current user"""
    user = await require_auth(request)
    resumes = await db.resumes.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(100)
    return {"resumes": resumes, "phrase": get_random_motivational_phrase()}


@resume_router.post("/")
async def create_resume(resume_data: ResumeCreate, request: Request):
    """Create a new resume"""
    user = await require_auth(request)
    
    resume = Resume(
        user_id=user["user_id"],
        title=resume_data.title,
        sector=resume_data.sector,
        full_name=user["name"],
        email=user["email"]
    )
    
    resume_dict = resume.model_dump()
    resume_dict['created_at'] = resume_dict['created_at'].isoformat()
    resume_dict['updated_at'] = resume_dict['updated_at'].isoformat()
    
    await db.resumes.insert_one(resume_dict)
    
    return {
        "message": "Resume created successfully",
        "resume": resume_dict,
        "phrase": get_random_motivational_phrase()
    }


@resume_router.get("/{resume_id}")
async def get_resume(resume_id: str, request: Request):
    """Get a specific resume"""
    user = await require_auth(request)
    resume = await db.resumes.find_one(
        {"resume_id": resume_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return {"resume": resume}


@resume_router.put("/{resume_id}")
async def update_resume(resume_id: str, resume_data: ResumeUpdate, request: Request):
    """Update a resume"""
    user = await require_auth(request)
    
    resume = await db.resumes.find_one(
        {"resume_id": resume_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    update_data = {k: v for k, v in resume_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    # Calculate progress
    fields_filled = 0
    total_fields = 8
    if resume.get("full_name"): fields_filled += 1
    if resume.get("email"): fields_filled += 1
    if resume.get("summary"): fields_filled += 1
    if resume.get("education") and len(resume["education"]) > 0: fields_filled += 1
    if resume.get("experience") and len(resume["experience"]) > 0: fields_filled += 1
    if resume.get("skills") and len(resume["skills"]) > 0: fields_filled += 1
    if resume.get("phone"): fields_filled += 1
    if resume.get("linkedin") or resume.get("website"): fields_filled += 1
    
    update_data["progress_percent"] = int((fields_filled / total_fields) * 100)
    
    if update_data["progress_percent"] == 100:
        update_data["status"] = "completed"
    elif update_data["progress_percent"] > 0:
        update_data["status"] = "in_progress"
    
    await db.resumes.update_one(
        {"resume_id": resume_id},
        {"$set": update_data}
    )
    
    updated_resume = await db.resumes.find_one({"resume_id": resume_id}, {"_id": 0})
    
    return {
        "message": "Resume updated successfully",
        "resume": updated_resume,
        "phrase": get_random_motivational_phrase()
    }


@resume_router.delete("/{resume_id}")
async def delete_resume(resume_id: str, request: Request, permanent: bool = False):
    """Delete a resume (move to recycle bin or permanent delete)"""
    user = await require_auth(request)
    
    resume = await db.resumes.find_one(
        {"resume_id": resume_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    if permanent:
        await db.resumes.delete_one({"resume_id": resume_id})
        return {"message": "Resume permanently deleted"}
    else:
        await db.resumes.update_one(
            {"resume_id": resume_id},
            {"$set": {"status": "deleted", "deleted_at": datetime.now(timezone.utc).isoformat()}}
        )
        # Also add to recycle bin
        resume["deleted_at"] = datetime.now(timezone.utc).isoformat()
        await db.recycle_bin.insert_one(resume)
        return {"message": "Resume moved to recycle bin"}


@resume_router.post("/{resume_id}/restore")
async def restore_resume(resume_id: str, request: Request):
    """Restore a resume from recycle bin"""
    user = await require_auth(request)
    
    await db.resumes.update_one(
        {"resume_id": resume_id, "user_id": user["user_id"]},
        {"$set": {"status": "draft"}, "$unset": {"deleted_at": ""}}
    )
    await db.recycle_bin.delete_one({"resume_id": resume_id})
    
    return {"message": "Resume restored successfully"}


@resume_router.get("/{resume_id}/pdf")
async def export_resume_pdf(resume_id: str, request: Request):
    """Export resume as PDF"""
    user = await require_auth(request)
    
    resume = await db.resumes.find_one(
        {"resume_id": resume_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    # Generate PDF using ReportLab
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    styles = getSampleStyleSheet()
    story = []
    
    # Add content
    story.append(Paragraph(f"<b>{resume.get('full_name', 'Your Name')}</b>", styles['Title']))
    story.append(Spacer(1, 12))
    
    contact = []
    if resume.get('email'): contact.append(resume['email'])
    if resume.get('phone'): contact.append(resume['phone'])
    if contact:
        story.append(Paragraph(" | ".join(contact), styles['Normal']))
    
    if resume.get('summary'):
        story.append(Spacer(1, 12))
        story.append(Paragraph("<b>Professional Summary</b>", styles['Heading2']))
        story.append(Paragraph(resume['summary'], styles['Normal']))
    
    if resume.get('experience'):
        story.append(Spacer(1, 12))
        story.append(Paragraph("<b>Experience</b>", styles['Heading2']))
        for exp in resume['experience']:
            story.append(Paragraph(f"<b>{exp.get('title', '')}</b> at {exp.get('company', '')}", styles['Normal']))
            if exp.get('description'):
                story.append(Paragraph(exp['description'], styles['Normal']))
    
    if resume.get('education'):
        story.append(Spacer(1, 12))
        story.append(Paragraph("<b>Education</b>", styles['Heading2']))
        for edu in resume['education']:
            story.append(Paragraph(f"<b>{edu.get('degree', '')}</b> - {edu.get('institution', '')}", styles['Normal']))
    
    if resume.get('skills'):
        story.append(Spacer(1, 12))
        story.append(Paragraph("<b>Skills</b>", styles['Heading2']))
        skills_text = ", ".join([s.get('name', '') for s in resume['skills']])
        story.append(Paragraph(skills_text, styles['Normal']))
    
    doc.build(story)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={resume.get('title', 'resume')}.pdf"}
    )


@resume_router.post("/upload")
async def upload_resume(request: Request, file: UploadFile = File(...)):
    """Upload and parse an existing resume"""
    user = await require_auth(request)
    
    # For now, we'll create a basic resume entry
    # In production, you'd use OCR/parsing services
    resume = Resume(
        user_id=user["user_id"],
        title=f"Uploaded: {file.filename}",
        full_name=user["name"],
        email=user["email"],
        status="in_progress"
    )
    
    resume_dict = resume.model_dump()
    resume_dict['created_at'] = resume_dict['created_at'].isoformat()
    resume_dict['updated_at'] = resume_dict['updated_at'].isoformat()
    
    await db.resumes.insert_one(resume_dict)
    
    return {
        "message": "Resume uploaded successfully. Please review and update the extracted information.",
        "resume": resume_dict,
        "phrase": "Great start! Let's enhance your uploaded resume."
    }


# ============ ROCKET AI ROUTES ============
@ai_router.post("/chat")
async def chat_with_rocket_ai(request: Request):
    """Chat with Rocket AI assistant"""
    user = await require_auth(request)
    body = await request.json()
    message = body.get("message", "")
    resume_id = body.get("resume_id")
    chat_session_id = body.get("chat_session_id")
    
    if not message:
        raise HTTPException(status_code=400, detail="Message required")
    
    # Get or create chat session
    if not chat_session_id:
        chat_session = ChatSession(user_id=user["user_id"])
        session_dict = chat_session.model_dump()
        session_dict['created_at'] = session_dict['created_at'].isoformat()
        session_dict['updated_at'] = session_dict['updated_at'].isoformat()
        await db.chat_sessions.insert_one(session_dict)
        chat_session_id = chat_session.chat_session_id
    
    # Store user message
    user_msg = ChatMessage(
        session_id=chat_session_id,
        user_id=user["user_id"],
        role="user",
        content=message
    )
    msg_dict = user_msg.model_dump()
    msg_dict['timestamp'] = msg_dict['timestamp'].isoformat()
    await db.chat_messages.insert_one(msg_dict)
    
    # Get context if resume_id provided
    context = ""
    if resume_id:
        resume = await db.resumes.find_one({"resume_id": resume_id}, {"_id": 0})
        if resume:
            context = f"Current resume context: {json.dumps(resume, default=str)}"
    
    # Build system message for Rocket AI
    system_message = """You are Rocket AI, an expert resume and career assistant for Rocket Resume.
You help users with:
- Resume writing and optimization
- Job market insights and trends
- Interview preparation
- Career advice
- ATS (Applicant Tracking System) optimization

IMPORTANT RULES:
1. Only respond to questions about resumes, job searching, careers, and related topics
2. Keep responses concise and actionable with bullet points
3. Provide specific, helpful advice
4. When asked about unrelated topics, politely redirect to career-related assistance
5. Reference Fortune 500 hiring practices when relevant
6. Suggest improvements based on industry best practices

If asked about something outside your scope, say:
"I'm Rocket AI, focused on helping you rocket your career! I can help with resumes, job searches, and career advice. How can I assist you with your professional journey?"
"""
    
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        chat = LlmChat(
            api_key=api_key,
            session_id=chat_session_id,
            system_message=system_message
        ).with_model("openai", "gpt-5.2")
        
        full_message = f"{context}\n\nUser question: {message}" if context else message
        user_message = UserMessage(text=full_message)
        
        ai_response = await chat.send_message(user_message)
        
    except Exception as e:
        logger.error(f"AI error: {e}")
        ai_response = "I apologize, but I'm experiencing technical difficulties. Please try again in a moment. In the meantime, I'd be happy to help with your resume once I'm back online!"
    
    # Store AI response
    ai_msg = ChatMessage(
        session_id=chat_session_id,
        user_id=user["user_id"],
        role="assistant",
        content=ai_response
    )
    ai_msg_dict = ai_msg.model_dump()
    ai_msg_dict['timestamp'] = ai_msg_dict['timestamp'].isoformat()
    await db.chat_messages.insert_one(ai_msg_dict)
    
    return {
        "response": ai_response,
        "chat_session_id": chat_session_id
    }


@ai_router.post("/suggestions")
async def get_ai_suggestions(request: Request):
    """Get AI suggestions for resume improvement"""
    user = await require_auth(request)
    body = await request.json()
    resume_id = body.get("resume_id")
    section = body.get("section", "general")  # summary, experience, skills, etc.
    
    if not resume_id:
        raise HTTPException(status_code=400, detail="Resume ID required")
    
    resume = await db.resumes.find_one(
        {"resume_id": resume_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        
        prompts = {
            "summary": f"Improve this professional summary for a {resume.get('sector', 'professional')} role: {resume.get('summary', 'No summary provided')}",
            "experience": f"Suggest improvements for these work experiences to be more ATS-friendly: {json.dumps(resume.get('experience', []))}",
            "skills": f"Suggest additional skills for a {resume.get('sector', 'professional')} professional based on current skills: {json.dumps(resume.get('skills', []))}",
            "general": f"Provide 3-5 specific suggestions to improve this resume for a {resume.get('sector', 'professional')} role. Resume: {json.dumps(resume, default=str)}"
        }
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"suggestions_{resume_id}",
            system_message="You are an expert ATS resume optimizer. Provide specific, actionable suggestions in bullet points."
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=prompts.get(section, prompts["general"]))
        suggestions = await chat.send_message(user_message)
        
        # Update resume with suggestions
        await db.resumes.update_one(
            {"resume_id": resume_id},
            {"$set": {"ai_suggestions": suggestions.split("\n")}}
        )
        
        return {"suggestions": suggestions}
        
    except Exception as e:
        logger.error(f"AI suggestions error: {e}")
        return {"suggestions": "Unable to generate suggestions at this time. Please try again."}


# ============ KNOWLEDGE BASE ROUTES ============
@knowledge_router.get("/")
async def get_knowledge_articles(
    category: Optional[str] = None,
    sector: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 20
):
    """Get knowledge base articles"""
    query = {"is_published": True}
    
    if category:
        query["category"] = category
    if sector:
        query["sector"] = sector
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"content": {"$regex": search, "$options": "i"}},
            {"tags": {"$in": [search]}}
        ]
    
    skip = (page - 1) * limit
    articles = await db.knowledge_articles.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    total = await db.knowledge_articles.count_documents(query)
    
    return {
        "articles": articles,
        "total": total,
        "page": page,
        "pages": (total + limit - 1) // limit
    }


@knowledge_router.get("/categories")
async def get_knowledge_categories():
    """Get all knowledge base categories"""
    categories = [
        {"id": "resume_tips", "name": "Resume Tips", "description": "Expert advice on resume writing"},
        {"id": "interview_prep", "name": "Interview Preparation", "description": "Ace your interviews"},
        {"id": "industry_specific", "name": "Industry Specific", "description": "Sector-focused guidance"},
        {"id": "ats_optimization", "name": "ATS Optimization", "description": "Beat the bots"},
        {"id": "cover_letters", "name": "Cover Letters", "description": "Compelling cover letters"},
        {"id": "career_advice", "name": "Career Advice", "description": "General career guidance"},
        {"id": "fortune_500", "name": "Fortune 500 Insights", "description": "What top companies look for"}
    ]
    return {"categories": categories}


@knowledge_router.get("/{article_id}")
async def get_knowledge_article(article_id: str):
    """Get a specific knowledge article"""
    article = await db.knowledge_articles.find_one({"article_id": article_id}, {"_id": 0})
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    
    # Increment view count
    await db.knowledge_articles.update_one(
        {"article_id": article_id},
        {"$inc": {"view_count": 1}}
    )
    
    return {"article": article}


# ============ ADMIN ROUTES ============
@admin_router.get("/dashboard")
async def get_admin_dashboard(request: Request):
    """Get admin dashboard data"""
    user = await require_admin(request)
    
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    
    stats = {
        "total_users": await db.users.count_documents({}),
        "total_resumes": await db.resumes.count_documents({}),
        "resumes_created_today": await db.resumes.count_documents({
            "created_at": {"$gte": today.isoformat()}
        }),
        "active_subscriptions": await db.users.count_documents({
            "subscription_tier": {"$ne": "free"}
        }),
        "visitors_today": await db.visitor_activities.count_documents({
            "timestamp": {"$gte": today.isoformat()}
        }),
        "new_users_today": await db.users.count_documents({
            "created_at": {"$gte": today.isoformat()}
        })
    }
    
    # Resume status breakdown
    stats["resumes_draft"] = await db.resumes.count_documents({"status": "draft"})
    stats["resumes_in_progress"] = await db.resumes.count_documents({"status": "in_progress"})
    stats["resumes_completed"] = await db.resumes.count_documents({"status": "completed"})
    
    # Recent activities
    recent_activities = await db.visitor_activities.find(
        {}, {"_id": 0}
    ).sort("timestamp", -1).limit(10).to_list(10)
    
    return {"stats": stats, "recent_activities": recent_activities}


@admin_router.get("/users")
async def get_all_users(
    request: Request,
    role: Optional[str] = None,
    search: Optional[str] = None,
    payment_status: Optional[str] = None,
    page: int = 1,
    limit: int = 50
):
    """Get all users (OnBoard page data)"""
    user = await require_admin(request)
    
    query = {}
    if role and role != "Select":
        query["role"] = role
    if payment_status:
        query["payment_status"] = payment_status
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"user_id": {"$regex": search, "$options": "i"}}
        ]
    
    skip = (page - 1) * limit
    users = await db.users.find(query, {"_id": 0, "password_hash": 0}).skip(skip).limit(limit).to_list(limit)
    total = await db.users.count_documents(query)
    
    # Update payment status based on due dates
    for u in users:
        if u.get("due_date"):
            due_date = u["due_date"]
            if isinstance(due_date, str):
                due_date = datetime.fromisoformat(due_date.replace('Z', '+00:00'))
            
            days_left = (due_date - datetime.now(timezone.utc)).days
            if days_left < 0:
                u["payment_status"] = "red"
            elif days_left <= 7:
                u["payment_status"] = "orange"
            else:
                u["payment_status"] = "green"
    
    return {
        "users": users,
        "total": total,
        "page": page,
        "pages": (total + limit - 1) // limit
    }


@admin_router.post("/users")
async def create_user_admin(user_data: UserCreate, request: Request):
    """Create a new user (admin only)"""
    admin = await require_admin(request)
    
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    new_user = User(
        email=user_data.email,
        name=user_data.name,
        password_hash=hash_password(user_data.password) if user_data.password else None,
        phone=user_data.phone,
        role=user_data.role
    )
    
    user_dict = new_user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    user_dict['updated_at'] = user_dict['updated_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    return {"message": "User created successfully", "user_id": new_user.user_id}


@admin_router.put("/users/{user_id}")
async def update_user_admin(user_id: str, user_data: UserUpdate, request: Request):
    """Update a user (admin only)"""
    admin = await require_admin(request)
    
    existing = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    
    update_data = {k: v for k, v in user_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    # Handle due_date conversion
    if "due_date" in update_data and update_data["due_date"]:
        update_data["due_date"] = update_data["due_date"].isoformat()
    
    await db.users.update_one({"user_id": user_id}, {"$set": update_data})
    
    return {"message": "User updated successfully"}


@admin_router.delete("/users/{user_id}")
async def delete_user_admin(user_id: str, request: Request):
    """Delete a user (admin only)"""
    admin = await require_admin(request)
    
    # Prevent deleting super admins
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if user and user.get("role") == "super_admin":
        raise HTTPException(status_code=403, detail="Cannot delete super admin")
    
    await db.users.delete_one({"user_id": user_id})
    await db.resumes.delete_many({"user_id": user_id})
    
    return {"message": "User deleted successfully"}


@admin_router.get("/banners")
async def get_banners(request: Request):
    """Get all banners"""
    await require_admin(request)
    banners = await db.banners.find({}, {"_id": 0}).to_list(100)
    return {"banners": banners}


@admin_router.post("/banners")
async def create_banner(request: Request):
    """Create a new banner"""
    await require_admin(request)
    body = await request.json()
    
    banner = Banner(
        text=body.get("text", ""),
        type=body.get("type", "scrolling"),
        position=body.get("position", "top"),
        link=body.get("link"),
        is_active=body.get("is_active", True)
    )
    
    banner_dict = banner.model_dump()
    banner_dict['created_at'] = banner_dict['created_at'].isoformat()
    
    await db.banners.insert_one(banner_dict)
    
    return {"message": "Banner created", "banner_id": banner.banner_id}


@admin_router.put("/banners/{banner_id}")
async def update_banner(banner_id: str, request: Request):
    """Update a banner"""
    await require_admin(request)
    body = await request.json()
    
    update_data = {k: v for k, v in body.items() if v is not None}
    await db.banners.update_one({"banner_id": banner_id}, {"$set": update_data})
    
    return {"message": "Banner updated"}


@admin_router.delete("/banners/{banner_id}")
async def delete_banner(banner_id: str, request: Request):
    """Delete a banner"""
    await require_admin(request)
    await db.banners.delete_one({"banner_id": banner_id})
    return {"message": "Banner deleted"}


# ============ SUPER ADMIN ROUTES ============
@superadmin_router.get("/dashboard")
async def get_superadmin_dashboard(request: Request):
    """Get super admin dashboard with extended stats"""
    user = await require_super_admin(request)
    
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    this_month = today.replace(day=1)
    
    # Basic stats
    stats = {
        "total_users": await db.users.count_documents({}),
        "total_resumes": await db.resumes.count_documents({}),
        "total_admins": await db.users.count_documents({"role": {"$in": ["admin", "sub_admin"]}}),
        "total_members": await db.users.count_documents({"role": "member"}),
        "total_guests": await db.users.count_documents({"role": "guest"}),
        
        # Resume stats
        "resumes_created": await db.resumes.count_documents({"status": "draft"}),
        "resumes_started": await db.resumes.count_documents({"status": "in_progress", "progress_percent": {"$lt": 50}}),
        "resumes_half_done": await db.resumes.count_documents({"status": "in_progress", "progress_percent": {"$gte": 50}}),
        "resumes_completed": await db.resumes.count_documents({"status": "completed"}),
        
        # Subscription stats
        "free_users": await db.users.count_documents({"subscription_tier": "free"}),
        "gold_users": await db.users.count_documents({"subscription_tier": "gold"}),
        "platinum_users": await db.users.count_documents({"subscription_tier": "platinum"}),
        
        # Payment stats
        "users_overdue": await db.users.count_documents({"payment_status": "red"}),
        "users_due_soon": await db.users.count_documents({"payment_status": "orange"}),
        
        # Activity stats
        "visitors_today": await db.visitor_activities.count_documents({"timestamp": {"$gte": today.isoformat()}}),
        "new_users_today": await db.users.count_documents({"created_at": {"$gte": today.isoformat()}}),
        "new_users_this_month": await db.users.count_documents({"created_at": {"$gte": this_month.isoformat()}}),
        
        # AI stats
        "ai_chats_today": await db.chat_messages.count_documents({"timestamp": {"$gte": today.isoformat()}}),
        "total_ai_chats": await db.chat_messages.count_documents({}),
        
        # Payment transactions
        "successful_payments": await db.payment_transactions.count_documents({"status": "completed"}),
        "pending_payments": await db.payment_transactions.count_documents({"status": "pending"})
    }
    
    # Calculate revenue
    payments = await db.payment_transactions.find(
        {"status": "completed", "created_at": {"$gte": this_month.isoformat()}},
        {"_id": 0, "amount": 1}
    ).to_list(1000)
    stats["revenue_this_month"] = sum(p.get("amount", 0) for p in payments)
    
    return {"stats": stats}


@superadmin_router.get("/more-data")
async def get_superadmin_more_data(request: Request):
    """Get additional analytics data for super admin"""
    user = await require_super_admin(request)
    
    # Get resume data by sector
    pipeline = [
        {"$group": {"_id": "$sector", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 10}
    ]
    sector_data = await db.resumes.aggregate(pipeline).to_list(10)
    
    # Get user registration trend (last 7 days)
    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=7)
    daily_registrations = []
    for i in range(7):
        day_start = (seven_days_ago + timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        count = await db.users.count_documents({
            "created_at": {"$gte": day_start.isoformat(), "$lt": day_end.isoformat()}
        })
        daily_registrations.append({"date": day_start.strftime("%Y-%m-%d"), "count": count})
    
    # Get template usage
    template_pipeline = [
        {"$group": {"_id": "$template_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    template_usage = await db.resumes.aggregate(template_pipeline).to_list(10)
    
    # Get AI chat topics (mock data structure)
    ai_usage = {
        "resume_help": await db.chat_messages.count_documents({"content": {"$regex": "resume", "$options": "i"}}),
        "interview_help": await db.chat_messages.count_documents({"content": {"$regex": "interview", "$options": "i"}}),
        "career_advice": await db.chat_messages.count_documents({"content": {"$regex": "career", "$options": "i"}})
    }
    
    return {
        "sector_breakdown": sector_data,
        "daily_registrations": daily_registrations,
        "template_usage": template_usage,
        "ai_usage": ai_usage
    }


@superadmin_router.get("/intelligence")
async def get_site_intelligence(request: Request):
    """Get site intelligence documentation"""
    user = await require_super_admin(request)
    docs = await db.site_intelligence.find({}, {"_id": 0}).sort("ref_number", 1).to_list(100)
    return {"documents": docs}


@superadmin_router.post("/intelligence")
async def create_site_intelligence(request: Request):
    """Create site intelligence documentation"""
    user = await require_super_admin(request)
    body = await request.json()
    
    # Get next ref number
    last_doc = await db.site_intelligence.find_one({}, sort=[("ref_number", -1)])
    ref_number = (last_doc.get("ref_number", 0) if last_doc else 0) + 1
    
    doc = SiteIntelligence(
        ref_number=ref_number,
        title=body.get("title", f"Reference #{ref_number}"),
        content=body.get("content", ""),
        source_url=body.get("source_url"),
        category=body.get("category", "general")
    )
    
    doc_dict = doc.model_dump()
    doc_dict['created_at'] = doc_dict['created_at'].isoformat()
    doc_dict['updated_at'] = doc_dict['updated_at'].isoformat()
    
    await db.site_intelligence.insert_one(doc_dict)
    
    return {"message": "Documentation created", "doc_id": doc.doc_id}


@superadmin_router.put("/intelligence/{doc_id}")
async def update_site_intelligence(doc_id: str, request: Request):
    """Update site intelligence documentation"""
    user = await require_super_admin(request)
    body = await request.json()
    
    update_data = {k: v for k, v in body.items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.site_intelligence.update_one({"doc_id": doc_id}, {"$set": update_data})
    
    return {"message": "Documentation updated"}


@superadmin_router.delete("/intelligence/{doc_id}")
async def delete_site_intelligence(doc_id: str, request: Request):
    """Delete site intelligence documentation"""
    user = await require_super_admin(request)
    await db.site_intelligence.delete_one({"doc_id": doc_id})
    return {"message": "Documentation deleted"}


@superadmin_router.get("/filters")
async def get_filters(request: Request):
    """Get all filter categories"""
    user = await require_super_admin(request)
    filters = await db.filter_categories.find({}, {"_id": 0}).to_list(100)
    
    if not filters:
        # Create default filters
        default_filters = [
            {"name": "Resume Features", "subcategories": ["Basic Templates", "Premium Templates", "AI Suggestions", "PDF Export", "Multiple Resumes"]},
            {"name": "Knowledge Base", "subcategories": ["Resume Tips", "Interview Prep", "Industry Guides", "Video Tutorials", "Fortune 500 Insights"]},
            {"name": "AI Features", "subcategories": ["Rocket AI Chat", "Smart Suggestions", "ATS Scoring", "Content Generation", "Keyword Optimization"]},
            {"name": "Upload Methods", "subcategories": ["PDF Upload", "Image Upload", "Camera Capture", "LinkedIn Import", "Manual Entry"]},
            {"name": "Export Options", "subcategories": ["PDF Export", "Word Export", "Plain Text", "LinkedIn Format", "Print Ready"]},
            {"name": "Customization", "subcategories": ["Color Schemes", "Font Selection", "Layout Options", "Section Ordering", "Custom Fields"]},
            {"name": "Analytics", "subcategories": ["View Dashboard", "Download Reports", "Track Applications", "Performance Metrics", "Compare Versions"]},
            {"name": "Support", "subcategories": ["Email Support", "Chat Support", "Priority Support", "Dedicated Manager", "Training Sessions"]},
            {"name": "Storage", "subcategories": ["5 Resumes", "20 Resumes", "Unlimited Resumes", "Cloud Backup", "Version History"]},
            {"name": "Integrations", "subcategories": ["LinkedIn", "Indeed", "Glassdoor", "Job Boards", "ATS Systems"]}
        ]
        
        for f in default_filters:
            filter_cat = FilterCategory(name=f["name"], subcategories=f["subcategories"])
            filter_dict = filter_cat.model_dump()
            await db.filter_categories.insert_one(filter_dict)
        
        filters = await db.filter_categories.find({}, {"_id": 0}).to_list(100)
    
    return {"filters": filters}


@superadmin_router.post("/filters")
async def create_filter(request: Request):
    """Create a new filter category"""
    user = await require_super_admin(request)
    body = await request.json()
    
    filter_cat = FilterCategory(
        name=body.get("name", ""),
        description=body.get("description"),
        subcategories=body.get("subcategories", [])
    )
    
    filter_dict = filter_cat.model_dump()
    await db.filter_categories.insert_one(filter_dict)
    
    return {"message": "Filter created", "filter_id": filter_cat.filter_id}


@superadmin_router.put("/filters/{filter_id}")
async def update_filter(filter_id: str, request: Request):
    """Update a filter category"""
    user = await require_super_admin(request)
    body = await request.json()
    
    update_data = {k: v for k, v in body.items() if v is not None}
    await db.filter_categories.update_one({"filter_id": filter_id}, {"$set": update_data})
    
    return {"message": "Filter updated"}


@superadmin_router.delete("/filters/{filter_id}")
async def delete_filter(filter_id: str, request: Request):
    """Delete a filter category"""
    user = await require_super_admin(request)
    await db.filter_categories.delete_one({"filter_id": filter_id})
    return {"message": "Filter deleted"}


# ============ PAYMENT ROUTES ============
@payment_router.get("/pricing")
async def get_pricing():
    """Get pricing tiers"""
    pricing = [
        {
            "tier": "free",
            "name": "Free",
            "price": 0.00,
            "features": [
                "1 Resume",
                "3 Basic Templates",
                "PDF Export",
                "Basic AI Suggestions",
                "Email Support"
            ]
        },
        {
            "tier": "gold",
            "name": "Gold",
            "price": 9.99,
            "features": [
                "10 Resumes",
                "All Templates",
                "PDF & Word Export",
                "Advanced AI Features",
                "ATS Optimization",
                "Knowledge Base Access",
                "Priority Support"
            ]
        },
        {
            "tier": "platinum",
            "name": "Platinum",
            "price": 19.99,
            "features": [
                "Unlimited Resumes",
                "All Premium Templates",
                "All Export Options",
                "Full Rocket AI Access",
                "ATS Score Analysis",
                "Complete Knowledge Base",
                "Video Tutorials",
                "24/7 Priority Support",
                "LinkedIn Optimization"
            ]
        }
    ]
    return {"pricing": pricing}


@payment_router.post("/checkout")
async def create_checkout(request: Request):
    """Create Stripe checkout session"""
    user = await require_auth(request)
    body = await request.json()
    
    tier = body.get("tier")
    origin_url = body.get("origin_url")
    
    if not tier or tier not in ["gold", "platinum"]:
        raise HTTPException(status_code=400, detail="Invalid subscription tier")
    
    if not origin_url:
        raise HTTPException(status_code=400, detail="Origin URL required")
    
    # Fixed pricing - never accept from frontend
    PRICING = {"gold": 9.99, "platinum": 19.99}
    amount = PRICING[tier]
    
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
        
        api_key = os.environ.get('STRIPE_API_KEY')
        webhook_url = f"{request.base_url}api/webhook/stripe"
        
        stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
        
        success_url = f"{origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
        cancel_url = f"{origin_url}/pricing"
        
        checkout_request = CheckoutSessionRequest(
            amount=amount,
            currency="usd",
            success_url=success_url,
            cancel_url=cancel_url,
            metadata={
                "user_id": user["user_id"],
                "tier": tier,
                "user_email": user["email"]
            }
        )
        
        session = await stripe_checkout.create_checkout_session(checkout_request)
        
        # Create payment transaction record
        transaction = PaymentTransaction(
            user_id=user["user_id"],
            session_id=session.session_id,
            amount=amount,
            subscription_tier=SubscriptionTier(tier),
            status="pending",
            payment_status="initiated",
            metadata={"tier": tier, "email": user["email"]}
        )
        
        tx_dict = transaction.model_dump()
        tx_dict['created_at'] = tx_dict['created_at'].isoformat()
        tx_dict['updated_at'] = tx_dict['updated_at'].isoformat()
        
        await db.payment_transactions.insert_one(tx_dict)
        
        return {"url": session.url, "session_id": session.session_id}
        
    except Exception as e:
        logger.error(f"Checkout error: {e}")
        raise HTTPException(status_code=500, detail="Failed to create checkout session")


@payment_router.get("/status/{session_id}")
async def get_payment_status(session_id: str, request: Request):
    """Get payment status"""
    user = await require_auth(request)
    
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
        
        api_key = os.environ.get('STRIPE_API_KEY')
        stripe_checkout = StripeCheckout(api_key=api_key, webhook_url="")
        
        status = await stripe_checkout.get_checkout_status(session_id)
        
        # Update transaction in database
        if status.payment_status == "paid":
            # Check if already processed
            existing = await db.payment_transactions.find_one(
                {"session_id": session_id, "status": "completed"},
                {"_id": 0}
            )
            
            if not existing:
                # Update transaction
                await db.payment_transactions.update_one(
                    {"session_id": session_id},
                    {"$set": {
                        "status": "completed",
                        "payment_status": "paid",
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
                
                # Update user subscription
                tx = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
                if tx:
                    due_date = datetime.now(timezone.utc) + timedelta(days=30)
                    await db.users.update_one(
                        {"user_id": tx["user_id"]},
                        {"$set": {
                            "subscription_tier": tx["subscription_tier"],
                            "payment_status": "green",
                            "due_date": due_date.isoformat()
                        }}
                    )
        
        return {
            "status": status.status,
            "payment_status": status.payment_status,
            "amount": status.amount_total / 100,  # Convert from cents
            "currency": status.currency
        }
        
    except Exception as e:
        logger.error(f"Payment status error: {e}")
        raise HTTPException(status_code=500, detail="Failed to check payment status")


@payment_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """Handle Stripe webhook"""
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
        
        body = await request.body()
        signature = request.headers.get("Stripe-Signature")
        
        api_key = os.environ.get('STRIPE_API_KEY')
        stripe_checkout = StripeCheckout(api_key=api_key, webhook_url="")
        
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            # Update transaction and user
            session_id = webhook_response.session_id
            
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {
                    "status": "completed",
                    "payment_status": "paid",
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            
            tx = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
            if tx:
                due_date = datetime.now(timezone.utc) + timedelta(days=30)
                await db.users.update_one(
                    {"user_id": tx["user_id"]},
                    {"$set": {
                        "subscription_tier": tx["subscription_tier"],
                        "payment_status": "green",
                        "due_date": due_date.isoformat()
                    }}
                )
        
        return {"status": "ok"}
        
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"status": "error"}


# ============ SEARCH ROUTES ============
@search_router.get("/")
async def global_search(q: str, request: Request):
    """Global site search"""
    if not q or len(q) < 2:
        return {"results": []}
    
    results = []
    
    # Search knowledge base
    articles = await db.knowledge_articles.find(
        {"$or": [
            {"title": {"$regex": q, "$options": "i"}},
            {"content": {"$regex": q, "$options": "i"}},
            {"tags": {"$in": [q]}}
        ]},
        {"_id": 0, "article_id": 1, "title": 1, "category": 1}
    ).limit(5).to_list(5)
    
    for a in articles:
        results.append({"type": "article", "id": a["article_id"], "title": a["title"], "category": a.get("category")})
    
    # Search sectors
    matching_sectors = [s for s in RESUME_SECTORS if q.lower() in s.lower()][:5]
    for s in matching_sectors:
        results.append({"type": "sector", "title": s})
    
    # If user is authenticated, search their resumes
    user = await get_current_user(request)
    if user:
        resumes = await db.resumes.find(
            {"user_id": user["user_id"], "title": {"$regex": q, "$options": "i"}},
            {"_id": 0, "resume_id": 1, "title": 1}
        ).limit(5).to_list(5)
        
        for r in resumes:
            results.append({"type": "resume", "id": r["resume_id"], "title": r["title"]})
    
    return {"results": results, "query": q}


# ============ PUBLIC ROUTES ============
@api_router.get("/")
async def root():
    """API root"""
    return {"message": "Rocket Resume API v0.1.0", "status": "operational"}


@api_router.get("/public/banners")
async def get_public_banners():
    """Get active public banners"""
    banners = await db.banners.find({"is_active": True}, {"_id": 0}).to_list(20)
    return {"banners": banners}


@api_router.get("/public/stats")
async def get_public_stats():
    """Get public statistics for landing page"""
    stats = {
        "resumes_created": await db.resumes.count_documents({}),
        "users_count": await db.users.count_documents({}),
        "ai_interactions": await db.chat_messages.count_documents({})
    }
    return {"stats": stats}


@api_router.post("/public/track")
async def track_visitor(request: Request):
    """Track visitor activity"""
    body = await request.json()
    
    activity = VisitorActivity(
        action=body.get("action", "page_view"),
        page=body.get("page", "/"),
        details=body.get("details", {}),
        user_agent=request.headers.get("user-agent"),
        visitor_id=body.get("visitor_id")
    )
    
    act_dict = activity.model_dump()
    act_dict['timestamp'] = act_dict['timestamp'].isoformat()
    
    await db.visitor_activities.insert_one(act_dict)
    
    return {"tracked": True}


# Include all routers
api_router.include_router(auth_router)
api_router.include_router(resume_router)
api_router.include_router(admin_router)
api_router.include_router(superadmin_router)
api_router.include_router(ai_router)
api_router.include_router(knowledge_router)
api_router.include_router(payment_router)
api_router.include_router(search_router)

app.include_router(api_router)

# Add Stripe webhook at root level (no /api prefix needed sometimes)
@app.post("/api/webhook/stripe")
async def stripe_webhook_root(request: Request):
    return await stripe_webhook(request)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    """Initialize database with default data"""
    logger.info("Starting Rocket Resume API...")
    
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.resumes.create_index("resume_id", unique=True)
    await db.resumes.create_index("user_id")
    await db.user_sessions.create_index("session_token")
    await db.chat_messages.create_index("session_id")
    
    # Create default super admin if not exists
    admin_exists = await db.users.find_one({"role": "super_admin"}, {"_id": 0})
    if not admin_exists:
        admin = User(
            email="admin@rocketresume.com",
            name="Super Admin",
            password_hash=hash_password("admin123"),
            role=UserRole.SUPER_ADMIN,
            subscription_tier=SubscriptionTier.PLATINUM
        )
        admin_dict = admin.model_dump()
        admin_dict['created_at'] = admin_dict['created_at'].isoformat()
        admin_dict['updated_at'] = admin_dict['updated_at'].isoformat()
        await db.users.insert_one(admin_dict)
        logger.info("Default super admin created: admin@rocketresume.com / admin123")
    
    # Seed knowledge base if empty
    kb_count = await db.knowledge_articles.count_documents({})
    if kb_count == 0:
        default_articles = [
            {
                "title": "ATS-Friendly Resume Format: The Complete Guide",
                "content": """Most employers screen resumes through an Applicant Tracking System (ATS) first.

Key Points:
• Use simple formatting - avoid graphics, tables, and images
• Clear section headings: Work Experience, Education, Skills, Summary
• Use standard fonts like Arial, Calibri, Times New Roman
• One-column layout is safest
• Save as .DOCX for best ATS compatibility

Pro Tip: Include relevant keywords from the job description naturally in your resume.""",
                "category": "ats_optimization",
                "tags": ["ATS", "format", "keywords"]
            },
            {
                "title": "Writing Achievement-Based Bullet Points",
                "content": """Focus on achievements, not just duties. Quantify your impact.

Instead of: "Responsible for sales"
Write: "Increased regional sales by 25% through strategic client outreach"

The STAR Method:
• Situation: Context of your achievement
• Task: What you needed to accomplish
• Action: What you did
• Result: Quantifiable outcome

Always include metrics when possible: percentages, dollar amounts, time saved.""",
                "category": "resume_tips",
                "tags": ["achievements", "bullet points", "metrics"]
            },
            {
                "title": "Fortune 500 Hiring: What Top Companies Look For",
                "content": """Insights from recruiters at Fortune 500 companies:

1. Cultural Fit: Show alignment with company values
2. Growth Mindset: Demonstrate continuous learning
3. Leadership Potential: Even in entry-level roles
4. Technical Proficiency: Industry-specific skills
5. Communication: Clear, concise writing on your resume

Top companies receive thousands of applications. Your resume has 6-10 seconds to make an impression. Lead with your strongest achievements.""",
                "category": "fortune_500",
                "tags": ["Fortune 500", "hiring", "corporate"]
            }
        ]
        
        for article_data in default_articles:
            article = KnowledgeArticle(
                title=article_data["title"],
                content=article_data["content"],
                category=article_data["category"],
                tags=article_data["tags"]
            )
            article_dict = article.model_dump()
            article_dict['created_at'] = article_dict['created_at'].isoformat()
            article_dict['updated_at'] = article_dict['updated_at'].isoformat()
            await db.knowledge_articles.insert_one(article_dict)
        
        logger.info("Default knowledge base articles created")
    
    # Seed site intelligence with the provided references
    intel_count = await db.site_intelligence.count_documents({})
    if intel_count == 0:
        intelligence_docs = [
            {
                "ref_number": 1,
                "title": "ATS Resume Format Guide",
                "content": """Summary — How to Make a Successful Resume

1. Use an ATS-Friendly Format
• Most employers first screen resumes through an Applicant Tracking System (ATS)
• Format your resume so it's easy for ATS software to read: avoid graphics, tables, and images
• Use clear section headings like Work Experience, Education, Skills, Summary

2. Put Contact Info & Professional Summary First
• Start with your name, phone, email, and LinkedIn/profile links at the top
• Include a brief professional summary (2–4 lines)

3. Tailor to the Job
• Customize your resume for each application
• Pull keywords from the job description
• Add those exact terms in your resume where truthful

4. Use a Clean, Simple Layout
• Use classic, readable fonts (Arial, Calibri, Times New Roman)
• One-column layout is safest for ATS

5. Focus on Achievements (Not Just Duties)
• Write bullet points showing what you accomplished
• Include metrics (e.g., "Increased sales by 25%")

6. Keep It Concise
• Aim for 1 page if early career; up to 2 pages for extensive experience

7. Save in the Right File Type
• .DOCX is usually best for ATS; some bots can read PDFs""",
                "category": "ats_optimization",
                "source_url": "https://youtube.com/resume-guide"
            },
            {
                "ref_number": 2,
                "title": "Ex-Google Recruiter Reveals Resume Truth",
                "content": """Main Thesis: The popular belief that you must "beat the ATS" with special formatting and keyword stuffing is largely false.

Five Biggest ATS Myths Debunked:
1. ATS Automatically Rejects You for Missing Keywords - FALSE
2. There Is Such a Thing as an "ATS-Compliant Resume" - FALSE
3. Using White Font to Trick ATS Works - FALSE
4. ATS Uses Advanced AI to Filter Candidates - FALSE
5. Silence Means ATS Filtered You Out - FALSE

What Really Matters:
• Write for Humans — Not Algorithms
• Clarity Over Density - use bullet points with results
• Frontload Important Information
• Show Impact with Numbers

Key Insight: ATS platforms are basically databases that store resumes and manage hiring workflows. They are NOT automatic gatekeepers.""",
                "category": "industry_insights",
                "source_url": "https://youtube.com/google-recruiter"
            },
            {
                "ref_number": 3,
                "title": "Resume Tips & Trends 2025/2026",
                "content": """10 Resume Tips + Trends for 2025/2026:

1. Make Your Resume ATS-Friendly
2. Tailor Your Resume to Each Job
3. Lead With Impact, Not Duties
4. Use a Clean, Professional Template
5. Highlight Both Hard and Soft Skills
6. Showcase Continuous Learning - certifications, courses
7. Incorporate Relevant Tech and AI Skills
8. Include Links to Your Professional Presence
9. Position Yourself With a Strong Summary
10. Keep Your Resume Updated and Strategic

Key Theme: The resume must satisfy three audiences — ATS software, HR reviewers, and hiring managers.""",
                "category": "trends",
                "source_url": "https://youtube.com/2025-trends"
            },
            {
                "ref_number": 4,
                "title": "How to Write a Professional Resume Using AI | 2025",
                "content": """Using AI to Transform Your Resume Writing:

1. Start with a Clear Structure
2. Use AI to Generate Strong Resume Summaries
3. Turn Job Descriptions into Tailored Content
4. Rewrite and Strengthen Bullet Points with Impact
5. Improve Skills and Achievements Language
6. Use AI to Format or Style the Resume

Cautions:
• AI can produce generic, overly polished text
• Generate drafts with AI → revise them to reflect your real experience
• Always do final proofreading and personalization

Bottom Line: AI in 2025 can accelerate building a professional resume but is most effective when combined with your own experience and voice.""",
                "category": "ai_tools",
                "source_url": "https://youtube.com/ai-resume-2025"
            }
        ]
        
        for intel_data in intelligence_docs:
            intel = SiteIntelligence(
                ref_number=intel_data["ref_number"],
                title=intel_data["title"],
                content=intel_data["content"],
                category=intel_data["category"],
                source_url=intel_data.get("source_url")
            )
            intel_dict = intel.model_dump()
            intel_dict['created_at'] = intel_dict['created_at'].isoformat()
            intel_dict['updated_at'] = intel_dict['updated_at'].isoformat()
            await db.site_intelligence.insert_one(intel_dict)
        
        logger.info("Site intelligence documentation seeded")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
