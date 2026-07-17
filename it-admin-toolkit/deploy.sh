#!/usr/bin/env bash
# ===== IT Admin Toolkit — one-shot deploy script สำหรับ VPS (Ubuntu) =====
# ใช้: bash deploy.sh   (รันในโฟลเดอร์โปรเจกต์บน VPS)
set -euo pipefail

PORT="${TOOLKIT_PORT:-8088}"
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

echo "==> IT Admin Toolkit deploy (port $PORT)"

# --- 1) ติดตั้ง Docker ถ้ายังไม่มี ---
if ! command -v docker >/dev/null 2>&1; then
  echo "==> ติดตั้ง Docker..."
  curl -fsSL https://get.docker.com | sh
fi

# --- 2) เลือกคำสั่ง compose ---
if docker compose version >/dev/null 2>&1; then
  COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="docker-compose"
else
  echo "==> ติดตั้ง docker compose plugin..."
  apt-get update -y && apt-get install -y docker-compose-plugin
  COMPOSE="docker compose"
fi

# --- 3) สร้าง .env ถ้ายังไม่มี (สุ่มรหัสให้อัตโนมัติ) ---
if [ ! -f .env ]; then
  echo "==> สร้าง .env พร้อมรหัสสุ่ม..."
  ADMIN_PW="$(openssl rand -base64 18 | tr -d '/+=' | head -c 20)"
  SESSION_SECRET="$(openssl rand -hex 32)"
  cat > .env <<EOF
PORT=3000
ADMIN_PASSWORD=${ADMIN_PW}
SESSION_SECRET=${SESSION_SECRET}
DATABASE_PATH=./data/toolkit.db
ALLOW_PUBLIC_SCAN=false
NET_TIMEOUT_MS=5000
SCAN_RATE_LIMIT=10
EOF
  echo "    ADMIN_PASSWORD = ${ADMIN_PW}   (เก็บไว้ให้ดี!)"
fi

# --- 4) ตั้ง host port ให้ตรงกับ $PORT ---
mkdir -p data
sed -i -E "s|\"[0-9]+:3000\"|\"${PORT}:3000\"|" docker-compose.yml || true

# --- 5) build + up ---
echo "==> build image (ครั้งแรกใช้เวลาสักครู่)..."
$COMPOSE up -d --build

echo ""
echo "==> เสร็จแล้ว! ตรวจสอบ:"
sleep 3
curl -s "http://localhost:${PORT}/api/health" || true
echo ""
PUBIP="$(curl -s https://api.ipify.org || echo '<server-ip>')"
echo ""
echo "======================================================"
echo " เปิดใช้งานที่:  http://${PUBIP}:${PORT}"
echo " logs:          $COMPOSE logs -f"
echo " หยุด:          $COMPOSE down"
echo "======================================================"
