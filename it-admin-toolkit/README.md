# IT Admin Toolkit

Web application รวมเครื่องมือสำหรับทีม IT — ใช้งานผ่าน browser บน LAN ภายใน ไม่ต้องติดตั้ง client

## Modules

| Module | Status |
|---|---|
| Layout & Navigation (sidebar, dark mode, Ctrl+K palette) | ✅ |
| IP Calculator (subnet, splitter, VLSM, IPv6) | ✅ |
| IP Scanner | ✅ |
| IP Config Viewer | ✅ |
| Network Utilities (ping, traceroute, DNS, port scan, WHOIS, WoL, HTTP check) | ✅ |
| Script Library | ✅ |
| Downloads Hub | ✅ |
| Extra Tools | ✅ |

## Tech Stack

- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS
- **Backend:** Node.js + Express (TypeScript)
- **DB:** SQLite (better-sqlite3)
- **Deploy:** Docker Compose

## Development

```bash
npm install          # ติดตั้ง dependencies ทั้ง monorepo
cp .env.example .env # แก้ค่า ADMIN_PASSWORD, SESSION_SECRET
npm run dev          # รัน web (5173) + api (3000) พร้อมกัน
```

เปิด http://localhost:5173 — Vite proxy `/api/*` ไปที่ Express อัตโนมัติ

## Build & Deploy

```bash
npm run build        # build ทุก workspace
npm start            # Express serve ทั้ง API และ static frontend ที่ :3000
```

### Docker

```bash
cp .env.example .env   # อย่าลืมเปลี่ยนรหัส
docker compose up -d --build
```

เปิด http://\<server-ip\>:8088

หมายเหตุ: ถ้าต้องการให้ IP Scanner เห็น MAC address ของเครื่องใน LAN จริง ให้ใช้ `network_mode: host` ใน docker-compose.yml

## Security Notes

- ทุก input ที่เข้า shell command ใช้ `execFile` + array args เท่านั้น (ไม่มี string concatenation)
- Validate input ด้วย zod ทั้ง client และ server
- Scan ถูกจำกัดเฉพาะ private IP (RFC1918) เว้นแต่ตั้ง `ALLOW_PUBLIC_SCAN=true`
- Rate limit endpoint `/api/scan` และ `/api/port-scan`
- ทุก network operation มี timeout (default 5s) และ cancel ได้

## Project Structure

```
apps/
  web/     → React SPA (Vite)
  api/     → Express server
packages/
  shared/  → zod schemas + types ใช้ร่วมกัน
```
