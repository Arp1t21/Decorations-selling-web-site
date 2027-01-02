import json
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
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
    token_version = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<User {self.username} (Admin: {self.is_admin})>"


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False, index=True)
    price = Column(Integer, nullable=False)
    category = Column(String(100), nullable=False, index=True)
    collection = Column(String(100), nullable=False, index=True)
    description = Column(Text, nullable=True)
    image = Column(String(500), nullable=False)
    images_json = Column(Text, nullable=True)  # JSON-список до 10 фотографий товара
    in_stock = Column(Boolean, default=True)
    expected_date = Column(String(50), nullable=True)  # Дата, когда товар появится в наличии
    material = Column(String(200), nullable=True)
    weight = Column(String(100), nullable=True)
    length = Column(String(100), nullable=True)
    size = Column(String(100), nullable=True)
    extra_details = Column(Text, nullable=True)
    # Варианты покупки со своей ценой, например «Комплект», «Чокер», «Серьги»: JSON [{label, price}]
    options_json = Column(Text, nullable=True)
    old_price = Column(Integer, nullable=True)
    discount_percent = Column(Integer, nullable=True)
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
            clean_list = [str(url).strip() for url in value if url and str(url).strip()][:10]
            self.images_json = json.dumps(clean_list, ensure_ascii=False)
            if clean_list:
                self.image = clean_list[0]
        elif isinstance(value, str) and value.strip():
            cleaned = value.strip()
            self.images_json = json.dumps([cleaned], ensure_ascii=False)
            self.image = cleaned

    @property
    def options(self):
        if not self.options_json:
            return []
        try:
            data = json.loads(self.options_json)
        except Exception:
            return []
        if not isinstance(data, list):
            return []
        clean = []
        for opt in data:
            if isinstance(opt, dict) and str(opt.get("label", "")).strip() and isinstance(opt.get("price"), int) and opt["price"] > 0:
                item = {"label": str(opt["label"]).strip(), "price": opt["price"]}
                if isinstance(opt.get("image"), str) and opt["image"].strip():
                    item["image"] = opt["image"].strip()
                if opt.get("price_from"):
                    item["price_from"] = True
                if opt.get("set_only"):
                    item["set_only"] = True
                for extra in ("category", "title", "card"):
                    if isinstance(opt.get(extra), str) and opt[extra].strip():
                        item[extra] = opt[extra].strip()
                clean.append(item)
        return clean

    @options.setter
    def options(self, value):
        clean = []
        seen = set()
        for opt in value or []:
            if hasattr(opt, "model_dump"):
                opt = opt.model_dump()
            if not isinstance(opt, dict):
                continue
            label = str(opt.get("label", "")).strip()
            try:
                price = int(opt.get("price"))
            except (TypeError, ValueError):
                continue
            if not label or price <= 0 or label.lower() in seen:
                continue
            seen.add(label.lower())
            item = {"label": label, "price": price}
            image = opt.get("image")
            if isinstance(image, str) and image.strip():
                item["image"] = image.strip()[:500]
            if opt.get("price_from"):
                item["price_from"] = True  # цена «от»: точную сумму уточняют в WhatsApp
            if opt.get("set_only"):
                # изделие показывается в своём разделе, но продаётся только в составе комплекта
                item["set_only"] = True
            # Изделие из комплекта показывается ещё и в своём разделе каталога под своим названием
            for extra, limit in (("category", 100), ("title", 200), ("card", 500)):
                val = opt.get(extra)
                if isinstance(val, str) and val.strip():
                    item[extra] = val.strip()[:limit]
            clean.append(item)
        self.options_json = json.dumps(clean[:8], ensure_ascii=False) if clean else None

    @property
    def slug(self):
        from .slugs import slugify

        return slugify(self.name)

    def option_price(self, label):
        """Цена варианта по названию или None, если такого варианта нет."""
        for opt in self.options:
            if opt["label"] == label and not opt.get("set_only"):
                return opt["price"]
        return None

    def __repr__(self):
        return f"<Product {self.name} ({self.price} ₸)>"


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(50), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    customer_name = Column(String(150), nullable=False)
    customer_phone = Column(String(50), nullable=False)
    customer_email = Column(String(100), nullable=True)
    delivery_address = Column(Text, nullable=True)
    items_json = Column(Text, nullable=False)
    total_amount = Column(Integer, nullable=False)
    status = Column(String(50), default="pending", index=True)  # pending, paid, shipped, cancelled
    payment_method = Column(String(50), default="card")  # card, kaspi_qr
    payment_id = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)

    def __repr__(self):
        return f"<Order {self.order_number} ({self.total_amount} ₸) - {self.status}>"


class AppSetting(Base):
    """Настройки сайта, которые владелец задаёт в админке (например, уведомления о заказах)."""

    __tablename__ = "app_settings"

    key = Column(String(64), primary_key=True)
    value = Column(Text, nullable=False, default="")
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
