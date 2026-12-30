#!/usr/bin/env bash
# Автообновление сайта Aru Stone с GitHub.
#
# Запускается по расписанию (cron, раз в 2 минуты, от root). Если в ветке main
# появились новые коммиты, скрипт:
#   1. скачивает их (git pull);
#   2. пересобирает фронтенд, если менялась папка frontend/;
#   3. ставит зависимости и перезапускает бэкенд, если менялась папка backend/.
# Поддерживает обе схемы из DEPLOYMENT_GUIDE.md: systemd-служба arustone и Docker.
# Если новых коммитов нет — ничего не делает.
#
# Установка: sudo bash <папка сайта>/deploy/install-auto-update.sh
# Журнал:    /var/log/arustone-auto-update.log

set -euo pipefail

# Папка сайта — та, где лежит этот скрипт (на уровень выше deploy/)
APP_DIR="${APP_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
BRANCH="${BRANCH:-main}"
SERVICE="${SERVICE:-arustone}"
LOCK_FILE="/tmp/arustone-auto-update.lock"

# Один запуск за раз: если прошлое обновление ещё идёт, выходим
exec 9>"$LOCK_FILE"
flock -n 9 || exit 0

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

cd "$APP_DIR"

# Владелец папки сайта: от его имени работают git и npm,
# чтобы файлы не стали принадлежать root и ручное обновление продолжало работать
OWNER="$(stat -c '%U' "$APP_DIR")"
as_owner() {
  if [ "$(id -un)" = "$OWNER" ]; then
    "$@"
  else
    sudo -H -u "$OWNER" "$@"
  fi
}
git_() { as_owner git -c safe.directory="$APP_DIR" -C "$APP_DIR" "$@"; }

# Раз в сутки — резервная копия базы. Сбой копии не мешает обновлению сайта.
if [ -f "$APP_DIR/deploy/backup-db.sh" ]; then
  bash "$APP_DIR/deploy/backup-db.sh" || log "ВНИМАНИЕ: резервная копия базы не создана"
fi

git_ fetch --quiet origin "$BRANCH"
LOCAL="$(git_ rev-parse HEAD)"
REMOTE="$(git_ rev-parse "origin/$BRANCH")"
[ "$LOCAL" = "$REMOTE" ] && exit 0

CHANGED="$(git_ diff --name-only "$LOCAL" "$REMOTE")"
log "Новые изменения: ${LOCAL:0:7} → ${REMOTE:0:7}"

if ! git_ merge --ff-only --quiet "origin/$BRANCH"; then
  log "ОШИБКА: на сервере есть свои правки в файлах, автообновление остановлено."
  log "Посмотрите: cd $APP_DIR && git status"
  exit 1
fi

FRONT_CHANGED=0
BACK_CHANGED=0
grep -q '^frontend/' <<<"$CHANGED" && FRONT_CHANGED=1
grep -q '^backend/' <<<"$CHANGED" && BACK_CHANGED=1

USE_DOCKER=0
if command -v docker >/dev/null 2>&1 && docker ps --format '{{.Names}}' 2>/dev/null | grep -q '^arustone_backend$'; then
  USE_DOCKER=1
fi

if [ "$USE_DOCKER" = 1 ]; then
  if [ "$FRONT_CHANGED" = 1 ] || [ "$BACK_CHANGED" = 1 ]; then
    log "Docker: пересборка контейнеров"
    if docker compose version >/dev/null 2>&1; then
      docker compose up -d --build
    else
      docker-compose up -d --build
    fi
    # Старые сборки больше не нужны — освобождаем место на диске
    docker image prune -f >/dev/null 2>&1 || true
    docker builder prune -f --filter until=168h >/dev/null 2>&1 || true
  fi
else
  if [ "$FRONT_CHANGED" = 1 ]; then
    log "Фронтенд: сборка"
    if grep -q '^frontend/package' <<<"$CHANGED"; then
      as_owner bash -c "cd '$APP_DIR/frontend' && npm install --no-audit --no-fund"
    fi
    as_owner bash -c "cd '$APP_DIR/frontend' && npm run build"
  fi

  if [ "$BACK_CHANGED" = 1 ]; then
    if grep -q '^backend/requirements' <<<"$CHANGED" && [ -x "$APP_DIR/backend/venv/bin/pip" ]; then
      log "Бэкенд: установка зависимостей"
      as_owner "$APP_DIR/backend/venv/bin/pip" install --quiet -r "$APP_DIR/backend/requirements.txt"
    fi
    log "Бэкенд: перезапуск службы $SERVICE"
    systemctl restart "$SERVICE"
  fi
fi

log "Готово: на сайте версия ${REMOTE:0:7}"
