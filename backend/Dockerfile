FROM python:3.13-slim

WORKDIR /app

# Установка системных зависимостей для сборки
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Копируем исходный код в пакет /app/backend для корректной работы относительных импортов
COPY . /app/backend
WORKDIR /app

# Создание папок для медиа и логов
RUN mkdir -p /app/backend/uploads/products /app/backend/logs

EXPOSE 8000

CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
