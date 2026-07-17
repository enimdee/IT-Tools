import { execFile } from 'node:child_process';
import os from 'node:os';
import net from 'node:net';
import dns from 'node:dns';
import tls from 'node:tls';
import dgram from 'node:dgram';

export const IS_WINDOWS = process.platform === 'win32';
export const NET_TIMEOUT = Number(process.env.NET_TIMEOUT_MS ?? 5000);
export const ALLOW_PUBLIC_SCAN = process.env.ALLOW_PUBLIC_SCAN === 'true';

// ===== Validation helpers =====
const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const HOSTNAME = /^(?=.{1,253}$)([a-zA-Z0-9](-?[a-zA-Z0-9])*)(\.[a-zA-Z0-9](-?[a-zA-Z0-9])*)*$/;

export function isValidIpv4(ip: string): boolean {
  return IPV4.test(ip);
}

/** อนุญาตเฉพาะ hostname/IP ที่ปลอดภัย ป้องกัน shell/argument injection */
export function isValidHost(host: string): boolean {
  if (host.length > 253) return false;
  return IPV4.test(host) || net.isIPv6(host) === true || HOSTNAME.test(host);
}

export function ipToInt(ip: string): number {
  const p = ip.split('.').map(Number);
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
}

export function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export function isPrivateIp(ip: string): boolean {
  const n = ipToInt(ip);
  const a = n >>> 24;
  const b = (n >>> 16) & 255;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a === 127;
}

/** แปลง CIDR หรือ start-end เป็น list ของ IP (จำกัดจำนวน) */
export function expandRange(opts: { cidr?: string; startIp?: string; endIp?: string }, maxHosts = 4096): string[] {
  let start: number, end: number;
  if (opts.cidr) {
    const [base, prefixStr] = opts.cidr.split('/');
    if (!IPV4.test(base)) throw new Error('IP ใน CIDR ไม่ถูกต้อง');
    const prefix = Number(prefixStr);
    if (prefix < 0 || prefix > 32) throw new Error('prefix ไม่ถูกต้อง');
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const network = (ipToInt(base) & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    start = prefix >= 31 ? network : network + 1;
    end = prefix >= 31 ? broadcast : broadcast - 1;
  } else if (opts.startIp && opts.endIp) {
    if (!IPV4.test(opts.startIp) || !IPV4.test(opts.endIp)) throw new Error('start/end IP ไม่ถูกต้อง');
    start = ipToInt(opts.startIp);
    end = ipToInt(opts.endIp);
  } else {
    throw new Error('ต้องระบุ CIDR หรือ start-end IP');
  }
  if (end < start) throw new Error('end IP ต้องไม่น้อยกว่า start IP');
  const count = end - start + 1;
  if (count > maxHosts) throw new Error(`ช่วงใหญ่เกินไป (${count} hosts, จำกัด ${maxHosts})`);

  const ips: string[] = [];
  for (let n = start; n <= end; n++) ips.push(intToIp(n));

  // RFC1918 guard
  if (!ALLOW_PUBLIC_SCAN && ips.some((ip) => !isPrivateIp(ip))) {
    throw new Error('อนุญาตให้ scan เฉพาะ private IP (RFC1918) — ตั้ง ALLOW_PUBLIC_SCAN=true เพื่อเปิด');
  }
  return ips;
}

// ===== execFile wrapper (array args เท่านั้น, มี timeout) =====
export function run(cmd: string, args: string[], timeout = NET_TIMEOUT): Promise<{ stdout: string; stderr: string; code: number }> {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout, windowsHide: true, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      const code = err && typeof (err as NodeJS.ErrnoException).code === 'number' ? (err as NodeJS.ErrnoException).code as unknown as number : err ? 1 : 0;
      resolve({ stdout: stdout ?? '', stderr: stderr ?? '', code: code as number });
    });
  });
}

// ===== Ping (single) =====
export interface PingResult {
  ip: string;
  alive: boolean;
  rttMs: number | null;
}

export async function ping(ip: string, timeoutMs = NET_TIMEOUT): Promise<PingResult> {
  if (!isValidHost(ip)) return { ip, alive: false, rttMs: null };
  const args = IS_WINDOWS
    ? ['-n', '1', '-w', String(timeoutMs), ip]
    : ['-c', '1', '-W', String(Math.max(1, Math.round(timeoutMs / 1000))), ip];
  const { stdout, code } = await run('ping', args, timeoutMs + 1000);
  if (code !== 0 && !/ttl=/i.test(stdout)) return { ip, alive: false, rttMs: null };
  // parse RTT
  const m = stdout.match(/time[=<]\s*([\d.]+)\s*ms/i) ?? stdout.match(/=\s*([\d.]+)\/([\d.]+)\//);
  const rtt = m ? parseFloat(m[1]) : null;
  const alive = /ttl=/i.test(stdout) || code === 0;
  return { ip, alive, rttMs: alive ? rtt : null };
}

// ===== ARP table → MAC =====
export async function getArpTable(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const { stdout } = await run('arp', IS_WINDOWS ? ['-a'] : ['-an'], 4000);
  const macRe = /([0-9a-f]{2}[:-]){5}[0-9a-f]{2}/i;
  for (const line of stdout.split('\n')) {
    const ipM = line.match(IPV4);
    const macM = line.match(macRe);
    if (ipM && macM) {
      const mac = macM[0].replace(/-/g, ':').toLowerCase();
      if (mac !== '00:00:00:00:00:00' && mac !== 'ff:ff:ff:ff:ff:ff') map.set(ipM[0], mac);
    }
  }
  return map;
}

// ===== Reverse DNS =====
export function reverseDns(ip: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (!isValidIpv4(ip)) return resolve(null);
    const timer = setTimeout(() => resolve(null), 2000);
    dns.reverse(ip, (err, names) => {
      clearTimeout(timer);
      resolve(err || !names?.length ? null : names[0]);
    });
  });
}

// ===== TCP connect (port check) =====
export function tcpCheck(host: string, port: number, timeoutMs = 2000): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });
}

// ===== DNS lookups =====
export async function dnsLookup(host: string, type: string): Promise<string[]> {
  if (!isValidHost(host)) throw new Error('hostname ไม่ถูกต้อง');
  const resolver = new dns.promises.Resolver();
  resolver.setServers(dns.getServers());
  try {
    switch (type) {
      case 'A': return await resolver.resolve4(host);
      case 'AAAA': return await resolver.resolve6(host);
      case 'MX': return (await resolver.resolveMx(host)).map((r) => `${r.priority} ${r.exchange}`);
      case 'TXT': return (await resolver.resolveTxt(host)).map((r) => r.join(''));
      case 'CNAME': return await resolver.resolveCname(host);
      case 'NS': return await resolver.resolveNs(host);
      case 'PTR': return await resolver.resolvePtr(host);
      default: throw new Error('record type ไม่รองรับ');
    }
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    if (err.code === 'ENODATA' || err.code === 'ENOTFOUND') return [];
    throw new Error(err.code ?? 'DNS lookup ล้มเหลว');
  }
}

// ===== Wake-on-LAN =====
export function wakeOnLan(mac: string, broadcast = '255.255.255.255'): Promise<void> {
  return new Promise((resolve, reject) => {
    const clean = mac.replace(/[:-]/g, '');
    if (!/^[0-9a-fA-F]{12}$/.test(clean)) return reject(new Error('MAC address ไม่ถูกต้อง'));
    const macBuf = Buffer.from(clean, 'hex');
    // magic packet: 6×0xFF + 16×MAC
    const packet = Buffer.alloc(6 + 16 * 6, 0xff);
    for (let i = 0; i < 16; i++) macBuf.copy(packet, 6 + i * 6);
    const socket = dgram.createSocket('udp4');
    socket.once('error', (err) => { socket.close(); reject(err); });
    socket.bind(() => {
      socket.setBroadcast(true);
      socket.send(packet, 0, packet.length, 9, broadcast, (err) => {
        socket.close();
        err ? reject(err) : resolve();
      });
    });
  });
}

// ===== HTTP check + SSL cert expiry =====
export interface HttpCheckResult {
  url: string;
  status: number | null;
  ok: boolean;
  responseMs: number | null;
  sslExpiryDays: number | null;
  sslValidTo: string | null;
  error: string | null;
}

export async function httpCheck(rawUrl: string): Promise<HttpCheckResult> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { url: rawUrl, status: null, ok: false, responseMs: null, sslExpiryDays: null, sslValidTo: null, error: 'URL ไม่ถูกต้อง' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { url: rawUrl, status: null, ok: false, responseMs: null, sslExpiryDays: null, sslValidTo: null, error: 'รองรับเฉพาะ http/https' };
  }

  const start = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), NET_TIMEOUT);
  let status: number | null = null;
  let error: string | null = null;
  try {
    const res = await fetch(url.href, { method: 'GET', redirect: 'follow', signal: ctrl.signal });
    status = res.status;
  } catch (e) {
    error = (e as Error).name === 'AbortError' ? 'timeout' : (e as Error).message;
  } finally {
    clearTimeout(timer);
  }
  const responseMs = status !== null ? Date.now() - start : null;

  // SSL cert (เฉพาะ https)
  let sslExpiryDays: number | null = null;
  let sslValidTo: string | null = null;
  if (url.protocol === 'https:') {
    try {
      const cert = await getCert(url.hostname, Number(url.port) || 443);
      if (cert?.valid_to) {
        sslValidTo = cert.valid_to;
        sslExpiryDays = Math.round((new Date(cert.valid_to).getTime() - Date.now()) / 86400000);
      }
    } catch { /* ignore ssl errors */ }
  }

  return { url: url.href, status, ok: status !== null && status < 400, responseMs, sslExpiryDays, sslValidTo, error };
}

function getCert(host: string, port: number): Promise<tls.PeerCertificate | null> {
  return new Promise((resolve) => {
    const socket = tls.connect({ host, port, servername: host, rejectUnauthorized: false, timeout: NET_TIMEOUT }, () => {
      const cert = socket.getPeerCertificate();
      socket.end();
      resolve(cert && Object.keys(cert).length ? cert : null);
    });
    socket.once('error', () => resolve(null));
    socket.once('timeout', () => { socket.destroy(); resolve(null); });
  });
}

// ===== simple concurrency pool =====
export async function pool<T, R>(items: T[], concurrency: number, worker: (item: T) => Promise<R>, onResult?: (r: R) => void): Promise<R[]> {
  const results: R[] = [];
  let index = 0;
  async function loop() {
    while (index < items.length) {
      const r = await worker(items[index++]);
      results.push(r);
      onResult?.(r);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, loop));
  return results;
}
