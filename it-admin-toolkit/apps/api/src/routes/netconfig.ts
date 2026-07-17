import { Router } from 'express';
import os from 'node:os';
import dns from 'node:dns';
import { IS_WINDOWS, run } from '../net/helpers.js';

export const netconfigRouter = Router();

let publicIpCache: { ip: string; at: number } | null = null;
const PUBLIC_IP_TTL = 5 * 60 * 1000;

async function getDefaultGateway(): Promise<string | null> {
  try {
    if (IS_WINDOWS) {
      const { stdout } = await run('powershell', ['-NoProfile', '-Command',
        '(Get-NetRoute -DestinationPrefix 0.0.0.0/0 | Sort-Object RouteMetric | Select-Object -First 1).NextHop'], 4000);
      const ip = stdout.trim().match(/\d{1,3}(\.\d{1,3}){3}/);
      return ip ? ip[0] : null;
    } else {
      const { stdout } = await run('sh', ['-c', 'ip route show default 2>/dev/null || route -n get default 2>/dev/null'], 4000);
      const m = stdout.match(/(?:via|gateway:)\s+(\d{1,3}(?:\.\d{1,3}){3})/);
      return m ? m[1] : null;
    }
  } catch {
    return null;
  }
}

// GET /api/netconfig
netconfigRouter.get('/', async (_req, res) => {
  const ifaces = os.networkInterfaces();
  const interfaces = Object.entries(ifaces).map(([name, addrs]) => {
    const ipv4 = addrs?.find((a) => a.family === 'IPv4');
    const ipv6 = addrs?.find((a) => a.family === 'IPv6' && !a.internal);
    return {
      name,
      ipv4: ipv4?.address ?? null,
      netmask: ipv4?.netmask ?? null,
      ipv6: ipv6?.address ?? null,
      mac: (ipv4?.mac && ipv4.mac !== '00:00:00:00:00:00') ? ipv4.mac : (addrs?.[0]?.mac ?? null),
      internal: ipv4?.internal ?? addrs?.[0]?.internal ?? false,
      cidr: ipv4?.cidr ?? null,
    };
  });

  const gateway = await getDefaultGateway();
  const dnsServers = dns.getServers();

  res.json({
    hostname: os.hostname(),
    platform: `${os.type()} ${os.release()}`,
    interfaces,
    gateway,
    dnsServers,
    uptime: os.uptime(),
  });
});

// GET /api/netconfig/public-ip (cache 5 นาที)
netconfigRouter.get('/public-ip', async (_req, res) => {
  if (publicIpCache && Date.now() - publicIpCache.at < PUBLIC_IP_TTL) {
    return res.json({ ip: publicIpCache.ip, cached: true });
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const r = await fetch('https://api.ipify.org?format=json', { signal: ctrl.signal });
    clearTimeout(timer);
    const data = (await r.json()) as { ip: string };
    publicIpCache = { ip: data.ip, at: Date.now() };
    res.json({ ip: data.ip, cached: false });
  } catch {
    res.status(502).json({ error: 'ดึง public IP ไม่สำเร็จ (อาจไม่มี internet)' });
  }
});
