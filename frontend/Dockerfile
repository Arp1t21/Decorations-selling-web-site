# ==========================================
# Этап 1: Сборка фронтенда React (Vite)
# ==========================================
FROM node:22-alpine AS build

WORKDIR /app

# Копируем package.json и package-lock.json для кэширования слоёв npm
COPY package*.json ./
RUN npm ci

# Копируем весь исходный код и выполняем сборку в production режим
COPY . .
RUN npm run build

# ==========================================
# Этап 2: Раздача через легковесный Nginx (Alpine)
# ==========================================
FROM nginx:alpine

# Устанавливаем openssl на этапе сборки для fallback-генерации SSL-сертификата
RUN apk add --no-cache openssl

# Копируем собранный бандл из первого этапа в директорию веб-сервера
COPY --from=build /app/dist /usr/share/nginx/html

# Порты HTTP и HTTPS
EXPOSE 80 443

CMD ["nginx", "-g", "daemon off;"]
