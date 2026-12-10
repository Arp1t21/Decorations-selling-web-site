#!/usr/bin/env bash
# Включает автообновление сайта: сервер каждые 2 минуты проверяет GitHub
# и сам выкладывает новые изменения.
#
#   Включить:  sudo bash <папка сайта>/deploy/install-auto-update.sh  (например /opt/arustone)
#   Выключить: sudo rm /etc/cron.d/arustone-auto-update
#   Журнал:    tail -n 30 /var/log/arustone-auto-update.log

set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Запустите через sudo: sudo bash $0"
  exit 1
fi

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT="$APP_DIR/deploy/auto-update.sh"
CRON_FILE="/etc/cron.d/arustone-auto-update"
LOG_FILE="/var/log/arustone-auto-update.log"

chmod +x "$SCRIPT"
touch "$LOG_FILE"

# Если раньше сайт обновляли через sudo, часть файлов могла стать собственностью root.
# Возвращаем их владельцу папки сайта, чтобы git и сборка работали без ошибок.
OWNER="$(stat -c '%U' "$APP_DIR")"
for path in "$APP_DIR/.git" "$APP_DIR/frontend/node_modules" "$APP_DIR/frontend/dist"; do
  [ -e "$path" ] && chown -R "$OWNER":"$(id -gn "$OWNER")" "$path"
done

if ! command -v cron >/dev/null 2>&1 && ! command -v crond >/dev/null 2>&1; then
  apt-get update -qq && apt-get install -y -qq cron
fi

cat > "$CRON_FILE" <<EOF
# Автообновление сайта Aru Stone с GitHub (каждые 2 минуты)
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
*/2 * * * * root APP_DIR=$APP_DIR $SCRIPT >> $LOG_FILE 2>&1
EOF
chmod 644 "$CRON_FILE"
systemctl enable --now cron >/dev/null 2>&1 || true

echo "Проверяю, что всё работает…"
APP_DIR="$APP_DIR" "$SCRIPT" >> "$LOG_FILE" 2>&1 && echo "✅ Автообновление включено."
echo "Теперь изменения с GitHub появляются на сайте сами, в течение 2 минут."
echo "Журнал: tail -n 30 $LOG_FILE"
