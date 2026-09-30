from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

# --- Схемы пользователя и авторизации ---

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: Optional[str] = None
    is_admin: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class TokenData(BaseModel):
    username: Optional[str] = None


# --- Схемы товаров ---

class ProductBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    price: int = Field(..., gt=0)
    category: str = Field(..., min_length=1)
    collection: str = Field(..., min_length=1)
    description: Optional[str] = None
    image: str
    in_stock: bool = True

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[int] = None
    category: Optional[str] = None
    collection: Optional[str] = None
    description: Optional[str] = None
    image: Optional[str] = None
    in_stock: Optional[bool] = None

class ProductResponse(ProductBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# --- Схема загрузки файлов ---
class FileUploadResponse(BaseModel):
    url: str
    filename: str
