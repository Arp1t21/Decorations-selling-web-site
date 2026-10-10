from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime
from sqlalchemy.sql import func
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    avatar_url = Column(String(500), nullable=True)
    phone = Column(String(50), nullable=True)
    city = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<User {self.username} (Admin: {self.is_admin})>"


import json

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False, index=True)
    price = Column(Integer, nullable=False)
    category = Column(String(100), nullable=False, index=True)
    collection = Column(String(100), nullable=False, index=True)
    description = Column(Text, nullable=True)
    image = Column(String(500), nullable=False)
    images_json = Column(Text, nullable=True) # JSON-список до 10 фотографий товара
    in_stock = Column(Boolean, default=True)
    expected_date = Column(String(50), nullable=True) # Дата, когда товар появится в наличии
    material = Column(String(200), nullable=True) # Материал изделия
    weight = Column(String(100), nullable=True) # Вес изделия
    length = Column(String(100), nullable=True) # Длина изделия
    size = Column(String(100), nullable=True) # Размер изделия
    extra_details = Column(Text, nullable=True) # Другое / Дополнительные детали
    old_price = Column(Integer, nullable=True) # Старая цена до скидки
    discount_percent = Column(Integer, nullable=True) # Процент скидки
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)

    @property
    def images(self):
        if self.images_json:
            try:
                data = json.loads(self.images_json)
                if isinstance(data, list) and len(data) > 0:
                    return data
            except Exception:
                pass
        return [self.image] if self.image else []

    @images.setter
    def images(self, value):
        if isinstance(value, list):
            # Ограничение: максимум 10 фотографий
            clean_list = [str(url).strip() for url in value if url][:10]
            self.images_json = json.dumps(clean_list, ensure_ascii=False)
            if clean_list:
                self.image = clean_list[0]
        elif isinstance(value, str) and value.strip():
            self.images_json = json.dumps([value.strip()], ensure_ascii=False)
            self.image = value.strip()

    def __repr__(self):
        return f"<Product {self.name} ({self.price} ₸)>"


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(50), unique=True, index=True, nullable=False)
    customer_name = Column(String(150), nullable=False)
    customer_phone = Column(String(50), nullable=False)
    customer_email = Column(String(100), nullable=True)
    delivery_address = Column(Text, nullable=True)
    items_json = Column(Text, nullable=False) # JSON-строка со списком купленных товаров
    total_amount = Column(Integer, nullable=False)
    status = Column(String(50), default="pending", index=True) # pending (ожидает оплаты), paid (оплачен), shipped (отправлен), cancelled (отменен)
    payment_method = Column(String(50), default="card") # card, kaspi_qr
    payment_id = Column(String(100), nullable=True) # ID транзакции в банке / шлюзе
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)

    def __repr__(self):
        return f"<Order {self.order_number} ({self.total_amount} ₸) - {self.status}>"
