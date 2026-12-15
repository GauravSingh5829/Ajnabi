#!/usr/bin/env bash
# oracle-setup.sh — One-shot setup for Ajnabi Backend on Oracle Cloud Always Free (Ubuntu ARM64/x64)
# Usage: sudo bash oracle-setup.sh <YOUR_DOMAIN_OR_NIP_IO>
# Example: sudo bash oracle-setup.sh api.ajnabi.example.com  OR  sudo bash oracle-setup.sh 129.154.xx.xx.nip.io

set -e

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then
    echo "Usage: sudo bash oracle-setup.sh <DOMAIN_OR_PUBLIC_IP.nip.io>"
    echo "Example: sudo bash oracle-setup.sh 129.154.10.20.nip.io"
    exit 1
fi

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "🚀 Setting up Ajnabi Backend on Oracle Cloud for domain: $DOMAIN"

# 1. System packages: Java 17, Redis, Caddy, curl, unzip
apt-get update -y
apt-get install -y openjdk-17-jdk redis-server curl unzip debian-keyring debian-archive-keyring apt-transport-https

# Install Caddy for automatic free HTTPS / WSS certificates
if ! command -v caddy >/dev/null 2>&1; then
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -y
    apt-get install -y caddy
fi

# 2. Enable local Redis (unlimited free commands/sec)
systemctl enable redis-server
systemctl start redis-server

# 3. Raise Linux file descriptor limits for 10,000+ concurrent WebSockets
cat >/etc/security/limits.d/99-ajnabi.conf <<EOF
* soft nofile 65535
* hard nofile 65535
EOF

# 4. Open ports 80 & 443 in Oracle Ubuntu iptables (required in addition to Oracle VCN Security List)
iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT || true
iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT || true
if command -v netfilter-persistent >/dev/null 2>&1; then
    netfilter-persistent save || true
fi

# 5. Build Spring Boot JAR
cd "$APP_DIR"
if ! command -v gradle >/dev/null 2>&1; then
    curl -sL "https://services.gradle.org/distributions/gradle-8.14-bin.zip" -o /tmp/gradle.zip
    unzip -qo /tmp/gradle.zip -d /opt/
    export PATH="/opt/gradle-8.14/bin:$PATH"
fi
gradle bootJar -x test --no-daemon

JAR=$(ls "$APP_DIR"/build/libs/*.jar | grep -v "plain" | head -n 1)

# 6. Create always-on systemd service (auto-starts on reboot, auto-restarts on crash)
cat >/etc/systemd/system/ajnabi-backend.service <<EOF
[Unit]
Description=Ajnabi Spring Boot Socket.IO Backend
After=network.target redis-server.service

[Service]
Type=simple
WorkingDirectory=$APP_DIR
Environment="PORT=3001"
Environment="REDIS_URL=redis://127.0.0.1:6379"
Environment="ALLOWED_ORIGINS=*"
ExecStart=/usr/bin/java -Xms512m -Xmx2048m -Xss256k -XX:+UseG1GC -jar $JAR
Restart=always
RestartSec=3
LimitNOFILE=65535

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable ajnabi-backend
systemctl restart ajnabi-backend

# 7. Configure Caddy reverse proxy (HTTPS/WSS on 443 -> Socket.IO 3001 & REST 3002)
cat >/etc/caddy/Caddyfile <<EOF
$DOMAIN {
    handle /api/* {
        reverse_proxy 127.0.0.1:3002
    }
    handle {
        reverse_proxy 127.0.0.1:3001
    }
}
EOF

systemctl enable caddy
systemctl restart caddy

echo ""
echo "✅ Ajnabi Backend is LIVE 24/7 at: https://$DOMAIN"
echo "👉 Next: In Vercel -> Project Settings -> Environment Variables, set:"
echo "   VITE_BACKEND_URL=https://$DOMAIN"
echo "   and redeploy your frontend!"
