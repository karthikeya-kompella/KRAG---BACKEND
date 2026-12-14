from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from models import UserRole


# ---------- Auth ----------

class TenantCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: UserRole = UserRole.employee


class RegisterRequest(BaseModel):
    tenant_data: TenantCreate
    user_data: UserCreate


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    role: UserRole
    is_active: bool
    created_at: datetime | None = None


# ---------- Chat ----------

class ChatQuery(BaseModel):
    query: str = Field(min_length=1, max_length=2000)


class Source(BaseModel):
    document_id: int | None = None
    filename: str | None = None
    chunk_index: int | None = None
    snippet: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source] = []
    cached: bool = False
