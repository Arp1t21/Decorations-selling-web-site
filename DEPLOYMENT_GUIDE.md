# Руководство по развёртыванию и эксплуатации ARU STONE на сервере

Данное руководство содержит полную инструкцию по развёртыванию интернет-магазина **ARU STONE** на боевом сервере (Ubuntu/Debian VPS).

---

## 1. Архитектура проекта

```
                              [ Клиент / Браузер ]
                                      │
                                      ▼
                        [ Nginx (Порты 80 / 443 SSL) ]
                        ┌─────────────┴─────────────┐
                        ▼                           ▼
            [ Статика React (dist/) ]      [ Прокси /api/ и /uploads/ ]
                                                    │
                                                    ▼
                                    [ Python FastAPI (Порт 8000) ]
                                    (Uvicorn под управлением systemd)
                                                    │
                                                    ▼
                                    [ База данных PostgreSQL 16 ]
                                           (Порт 5432)
```

---

## 2. Где хранятся фотографии и логи?

### Фотографии (Photos):
1. **Статика интерфейса (логотипы, иконки)**:
   - В папке `frontend/public/` фронтенда.
2. **Фотографии товаров и аватары (загружаемые через API)**:
   - На сервере сохраняются в: `/var/www/arustone/backend/uploads/products/` и `/var/www/arustone/backend/uploads/avatars/`
   - Nginx отдаёт их напрямую клиентам по URL: `https://aru-stone.kz/uploads/products/<uuid>.jpg`
   - В PostgreSQL в таблице `products` хранится путь к файлу `/uploads/products/<uuid>.jpg`.

### Логи (Logs):
1. **Логи приложения (FastAPI)**:
   - Автоматически пишутся в `backend/logs/app.log` с ротацией (до 5 МБ на файл, 5 архивов).
   - При использовании systemd логи также доступны через `journalctl -u arustone.service -f`.
2. **Логи веб-сервера Nginx**:
   - Лог обращений: `/var/log/nginx/arustone_access.log`
   - Лог ошибок: `/var/log/nginx/arustone_error.log`
3. **Логи базы данных PostgreSQL**:
   - `/var/log/postgresql/postgresql-16-main.log`

---

## 3. Пошаговая установка на сервер (Ubuntu 22.04 / 24.04)

### Шаг 1: Установка системных пакетов
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y python3 python3-pip python3-venv postgresql postgresql-contrib nginx certbot python3-certbot-nginx git curl
```

### Шаг 2: Настройка базы данных PostgreSQL
```bash
sudo -u postgres psql
```
В консоли PostgreSQL выполните команды:
```sql
CREATE DATABASE arustone;
CREATE USER arustone_user WITH PASSWORD 'Ваш_Надежный_Пароль_123';
GRANT ALL PRIVILEGES ON DATABASE arustone TO arustone_user;
ALTER DATABASE arustone OWNER TO arustone_user;
\q
```

### Шаг 3: Размещение кода проекта
```bash
sudo mkdir -p /var/www/arustone
sudo chown -R $USER:$USER /var/www/arustone
cd /var/www/arustone

# Клонируйте репозиторий проекта или скопируйте файлы:
# git clone <url_вашего_репозитория> .
```

### Шаг 4: Настройка бэкенда (Python + FastAPI)
```bash
cd /var/www/arustone/backend

# Создание виртуального окружения
python3 -m venv venv
source venv/bin/activate

# Установка зависимостей
pip install --upgrade pip
pip install -r requirements.txt

# Создание файла конфигурации .env
cp .env.example .env
nano .env
```
Задайте в файле `.env`:
```env
DATABASE_URL=postgresql+asyncpg://arustone_user:Ваш_Надежный_Пароль_123@localhost:5432/arustone
SECRET_KEY=сгенерируйте_длинный_случайный_ключ_здесь
ADMIN_USERNAME=admin
ADMIN_PASSWORD=придумайте_сложный_пароль_админа
```

Создайте папки для загрузок и логов с нужными правами:
```bash
mkdir -p uploads/products logs
sudo chown -R www-data:www-data uploads logs
sudo chmod -R 775 uploads logs
```

### Шаг 5: Настройка службы systemd для автозапуска
Скопируйте файл службы:
```bash
sudo cp /var/www/arustone/deploy/arustone.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable arustone.service
sudo systemctl start arustone.service

# Проверка статуса:
sudo systemctl status arustone.service
```

### Шаг 6: Сборка фронтенда React
```bash
# Установка Node.js 22+ (если ещё не установлен)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

cd /var/www/arustone/frontend
npm install
npm run build
```

### Шаг 7: Настройка Nginx и SSL
Скопируйте конфигурацию Nginx:
```bash
sudo cp /var/www/arustone/nginx.conf /etc/nginx/sites-available/arustone.conf
sudo ln -s /etc/nginx/sites-available/arustone.conf /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

Получение бесплатного SSL-сертификата (Let's Encrypt):
```bash
sudo certbot --nginx -d aru-stone.kz -d www.aru-stone.kz
```

---

## 4. Запуск через Docker Compose (рекомендуемый вариант для Debian 12/13 и Ubuntu 24.04)

> **Совет для VPS с 2 ГБ RAM:** перед первой сборкой создайте swap-файл на 2 ГБ, чтобы параллельная сборка React/Vite и Python не упёрлась в память:
> ```bash
> sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
> echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
> ```

1. Подготовьте `.env` и папки загрузок/логов с правами под пользователя контейнера (`UID 1000`):
```bash
cp .env.example .env
# Обязательно задайте POSTGRES_PASSWORD, SECRET_KEY и ADMIN_PASSWORD в .env
# Сгенерировать SECRET_KEY можно командой: openssl rand -hex 32

mkdir -p backend/uploads/products backend/uploads/avatars backend/logs
sudo chown -R 1000:1000 backend/uploads backend/logs
```

2. Соберите образы (по очереди для экономии RAM) и запустите сервисы:
```bash
docker compose build backend
docker compose build frontend
docker compose up -d
```

3. Для выпуска первичного SSL-сертификата Let's Encrypt (после привязки A-записей `aru-stone.kz` и `www.aru-stone.kz` к IP сервера `83.141.102.31`):
```bash
# Удаляем временную самоподписанную заглушку перед первым выпуском
rm -rf certbot/conf/live/aru-stone.kz certbot/conf/archive/aru-stone.kz certbot/conf/renewal/aru-stone.kz.conf && \
docker compose run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  --cert-name aru-stone.kz \
  -d aru-stone.kz -d www.aru-stone.kz \
  --email admin@aru-stone.kz --agree-tos --no-eff-email && \
docker compose exec frontend nginx -s reload
```

Проверка автоматического продления сертификата:
```bash
docker compose run --rm certbot renew --dry-run
```

---

## 5. Панель администратора

1. **Вход в админку**: `https://aru-stone.kz/admin/login` (или ссылка в личном кабинете администратора).
2. **Учётные данные администратора**:
   - Задаются при первом запуске переменными окружения `ADMIN_USERNAME` и `ADMIN_PASSWORD` в `.env`.
   - Никогда не оставляйте тестовые пароли по умолчанию на боевом сервере.
3. **Возможности администратора**:
   - Добавление новых товаров (название, цена в тенге, категория, коллекция, описание, до 10 фото);
   - Редактирование всех параметров существующих изделий и скидок;
   - Удаление товаров из каталога (неиспользуемые локальные фото удаляются автоматически);
   - Управление заказами и смена их статусов;
   - Фильтрация и поиск по каталогу и заказам.
