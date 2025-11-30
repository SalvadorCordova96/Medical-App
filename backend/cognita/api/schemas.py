from pydantic import BaseModel, EmailStr, Field
from datetime import datetime

class UserRegister(BaseModel):
    """Esquema para registro de usuario"""
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str | None = None

class UserLogin(BaseModel):
    """Esquema para login"""
    username: str
    password: str

class UserInDB(BaseModel):
    """Usuario almacenado en base de datos"""
    user_id: str
    username: str
    email: str
    hashed_password: str
    full_name: str | None = None
    created_at: datetime
    is_active: bool = True