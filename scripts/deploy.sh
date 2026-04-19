#!/bin/bash
# Deploy Call Center CRM to VPS
# Run on VPS: cd /opt/call_vps && bash scripts/deploy.sh

set -e
echo "=== Call Center CRM - Production Deploy ==="
echo "Started at: $(date)"

# Check if running as root
if [ "$EUID" -ne 0 ]; then
  echo "ERROR: Please run as root (sudo bash scripts/deploy.sh)"
  exit 1
fi

# 1. Install nginx site config
echo ""
echo "[1/9] Installing nginx site config..."
cp nginx-callcrm.conf /etc/nginx/sites-available/callcrm
ln -sf /etc/nginx/sites-available/callcrm /etc/nginx/sites-enabled/callcrm
echo "  -> nginx config installed"

# 2. Get SSL certificate
echo ""
echo "[2/9] Obtaining SSL certificate..."
certbot --nginx -d call.aidcrm.uz --non-interactive --agree-tos --email admin@aidcrm.uz || echo "  -> SSL will be configured manually (certbot may need DNS to be set up first)"

# 3. Create directories
echo ""
echo "[3/9] Creating directories..."
mkdir -p recordings
chmod 777 recordings
echo "  -> recordings directory ready"

# 4. Open firewall ports
echo ""
echo "[4/9] Configuring firewall..."
ufw allow 5060/udp comment "SIP" 2>/dev/null || true
ufw allow 5060/tcp comment "SIP TCP" 2>/dev/null || true
ufw allow 10000:10200/udp comment "RTP" 2>/dev/null || true
echo "  -> firewall rules added"

# 5. Build and start
echo ""
echo "[5/9] Building and starting containers..."
docker compose down 2>/dev/null || true
docker compose up -d --build

# 6. Wait for startup
echo ""
echo "[6/9] Waiting for services to start..."
sleep 20

# 7. Check container status
echo ""
echo "[7/9] Container status:"
docker compose ps

# 8. Seed database
echo ""
echo "[8/9] Seeding database..."
docker exec callcrm-backend node -e "
const { execSync } = require('child_process');
try { execSync('node dist/database.seed.js', { stdio: 'inherit' }); } catch(e) { console.log('Seed may already exist or not applicable'); }
" 2>/dev/null || echo "  -> Seed skipped (will auto-sync on first run)"

# 9. Reload nginx
echo ""
echo "[9/9] Reloading nginx..."
nginx -t && systemctl reload nginx
echo "  -> nginx reloaded"

# Health check
echo ""
echo "=== Health Check ==="
sleep 5
curl -sf http://127.0.0.1:4001/health && echo " [OK]" || echo "Backend not ready yet - check logs: docker logs callcrm-backend"

echo ""
echo "========================================="
echo "=== DEPLOY COMPLETE ==="
echo "========================================="
echo ""
echo "CRM:  https://call.aidcrm.uz"
echo "SIP:  93.115.19.59:5060"
echo "API:  https://call.aidcrm.uz/api/"
echo ""
echo "Useful commands:"
echo "  docker compose logs -f          # View all logs"
echo "  docker compose logs -f backend  # Backend logs"
echo "  docker compose logs -f asterisk # Asterisk logs"
echo "  docker compose ps               # Container status"
echo ""
echo "Finished at: $(date)"
