#!/bin/bash
# Update Call Center CRM
# Run on VPS: cd /opt/call_vps && bash scripts/update.sh

set -e
echo "=== Call Center CRM - Update ==="
echo "Started at: $(date)"

# 1. Backup first
echo ""
echo "[1/5] Creating pre-update backup..."
bash scripts/backup.sh 2>/dev/null || echo "  -> Backup skipped (manual backup recommended)"

# 2. Pull latest changes (if using git)
echo ""
echo "[2/5] Pulling latest code..."
if [ -d ".git" ]; then
  git pull origin main
  echo "  -> Git pull complete"
else
  echo "  -> Not a git repo, skipping pull. Copy updated files manually."
fi

# 3. Rebuild containers
echo ""
echo "[3/5] Rebuilding containers..."
docker compose build --no-cache

# 4. Restart with new images
echo ""
echo "[4/5] Restarting services..."
docker compose down
docker compose up -d

# 5. Wait and verify
echo ""
echo "[5/5] Waiting for services..."
sleep 20

# Health check
echo ""
echo "=== Health Check ==="
docker compose ps
echo ""
curl -sf http://127.0.0.1:4001/health && echo " [OK]" || echo "Backend not ready - check: docker logs callcrm-backend"

# Reload nginx in case config changed
nginx -t 2>/dev/null && systemctl reload nginx 2>/dev/null || true

# Clean up old Docker images
echo ""
echo "Cleaning up old Docker images..."
docker image prune -f 2>/dev/null || true

echo ""
echo "=== Update Complete ==="
echo "Finished at: $(date)"
