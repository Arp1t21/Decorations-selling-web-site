from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime

# --- Схемы пользователя и авторизации ---

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: Optional[str] = None
    password: str = Field(..., min_length=4, max_length=100)

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: Optional[str] = None
    avatar_url: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    is_admin: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class UserProfileUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    avatar_url: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = None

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
    image: Optional[str] = None
    images: Optional[List[str]] = Field(default_factory=list)
    in_stock: bool = True
    expected_date: Optional[str] = None
    material: Optional[str] = None
    weight: Optional[str] = None
    length: Optional[str] = None
    size: Optional[str] = None
    extra_details: Optional[str] = None
    old_price: Optional[int] = None
    discount_percent: Optional[int] = None

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[int] = None
    category: Optional[str] = None
    collection: Optional[str] = None
    description: Optional[str] = None
    image: Optional[str] = None
    images: Optional[List[str]] = None
    in_stock: Optional[bool] = None
    expected_date: Optional[str] = None
    material: Optional[str] = None
    weight: Optional[str] = None
    length: Optional[str] = None
    size: Optional[str] = None
    extra_details: Optional[str] = None
    old_price: Optional[int] = None
    discount_percent: Optional[int] = None

class ProductResponse(ProductBase):
    id: int
    image: str
    images: List[str] = Field(default_factory=list)
    expected_date: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# --- Схема загрузки файлов ---
class FileUploadResponse(BaseModel):
    url: str
    filename: str


# --- Схемы заказов и онлайн-оплаты для ИП ---

class OrderItem(BaseModel):
    product_id: int
    name: str
    price: int
    quantity: int

class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=150)
    customer_phone: str = Field(..., min_length=7, max_length=50)
    customer_email: Optional[str] = None
    delivery_address: Optional[str] = None
    items: List[OrderItem]
    payment_method: str = "card" # card, kaspi_qr

class OrderUpdateStatus(BaseModel):
    status: str # pending, paid, shipped, cancelled

class OrderResponse(BaseModel):
    id: int
    order_number: str
    customer_name: str
    customer_phone: str
    customer_email: Optional[str] = None
    delivery_address: Optional[str] = None
    items_json: str
    total_amount: int
    status: str
    payment_method: str
    payment_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class PaymentSessionResponse(BaseModel):
    order_number: str
    total_amount: int
    payment_url: str # Ссылка на защищенную страницу оплаты банка (3D-Secure)
    status: str
