from pydantic import BaseModel, EmailStr

from app.schemas.common import TimestampSchema, UUIDBase


class UserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str
    display_name: str | None = None


class UserLogin(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserRead(UUIDBase, TimestampSchema):
    email: str
    username: str
    display_name: str | None = None
    avatar_url: str | None = None
