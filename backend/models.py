"""
Rocket Resume - Database Models
"""
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from enum import Enum
import uuid


def generate_id(prefix: str = "") -> str:
    return f"{prefix}{uuid.uuid4().hex[:12]}"


class UserRole(str, Enum):
    SUPER_ADMIN = "super_admin"
    ADMIN = "admin"
    SUB_ADMIN = "sub_admin"
    MEMBER = "member"
    GUEST = "guest"


class PaymentStatus(str, Enum):
    RED = "red"       # Out of payment period
    ORANGE = "orange"  # 7 days or less left
    GREEN = "green"    # More than 7 days left


class SubscriptionTier(str, Enum):
    FREE = "free"
    GOLD = "gold"
    PLATINUM = "platinum"


# ============ USER MODELS ============
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    user_id: str = Field(default_factory=lambda: generate_id("user_"))
    email: EmailStr
    name: str
    password_hash: Optional[str] = None  # None for Google OAuth users
    phone: Optional[str] = None
    picture: Optional[str] = None
    role: UserRole = UserRole.MEMBER
    subscription_tier: SubscriptionTier = SubscriptionTier.FREE
    payment_status: PaymentStatus = PaymentStatus.GREEN
    due_date: Optional[datetime] = None
    past_due: float = 0.0
    remarks: Optional[str] = None
    two_factor_enabled: bool = False
    two_factor_secret: Optional[str] = None
    permissions: List[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_login: Optional[datetime] = None
    is_active: bool = True


class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: Optional[str] = None
    phone: Optional[str] = None
    role: UserRole = UserRole.MEMBER


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    role: Optional[UserRole] = None
    subscription_tier: Optional[SubscriptionTier] = None
    due_date: Optional[datetime] = None
    past_due: Optional[float] = None
    remarks: Optional[str] = None
    permissions: Optional[List[str]] = None
    is_active: Optional[bool] = None


# ============ SESSION MODELS ============
class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    session_id: str = Field(default_factory=lambda: generate_id("sess_"))
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ RESUME MODELS ============
class Education(BaseModel):
    institution: str
    degree: str
    field_of_study: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    gpa: Optional[str] = None
    description: Optional[str] = None


class Experience(BaseModel):
    company: str
    title: str
    location: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    current: bool = False
    description: Optional[str] = None
    achievements: List[str] = Field(default_factory=list)


class Skill(BaseModel):
    name: str
    level: Optional[str] = None  # Beginner, Intermediate, Advanced, Expert
    category: Optional[str] = None


class Resume(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    resume_id: str = Field(default_factory=lambda: generate_id("res_"))
    user_id: str
    title: str = "Untitled Resume"
    sector: Optional[str] = None  # AI, Tech, Science, Arts, etc.
    template_id: str = "classic"
    color_scheme: str = "blue"
    
    # Personal Info
    full_name: str = ""
    email: str = ""
    phone: Optional[str] = None
    address: Optional[str] = None
    linkedin: Optional[str] = None
    website: Optional[str] = None
    
    # Professional Summary
    summary: Optional[str] = None
    
    # Sections
    education: List[Education] = Field(default_factory=list)
    experience: List[Experience] = Field(default_factory=list)
    skills: List[Skill] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    projects: List[Dict[str, Any]] = Field(default_factory=list)
    languages: List[Dict[str, str]] = Field(default_factory=list)
    
    # Custom Fields
    custom_fields: Dict[str, Any] = Field(default_factory=dict)
    
    # Metadata
    status: str = "draft"  # draft, in_progress, completed
    progress_percent: int = 0
    ats_score: Optional[int] = None
    ai_suggestions: List[str] = Field(default_factory=list)
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ResumeCreate(BaseModel):
    title: str = "Untitled Resume"
    sector: Optional[str] = None


class ResumeUpdate(BaseModel):
    title: Optional[str] = None
    sector: Optional[str] = None
    template_id: Optional[str] = None
    color_scheme: Optional[str] = None
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    linkedin: Optional[str] = None
    website: Optional[str] = None
    summary: Optional[str] = None
    education: Optional[List[Education]] = None
    experience: Optional[List[Experience]] = None
    skills: Optional[List[Skill]] = None
    certifications: Optional[List[str]] = None
    projects: Optional[List[Dict[str, Any]]] = None
    languages: Optional[List[Dict[str, str]]] = None
    custom_fields: Optional[Dict[str, Any]] = None
    status: Optional[str] = None


# ============ TEMPLATE MODELS ============
class ResumeTemplate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    template_id: str = Field(default_factory=lambda: generate_id("tmpl_"))
    name: str
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    category: str = "general"  # general, creative, technical, executive
    color_schemes: List[str] = Field(default_factory=lambda: ["blue", "green", "red", "purple", "gray"])
    is_active: bool = True
    is_premium: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ KNOWLEDGE BASE MODELS ============
class KnowledgeArticle(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    article_id: str = Field(default_factory=lambda: generate_id("art_"))
    title: str
    content: str
    category: str  # resume_tips, interview_prep, industry_specific, etc.
    sector: Optional[str] = None
    video_url: Optional[str] = None
    references: List[str] = Field(default_factory=list)
    tags: List[str] = Field(default_factory=list)
    is_published: bool = True
    view_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ SITE INTELLIGENCE MODELS ============
class SiteIntelligence(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    doc_id: str = Field(default_factory=lambda: generate_id("intel_"))
    ref_number: int
    title: str
    content: str
    source_url: Optional[str] = None
    category: str = "general"
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ BANNER/TAGLINE MODELS ============
class Banner(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    banner_id: str = Field(default_factory=lambda: generate_id("ban_"))
    text: str
    type: str = "scrolling"  # scrolling, static, popup
    position: str = "top"  # top, bottom, sidebar
    link: Optional[str] = None
    is_active: bool = True
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class MotivationalPhrase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    phrase_id: str = Field(default_factory=lambda: generate_id("phrase_"))
    text: str
    category: str = "general"  # general, experience_added, education_added, skill_added
    is_active: bool = True


# ============ FILTER/PERMISSION MODELS ============
class FilterCategory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    filter_id: str = Field(default_factory=lambda: generate_id("flt_"))
    name: str
    description: Optional[str] = None
    subcategories: List[str] = Field(default_factory=list)
    is_active: bool = True


class UserPermission(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    permission_id: str = Field(default_factory=lambda: generate_id("perm_"))
    user_id: str
    filter_category: str
    allowed_subcategories: List[str] = Field(default_factory=list)


# ============ PAYMENT MODELS ============
class PaymentTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    transaction_id: str = Field(default_factory=lambda: generate_id("txn_"))
    user_id: str
    session_id: str
    amount: float
    currency: str = "usd"
    subscription_tier: SubscriptionTier
    status: str = "pending"  # pending, completed, failed, expired
    payment_status: str = "initiated"
    metadata: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ ANALYTICS MODELS ============
class VisitorActivity(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    activity_id: str = Field(default_factory=lambda: generate_id("act_"))
    visitor_id: Optional[str] = None
    user_id: Optional[str] = None
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    action: str  # page_view, resume_created, resume_downloaded, etc.
    page: str
    details: Dict[str, Any] = Field(default_factory=dict)
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class DashboardStats(BaseModel):
    total_users: int = 0
    total_resumes: int = 0
    resumes_created_today: int = 0
    resumes_started: int = 0
    resumes_half_done: int = 0
    resumes_completed: int = 0
    active_subscriptions: int = 0
    revenue_this_month: float = 0.0
    visitors_today: int = 0
    new_users_today: int = 0


# ============ CHAT MODELS ============
class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    message_id: str = Field(default_factory=lambda: generate_id("msg_"))
    session_id: str
    user_id: str
    role: str  # user, assistant
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ChatSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    chat_session_id: str = Field(default_factory=lambda: generate_id("chat_"))
    user_id: str
    title: str = "New Chat"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ SECTOR CATEGORIES ============
RESUME_SECTORS = [
    "Artificial Intelligence", "Machine Learning", "Data Science", "Software Engineering",
    "Web Development", "Mobile Development", "Cloud Computing", "Cybersecurity",
    "DevOps", "Blockchain", "IoT", "Robotics", "Biotechnology", "Pharmaceutical",
    "Healthcare", "Medical", "Nursing", "Finance", "Banking", "Investment",
    "Accounting", "Marketing", "Digital Marketing", "Sales", "Human Resources",
    "Legal", "Law", "Education", "Teaching", "Research", "Science", "Physics",
    "Chemistry", "Biology", "Environmental", "Architecture", "Civil Engineering",
    "Mechanical Engineering", "Electrical Engineering", "Chemical Engineering",
    "Aerospace", "Automotive", "Manufacturing", "Supply Chain", "Logistics",
    "Retail", "Hospitality", "Real Estate", "Media", "Journalism", "Arts",
    "Design", "Music", "Entertainment", "Sports", "Government", "Non-Profit"
]


# ============ COLOR SCHEMES ============
TEMPLATE_COLOR_SCHEMES = {
    "blue": {"primary": "#2563EB", "secondary": "#3B82F6", "accent": "#60A5FA"},
    "green": {"primary": "#059669", "secondary": "#10B981", "accent": "#34D399"},
    "red": {"primary": "#DC2626", "secondary": "#EF4444", "accent": "#F87171"},
    "purple": {"primary": "#7C3AED", "secondary": "#8B5CF6", "accent": "#A78BFA"},
    "gray": {"primary": "#374151", "secondary": "#4B5563", "accent": "#6B7280"}
}


# ============ MOTIVATIONAL PHRASES ============
DEFAULT_MOTIVATIONAL_PHRASES = [
    "Wow, great experience!", "Nice addition!", "Your resume is looking strong!",
    "Impressive credentials!", "Excellent skill to highlight!", "Perfect entry!",
    "That's a great achievement!", "Solid professional background!",
    "This will catch recruiters' attention!", "Outstanding qualification!",
    "Well-articulated!", "Great career progression!", "Impressive portfolio!",
    "Strong educational background!", "Valuable certification!",
    "Excellent leadership experience!", "Great project to showcase!",
    "This demonstrates initiative!", "Impressive accomplishment!",
    "Your profile is shaping up nicely!", "That's a standout achievement!",
    "Recruiters love to see this!", "Great addition to your profile!",
    "This shows dedication!", "Excellent technical skills!",
    "Great soft skills balance!", "Impressive quantified achievement!",
    "This will boost your ATS score!", "Strong industry keywords!",
    "Perfect summary statement!", "Great contact information!",
    "Professional presentation!", "Excellent format choice!",
    "This template suits your profile!", "Great color scheme selection!",
    "Your resume stands out!", "Impressive career summary!",
    "Strong value proposition!", "Great personal branding!",
    "This shows growth mindset!", "Excellent problem-solving skills!",
    "Great teamwork examples!", "Impressive leadership qualities!",
    "Strong communication skills!", "Great analytical abilities!",
    "Excellent project management!", "Impressive results-oriented approach!",
    "Great attention to detail!", "Strong work ethic demonstrated!",
    "Impressive adaptability!", "Great continuous learning!"
]
