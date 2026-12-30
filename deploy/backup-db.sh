#!/usr/bin/env bash
# Резервная копия базы Aru Stone (заказы, товары, пользователи).
# Вызывается из auto-update.sh; новая копия делается не чаще раза в сутки.
#
# Копии:         /var/backups/arustone (читает только root), хранятся 14 последних
# Сделать сразу: sudo FORCE=1 bash /opt/arustone/deploy/backup-db.sh

set -euo pipefail
umask 077

BACKUP_DIR="${BACKUP_DIR:-/var/backups/arustone}"
CONTAINER="${CONTAINER:-arustone_postgres}"
KEEP="${KEEP:-14}"
TRY_MARK="$BACKUP_DIR/.last-try"

command -v docker >/dev/null 2>&1 || exit 0
docker ps --format '{{.Names}}' 2>/dev/null | grep -qx "$CONTAINER" || exit 0

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

if [ "${FORCE:-0}" != 1 ]; then
  # Свежая копия уже есть — ничего не делаем
  [ -n "$(find "$BACKUP_DIR" -maxdepth 1 -name 'arustone-*.sql.gz' -mmin -1430 -print -quit)" ] && exit 0
  # После неудачи повторяем не чаще раза в час
  [ -n "$(find "$TRY_MARK" -mmin -60 -print -quit 2>/dev/null)" ] && exit 0
fi
touch "$TRY_MARK"

FILE="$BACKUP_DIR/arustone-$(date '+%Y%m%d-%H%M%S').sql.gz"
TMP="$FILE.part"
trap 'rm -f "$TMP"' EXIT

docker exec "$CONTAINER" sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB"' | gzip > "$TMP"
gzip -t "$TMP"
gzip -dc "$TMP" | tail -n 20 | grep -q 'PostgreSQL database dump complete'
mv "$TMP" "$FILE"
echo "[$(date '+%Y-%m-%d %H:%M:%S')] Резервная копия базы: $FILE"

find "$BACKUP_DIR" -maxdepth 1 -name 'arustone-*.sql.gz' | sort -r | tail -n "+$((KEEP + 1))" | xargs -r rm -f --
