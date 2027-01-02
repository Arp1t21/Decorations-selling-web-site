from datetime import datetime
import re
from typing import Optional, List, Literal
from pydantic import BaseModel, Field, ConfigDict, field_validator


EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _normalize_optional_email(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if len(cleaned) > 100 or not EMAIL_RE.match(cleaned):
        raise ValueError("Некорректный формат электронной почты")
    return cleaned.lower()


def _validate_safe_url(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if len(cleaned) > 500:
        raise ValueError("URL изображения не должен превышать 500 символов")
    lowered = cleaned.lower()
    if lowered.startswith(("javascript:", "vbscript:", "data:")):
        raise ValueError("Недопустимый URL изображения")
    if not (cleaned.startswith("/uploads/") or lowered.startswith(("https://", "http://"))):
        raise ValueError("URL изображения должен начинаться с /uploads/ или http(s)://")
    return cleaned


def _validate_product_photo(value: Optional[str]) -> Optional[str]:
    """Фото товара: снимок из сборки сайта (/products/имя.jpg, /certificates/имя.jpg) или обычный безопасный адрес."""
    if isinstance(value, str) and re.fullmatch(r"/(products|certificates)/[A-Za-z0-9_-]+\.jpg", value.strip()):
        return value.strip()
    return _validate_safe_url(value)


def _validate_product_photos(values: Optional[List[str]]) -> Optional[List[str]]:
    if values is None:
        return None
    cleaned_list: List[str] = []
    for item in values:
        if item is None:
            continue
        validated = _validate_product_photo(str(item))
        if validated:
            cleaned_list.append(validated)
    return cleaned_list[:10]


# --- Схемы пользователя и авторизации ---

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: Optional[str] = None
    password: str = Field(..., min_length=6, max_length=72)

    @field_validator("username")
    @classmethod
    def clean_username(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 3:
            raise ValueError("Логин должен содержать не менее 3 символов")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_optional_email(v)


class UserLogin(BaseModel):
    username: str = Field(..., min_length=1, max_length=50)
    password: str = Field(..., min_length=1, max_length=72)

    @field_validator("username")
    @classmethod
    def clean_login_username(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Введите имя пользователя")
        return cleaned


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: Optional[str] = None
    avatar_url: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    is_admin: bool
    created_at: Optional[datetime] = None


class UserProfileUpdate(BaseModel):
    username: Optional[str] = Field(default=None, min_length=3, max_length=50)
    email: Optional[str] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    phone: Optional[str] = Field(default=None, max_length=50)
    city: Optional[str] = Field(default=None, max_length=100)
    address: Optional[str] = Field(default=None, max_length=500)
    current_password: Optional[str] = Field(default=None, max_length=72)
    new_password: Optional[str] = Field(default=None, min_length=6, max_length=72)

    @field_validator("username")
    @classmethod
    def clean_username(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if len(cleaned) < 3:
            raise ValueError("Имя пользователя должно содержать минимум 3 символа")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_optional_email(v)

    @field_validator("avatar_url")
    @classmethod
    def validate_avatar(cls, v: Optional[str]) -> Optional[str]:
        return _validate_safe_url(v)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class TokenData(BaseModel):
    username: Optional[str] = None


# --- Схемы товаров ---

class ProductOption(BaseModel):
    label: str = Field(..., min_length=1, max_length=80)
    price: int = Field(..., gt=0)
    # Фото этого варианта: при выборе галерея показывает его первым
    image: Optional[str] = Field(default=None, max_length=500)
    price_from: bool = False
    set_only: bool = False  # только в составе комплекта — отдельно не продаётся
    category: Optional[str] = Field(default=None, max_length=100)
    title: Optional[str] = Field(default=None, max_length=200)
    # фото для карточки изделия в разделе каталога (если отличается от основного)
    card: Optional[str] = Field(default=None, max_length=500)

    @field_validator("card")
    @classmethod
    def validate_option_card(cls, v: Optional[str]) -> Optional[str]:
        return _validate_product_photo(v)

    @field_validator("image")
    @classmethod
    def validate_option_image(cls, v: Optional[str]) -> Optional[str]:
        return _validate_product_photo(v)


class ProductBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    price: int = Field(..., gt=0)
    category: str = Field(..., min_length=1, max_length=100)
    collection: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    image: Optional[str] = Field(default=None, max_length=500)
    images: Optional[List[str]] = Field(default_factory=list)
    in_stock: bool = True
    expected_date: Optional[str] = Field(default=None, max_length=50)
    material: Optional[str] = Field(default=None, max_length=200)
    weight: Optional[str] = Field(default=None, max_length=100)
    length: Optional[str] = Field(default=None, max_length=100)
    size: Optional[str] = Field(default=None, max_length=100)
    extra_details: Optional[str] = None
    old_price: Optional[int] = Field(default=None, gt=0)
    discount_percent: Optional[int] = Field(default=None, ge=0, le=99)
    options: Optional[List[ProductOption]] = Field(default_factory=list, max_length=8)


class ProductCreate(ProductBase):
    @field_validator("image")
    @classmethod
    def validate_product_image(cls, v: Optional[str]) -> Optional[str]:
        return _validate_product_photo(v)

    @field_validator("images")
    @classmethod
    def validate_product_images(cls, v: Optional[List[str]]) -> List[str]:
        return _validate_product_photos(v) or []


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    price: Optional[int] = Field(default=None, gt=0)
    category: Optional[str] = Field(default=None, min_length=1, max_length=100)
    collection: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = None
    image: Optional[str] = Field(default=None, max_length=500)
    images: Optional[List[str]] = None
    in_stock: Optional[bool] = None
    expected_date: Optional[str] = Field(default=None, max_length=50)
    material: Optional[str] = Field(default=None, max_length=200)
    weight: Optional[str] = Field(default=None, max_length=100)
    length: Optional[str] = Field(default=None, max_length=100)
    size: Optional[str] = Field(default=None, max_length=100)
    extra_details: Optional[str] = None
    old_price: Optional[int] = Field(default=None, gt=0)
    discount_percent: Optional[int] = Field(default=None, ge=0, le=99)
    options: Optional[List[ProductOption]] = Field(default=None, max_length=8)

    @field_validator("image")
    @classmethod
    def validate_update_image(cls, v: Optional[str]) -> Optional[str]:
        return _validate_product_photo(v)

    @field_validator("images")
    @classmethod
    def validate_update_images(cls, v: Optional[List[str]]) -> Optional[List[str]]:
        return _validate_product_photos(v)


class ProductResponse(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str = ""  # адрес на сайте: /jewelry/<slug>
    image: str
    images: List[str] = Field(default_factory=list)
    options: List[ProductOption] = Field(default_factory=list)
    expected_date: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# --- Схема загрузки файлов ---

class FileUploadResponse(BaseModel):
    url: str
    filename: str


# --- Схемы заказов ---

class OrderItem(BaseModel):
    product_id: int
    name: Optional[str] = None
    price: Optional[int] = None
    quantity: int = Field(..., ge=1, le=100)
    # Выбранный вариант товара («Комплект», «Серьги»…); цена берётся из каталога
    option: Optional[str] = Field(default=None, max_length=80)


class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=150)
    customer_phone: str = Field(..., min_length=7, max_length=50)
    customer_email: Optional[str] = None
    delivery_address: Optional[str] = Field(default=None, max_length=500)
    items: List[OrderItem] = Field(..., min_length=1, max_length=50)
    payment_method: str = Field(default="card", max_length=50)
    # Подробности доставки — для письма и уведомления владельцу
    delivery_method: Optional[str] = Field(default=None, max_length=30)
    delivery_city: Optional[str] = Field(default=None, max_length=100)
    delivery_street: Optional[str] = Field(default=None, max_length=200)
    delivery_apartment: Optional[str] = Field(default=None, max_length=50)
    comment: Optional[str] = Field(default=None, max_length=500)

    @field_validator("customer_email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_optional_email(v)


class OrderUpdateStatus(BaseModel):
    status: Literal["pending", "paid", "shipped", "cancelled"]


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_number: str
    user_id: Optional[int] = None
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


class OrderPublicStatusResponse(BaseModel):
    """Обезличенный публичный статус заказа без персональных данных покупателя."""
    model_config = ConfigDict(from_attributes=True)

    order_number: str
    total_amount: int
    status: str
    payment_method: str
    created_at: Optional[datetime] = None


class PaymentSessionResponse(BaseModel):
    order_number: str
    total_amount: int
    payment_url: str
    status: str
