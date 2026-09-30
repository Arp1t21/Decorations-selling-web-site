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
   - В папке `aru-stone/public/` фронтенда.
2. **Фотографии товаров (загружаемые администратором)**:
   - На сервере сохраняются в: `/var/www/arustone/backend/uploads/products/`
   - Nginx отдаёт их напрямую клиентам по URL: `https://arustone.kz/uploads/products/<uuid>.jpg`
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
# Установка Node.js 20+ (если ещё не установлен)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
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
sudo certbot --nginx -d arustone.kz -d www.arustone.kz
```

---

## 4. Панель администратора

1. **Вход в админку**: `https://ваш_домен/admin/login` (или иконка щита в шапке сайта).
2. **Данные по умолчанию**:
   - Логин: `admin`
   - Пароль: `admin123` (рекомендуется сменить в `.env` при установке на боевой сервер).
3. **Возможности администратора**:
   - Добавление новых товаров (название, цена в тенге, категория, коллекция, описание, загрузка фото);
   - Редактирование всех параметров существующих изделий;
   - Удаление товаров из каталога и базы данных;
   - Фильтрация и поиск по каталогу.
