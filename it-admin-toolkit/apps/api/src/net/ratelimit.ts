import type { Request, Response, NextFunction } from 'express';

// rate limiter แบบง่าย เก็บใน memory (sliding window ต่อ IP)
export function rateLimit(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip ?? 'unknown';
    const now = Date.now();
    const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (arr.length >= maxRequests) {
      const retryMs = windowMs - (now - arr[0]);
      res.setHeader('Retry-After', String(Math.ceil(retryMs / 1000)));
      return res.status(429).json({ error: `เรียกใช้บ่อยเกินไป — ลองใหม่ในอีก ${Math.ceil(retryMs / 1000)} วินาที` });
    }
    arr.push(now);
    hits.set(key, arr);
    next();
  };
}
