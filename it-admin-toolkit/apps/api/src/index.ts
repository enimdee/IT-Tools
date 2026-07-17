import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scriptsRouter, seedScriptsIfEmpty } from './routes/scripts.js';
import { downloadsRouter, seedLinksIfEmpty } from './routes/downloads.js';
import { scannerRouter } from './routes/scanner.js';
import { netconfigRouter } from './routes/netconfig.js';
import { netutilsRouter } from './routes/netutils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT ?? 3000);

// trust proxy สำหรับ rate-limit ที่ใช้ req.ip เมื่ออยู่หลัง reverse proxy
app.set('trust proxy', true);
app.use(express.json({ limit: '5mb' }));

// ===== DB seed =====
seedScriptsIfEmpty();
seedLinksIfEmpty();

// ===== API routes =====
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, version: '0.1.0', uptime: process.uptime() });
});
app.use('/api/scripts', scriptsRouter);
app.use('/api/downloads', downloadsRouter);
app.use('/api/scan', scannerRouter);
app.use('/api/netconfig', netconfigRouter);
app.use('/api/netutils', netutilsRouter);

// ===== Error handler — ไม่โยน stack trace ใส่ user =====
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[api]', err);
  res.status(500).json({ error: 'เกิดข้อผิดพลาดภายใน server' });
});

// ===== Serve frontend build (production) =====
const webDist = path.resolve(__dirname, '../../web/dist');
app.use(express.static(webDist));
app.get('*', (_req, res, next) => {
  if (_req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(webDist, 'index.html'), (err) => {
    if (err) res.status(404).send('Frontend build not found — run `npm run build` first');
  });
});

app.listen(PORT, () => {
  console.log(`[api] listening on http://0.0.0.0:${PORT}`);
});
