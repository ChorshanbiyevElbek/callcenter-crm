#!/bin/bash
# Backup Call Center CRM
# Run on VPS: cd /opt/call_vps && bash scripts/backup.sh

set -e

BACKUP_DIR="/opt/backups/callcrm"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_PATH="${BACKUP_DIR}/${TIMESTAMP}"

echo "=== Call Center CRM - Backup ==="
echo "Backup path: ${BACKUP_PATH}"
echo "Started at: $(date)"

# Create backup directory
mkdir -p "${BACKUP_PATH}"

# 1. Database backup
echo ""
echo "[1/3] Backing up database..."
docker exec callcrm-postgres pg_dump -U callcrm -d callcrm --format=custom \
  -f /tmp/backup.dump 2>/dev/null
docker cp callcrm-postgres:/tmp/backup.dump "${BACKUP_PATH}/database.dump"
docker exec callcrm-postgres rm /tmp/backup.dump
echo "  -> Database backed up ($(du -sh "${BACKUP_PATH}/database.dump" | cut -f1))"

# 2. Recordings backup
echo ""
echo "[2/3] Backing up recordings..."
if [ -d "recordings" ] && [ "$(ls -A recordings 2>/dev/null)" ]; then
  tar -czf "${BACKUP_PATH}/recordings.tar.gz" recordings/
  echo "  -> Recordings backed up ($(du -sh "${BACKUP_PATH}/recordings.tar.gz" | cut -f1))"
else
  echo "  -> No recordings to back up"
fi

# 3. Config backup
echo ""
echo "[3/3] Backing up configuration..."
tar -czf "${BACKUP_PATH}/config.tar.gz" \
  .env \
  docker-compose.yml \
  nginx-callcrm.conf \
  asterisk/ \
  2>/dev/null
echo "  -> Config backed up"

# Cleanup old backups (keep last 7)
echo ""
echo "Cleaning up old backups (keeping last 7)..."
ls -dt ${BACKUP_DIR}/*/ 2>/dev/null | tail -n +8 | xargs rm -rf 2>/dev/null || true

# Summary
echo ""
echo "=== Backup Complete ==="
echo "Location: ${BACKUP_PATH}"
echo "Size: $(du -sh "${BACKUP_PATH}" | cut -f1)"
echo "Finished at: $(date)"
echo ""
echo "To restore database:"
echo "  docker exec -i callcrm-postgres pg_restore -U callcrm -d callcrm --clean < ${BACKUP_PATH}/database.dump"
