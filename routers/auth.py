import re
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import Tenant, User, UserRole
from schemas import LoginRequest, RegisterRequest, Token
from services.auth_service import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Auth"])


def _slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return slug or "tenant"


def _unique_slug(db: Session, name: str) -> str:
    base = _slugify(name)
    slug = base
    while db.query(Tenant).filter(Tenant.slug == slug).first():
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


def _token_for(user: User) -> str:
    return create_access_token(
        {
            "sub": str(user.id),
            "email": user.email,
            "role": user.role.value,
            "tenant_id": user.tenant_id,
        }
    )


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    """Create a new tenant (company) and its first admin user."""
    email = body.user_data.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    tenant = Tenant(name=body.tenant_data.name, slug=_unique_slug(db, body.tenant_data.name))
    db.add(tenant)
    db.flush()  # assigns tenant.id without committing yet

    # Whoever registers a company is its admin, whatever role the request sends.
    user = User(
        tenant_id=tenant.id,
        email=email,
        hashed_password=hash_password(body.user_data.password),
        role=UserRole.admin,
    )
    db.add(user)
    db.commit()  # tenant and admin are saved together, or not at all
    db.refresh(user)
    return Token(access_token=_token_for(user))


@router.post("/login", response_model=Token)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.lower()).first()
    # Same message for "no such user" and "wrong password", so the endpoint
    # does not reveal which emails are registered.
    if user is None or not verify_password(body.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="This account has been deactivated")
    return Token(access_token=_token_for(user))
