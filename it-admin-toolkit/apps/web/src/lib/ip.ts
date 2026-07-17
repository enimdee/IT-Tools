// ===== IPv4 utilities (ทำงานบน uint32) =====

export function parseIpv4(str: string): number | null {
  const m = str.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const octets = m.slice(1, 5).map(Number);
  if (octets.some((o) => o > 255)) return null;
  return ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
}

export function ipv4ToString(num: number): string {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join('.');
}

export function maskFromPrefix(prefix: number): number {
  if (prefix === 0) return 0;
  return (0xffffffff << (32 - prefix)) >>> 0;
}

/** คืน prefix ถ้า mask ถูกต้อง (contiguous 1s) ไม่งั้น null */
export function prefixFromMask(maskStr: string): number | null {
  const mask = parseIpv4(maskStr);
  if (mask === null) return null;
  if (mask === 0) return 0;
  // ต้องเป็น 1 ติดกันจากซ้าย: ~mask + 1 ต้องเป็น power of 2
  const inverted = ~mask >>> 0;
  if (((inverted + 1) & inverted) !== 0) return null;
  let prefix = 0;
  for (let i = 31; i >= 0; i--) {
    if ((mask >>> i) & 1) prefix++;
    else break;
  }
  return maskFromPrefix(prefix) === mask ? prefix : null;
}

export function toBinaryOctets(num: number): string[] {
  return [24, 16, 8, 0].map((s) => ((num >>> s) & 255).toString(2).padStart(8, '0'));
}

export type Ipv4Class = 'A' | 'B' | 'C' | 'D (Multicast)' | 'E (Reserved)';

export function classOf(ip: number): Ipv4Class {
  const first = ip >>> 24;
  if (first < 128) return 'A';
  if (first < 192) return 'B';
  if (first < 224) return 'C';
  if (first < 240) return 'D (Multicast)';
  return 'E (Reserved)';
}

export function isPrivate(ip: number): boolean {
  const a = ip >>> 24;
  const b = (ip >>> 16) & 255;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

export function specialRange(ip: number): string | null {
  const a = ip >>> 24;
  const b = (ip >>> 16) & 255;
  if (a === 127) return 'Loopback (127.0.0.0/8)';
  if (a === 169 && b === 254) return 'Link-local / APIPA (169.254.0.0/16)';
  if (a === 100 && b >= 64 && b <= 127) return 'CGNAT (100.64.0.0/10)';
  if (a >= 224 && a <= 239) return 'Multicast (224.0.0.0/4)';
  if (a >= 240) return 'Reserved (240.0.0.0/4)';
  if (ip === 0xffffffff) return 'Limited broadcast';
  return null;
}

export interface SubnetInfo {
  ip: number;
  prefix: number;
  mask: number;
  wildcard: number;
  network: number;
  broadcast: number;
  firstHost: number;
  lastHost: number;
  totalHosts: number;
  usableHosts: number;
  ipClass: Ipv4Class;
  isPrivate: boolean;
  special: string | null;
}

export function calcSubnet(ip: number, prefix: number): SubnetInfo {
  const mask = maskFromPrefix(prefix);
  const network = (ip & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const totalHosts = 2 ** (32 - prefix);
  // /31 (RFC3021 point-to-point) และ /32 เป็นกรณีพิเศษ
  const usableHosts = prefix >= 31 ? totalHosts : totalHosts - 2;
  const firstHost = prefix >= 31 ? network : (network + 1) >>> 0;
  const lastHost = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;
  return {
    ip, prefix, mask,
    wildcard: ~mask >>> 0,
    network, broadcast, firstHost, lastHost,
    totalHosts, usableHosts,
    ipClass: classOf(ip),
    isPrivate: isPrivate(ip),
    special: specialRange(ip),
  };
}

/** parse "192.168.1.10/24" หรือ ip + mask แยกกัน */
export function parseCidrInput(input: string): { ip: number; prefix: number } | null {
  const trimmed = input.trim();
  const slash = trimmed.match(/^(.+)\/(\d{1,2})$/);
  if (slash) {
    const ip = parseIpv4(slash[1]);
    const prefix = Number(slash[2]);
    if (ip === null || prefix > 32) return null;
    return { ip, prefix };
  }
  const ip = parseIpv4(trimmed);
  return ip === null ? null : { ip, prefix: 24 };
}

// ===== Subnet Splitter =====
export interface SplitResult {
  network: number;
  broadcast: number;
  firstHost: number;
  lastHost: number;
  usableHosts: number;
  prefix: number;
}

export function splitSubnet(network: number, oldPrefix: number, newPrefix: number, limit = 1024): SplitResult[] {
  if (newPrefix < oldPrefix || newPrefix > 32) return [];
  const count = Math.min(2 ** (newPrefix - oldPrefix), limit);
  const size = 2 ** (32 - newPrefix);
  const results: SplitResult[] = [];
  for (let i = 0; i < count; i++) {
    const net = (network + i * size) >>> 0;
    const info = calcSubnet(net, newPrefix);
    results.push({
      network: net,
      broadcast: info.broadcast,
      firstHost: info.firstHost,
      lastHost: info.lastHost,
      usableHosts: info.usableHosts,
      prefix: newPrefix,
    });
  }
  return results;
}

// ===== VLSM Planner =====
export interface VlsmRequirement {
  name: string;
  hosts: number;
}

export interface VlsmAllocation extends SplitResult {
  name: string;
  requestedHosts: number;
}

export function planVlsm(baseNetwork: number, basePrefix: number, requirements: VlsmRequirement[]):
  { allocations: VlsmAllocation[]; error?: string } {
  // เรียงจาก host มาก → น้อย (มาตรฐาน VLSM)
  const sorted = [...requirements]
    .filter((r) => r.hosts > 0)
    .sort((a, b) => b.hosts - a.hosts);

  const baseSize = 2 ** (32 - basePrefix);
  const baseEnd = baseNetwork + baseSize;
  let cursor = baseNetwork;
  const allocations: VlsmAllocation[] = [];

  for (const req of sorted) {
    // ต้องเผื่อ network + broadcast
    const needed = req.hosts + 2;
    const bits = Math.ceil(Math.log2(needed));
    const prefix = 32 - bits;
    if (prefix < basePrefix) {
      return { allocations, error: `"${req.name}" ต้องการ ${req.hosts} hosts — ใหญ่กว่า block ${ipv4ToString(baseNetwork)}/${basePrefix}` };
    }
    const size = 2 ** bits;
    // align cursor กับขนาด subnet
    const aligned = Math.ceil((cursor - baseNetwork) / size) * size + baseNetwork;
    if (aligned + size > baseEnd) {
      return { allocations, error: `พื้นที่ไม่พอสำหรับ "${req.name}" (${req.hosts} hosts) — เหลือ ${baseEnd - cursor} addresses` };
    }
    const info = calcSubnet(aligned, prefix);
    allocations.push({
      name: req.name,
      requestedHosts: req.hosts,
      network: aligned >>> 0,
      broadcast: info.broadcast,
      firstHost: info.firstHost,
      lastHost: info.lastHost,
      usableHosts: info.usableHosts,
      prefix,
    });
    cursor = aligned + size;
  }
  return { allocations };
}

// ===== IPv6 (basic) =====

export function parseIpv6(str: string): bigint | null {
  const input = str.trim().toLowerCase();
  if (!/^[0-9a-f:]+$/.test(input)) return null;
  const parts = input.split('::');
  if (parts.length > 2) return null;

  const parseGroups = (s: string): number[] | null => {
    if (s === '') return [];
    const groups = s.split(':');
    const out: number[] = [];
    for (const g of groups) {
      if (g.length === 0 || g.length > 4) return null;
      out.push(parseInt(g, 16));
    }
    return out;
  };

  const head = parseGroups(parts[0]);
  if (head === null) return null;
  let groups: number[];
  if (parts.length === 2) {
    const tail = parseGroups(parts[1]);
    if (tail === null) return null;
    const missing = 8 - head.length - tail.length;
    if (missing < 1) return null;
    groups = [...head, ...Array(missing).fill(0), ...tail];
  } else {
    if (head.length !== 8) return null;
    groups = head;
  }
  let value = 0n;
  for (const g of groups) value = (value << 16n) | BigInt(g);
  return value;
}

export function ipv6ToFull(value: bigint): string {
  const groups: string[] = [];
  for (let i = 7; i >= 0; i--) {
    groups.push(((value >> BigInt(i * 16)) & 0xffffn).toString(16).padStart(4, '0'));
  }
  return groups.join(':');
}

export function ipv6Compress(value: bigint): string {
  const groups: string[] = [];
  for (let i = 7; i >= 0; i--) {
    groups.push(((value >> BigInt(i * 16)) & 0xffffn).toString(16));
  }
  // หา run ของ 0 ที่ยาวสุด
  let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
  groups.forEach((g, i) => {
    if (g === '0') {
      if (curStart === -1) curStart = i;
      curLen++;
      if (curLen > bestLen) { bestLen = curLen; bestStart = curStart; }
    } else {
      curStart = -1;
      curLen = 0;
    }
  });
  if (bestLen < 2) return groups.join(':');
  const before = groups.slice(0, bestStart).join(':');
  const after = groups.slice(bestStart + bestLen).join(':');
  return `${before}::${after}`;
}

export interface Ipv6Info {
  full: string;
  compressed: string;
  prefix: number;
  network: string;
  networkCompressed: string;
  hostBits: number;
  totalHosts: string; // formatted (BigInt ใหญ่มาก)
  type: string;
}

export function ipv6Type(value: bigint): string {
  const top16 = Number((value >> 112n) & 0xffffn);
  if (value === 1n) return 'Loopback (::1)';
  if (value === 0n) return 'Unspecified (::)';
  if ((top16 & 0xe000) === 0x2000) return 'Global Unicast (2000::/3)';
  if ((top16 & 0xfe00) === 0xfc00) return 'Unique Local (fc00::/7)';
  if ((top16 & 0xffc0) === 0xfe80) return 'Link-Local (fe80::/10)';
  if ((top16 & 0xff00) === 0xff00) return 'Multicast (ff00::/8)';
  return 'Other';
}

export function calcIpv6(value: bigint, prefix: number): Ipv6Info {
  const hostBits = 128 - prefix;
  const mask = prefix === 0 ? 0n : ((1n << 128n) - 1n) ^ ((1n << BigInt(hostBits)) - 1n);
  const network = value & mask;
  const total = 1n << BigInt(hostBits);
  return {
    full: ipv6ToFull(value),
    compressed: ipv6Compress(value),
    prefix,
    network: ipv6ToFull(network),
    networkCompressed: ipv6Compress(network),
    hostBits,
    totalHosts: total.toLocaleString('en-US'),
    type: ipv6Type(value),
  };
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}
