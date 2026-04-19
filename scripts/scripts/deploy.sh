#!/bin/bash
set -e
cd /opt/call_vps

echo "============================================"
echo "  Call Center CRM - VPS Deploy"
echo "============================================"

# 1. Nginx config
echo "[1/7] Nginx config..."
cat > /etc/nginx/sites-available/callcrm << 'NGINX'
server {
    listen 4080;
    server_name _;
    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /auth/ { proxy_pass http://127.0.0.1:4001; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; }
    location /users { proxy_pass http://127.0.0.1:4001; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; }
    location /calls { proxy_pass http://127.0.0.1:4001; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; }
    location /recordings/ { proxy_pass http://127.0.0.1:4001; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; }
    location /webhooks/ { proxy_pass http://127.0.0.1:4001; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; }
    location /health { proxy_pass http://127.0.0.1:4001; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:4001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;
    }
}
NGINX

ln -sf /etc/nginx/sites-available/callcrm /etc/nginx/sites-enabled/callcrm
nginx -t && systemctl reload nginx
echo "  Nginx: port 4080"

# 2. Firewall
echo "[2/7] Firewall..."
ufw allow 4080/tcp comment "Call CRM" 2>/dev/null || true
ufw allow 5060/udp comment "SIP" 2>/dev/null || true
ufw allow 5060/tcp comment "SIP TCP" 2>/dev/null || true
ufw allow 10000:10200/udp comment "RTP" 2>/dev/null || true
echo "  Done"

# 3. Directories
echo "[3/7] Directories..."
mkdir -p recordings
chmod 777 recordings

# 4. Docker build
echo "[4/7] Docker build..."
docker compose down 2>/dev/null || true
docker compose up -d --build 2>&1 | tail -20

# 5. Wait
echo "[5/7] Waiting 30s..."
sleep 30

# 6. DB seed
echo "[6/7] Database seed..."
docker exec callcrm-backend node dist/database.seed.js 2>&1 || echo "  Seed exists"
sleep 3

# 7. Verify
echo "[7/7] Verify..."
HEALTH=$(curl -s http://127.0.0.1:4001/health 2>/dev/null)
echo "  Health: $HEALTH"
FRONT=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4000 2>/dev/null)
echo "  Frontend: $FRONT"
NGINX_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4080 2>/dev/null)
echo "  Nginx: $NGINX_CODE"

echo ""
echo "============================================"
echo "  DEPLOY TUGADI!"
echo "============================================"
echo "  CRM:  http://93.115.19.59:4080"
echo "  SIP:  93.115.19.59:5060 (UDP)"
echo "  Login: admin / admin123"
echo "============================================"
