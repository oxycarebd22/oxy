from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr


class TokenBase(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenResponse(TokenBase):
    model_config = ConfigDict(from_attributes=True)

    user_id: int
    username: str
    email: EmailStr
    role: str
    site_id: int


class LoginRequest(BaseModel):
    username: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    access_token: str | None = None
    refresh_token: str | None = None


class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: str | None = None
    role: str = "author"


class UserUpdate(BaseModel):
    email: EmailStr | None = None
    full_name: str | None = None
    avatar_url: str | None = None
    bio: str | None = None
    is_active: bool | None = None
    is_verified: bool | None = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    site_id: int
    username: str
    email: EmailStr
    full_name: str | None = None
    avatar_url: str | None = None
    bio: str | None = None
    role: str
    is_active: bool
    is_verified: bool
    last_login_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: EmailStr
    full_name: str | None = None
    role: str
    is_active: bool
    is_verified: bool
    last_login_at: datetime | None = None
    created_at: datetime
