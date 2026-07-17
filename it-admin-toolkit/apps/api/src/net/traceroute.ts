import { spawn } from 'node:child_process';
import { IS_WINDOWS, isValidHost, NET_TIMEOUT } from './helpers.js';

export interface TraceHop {
  hop: number;
  host: string | null;
  ip: string | null;
  rttMs: number | null;
}

/** stream แต่ละ hop ผ่าน callback */
export function traceroute(
  target: string,
  onHop: (hop: TraceHop) => void,
  maxHops = 30
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!isValidHost(target)) return reject(new Error('hostname/IP ไม่ถูกต้อง'));

    const cmd = IS_WINDOWS ? 'tracert' : 'traceroute';
    const args = IS_WINDOWS
      ? ['-d', '-h', String(maxHops), '-w', '2000', target]  // -d = no DNS
      : ['-n', '-m', String(maxHops), '-w', '2', target];

    let child;
    try {
      child = spawn(cmd, args, { windowsHide: true });
    } catch (e) {
      return reject(new Error(`ไม่พบคำสั่ง ${cmd}`));
    }

    let buffer = '';
    const ipRe = /(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/;
    const timeout = setTimeout(() => { child.kill(); resolve(); }, NET_TIMEOUT * (maxHops + 2));

    const parseLine = (line: string) => {
      // Windows: "  1     1 ms     1 ms     1 ms  192.168.1.1"
      // Linux:   " 1  192.168.1.1  0.123 ms  0.100 ms  0.098 ms"
      const hopMatch = line.match(/^\s*(\d+)\s+/);
      if (!hopMatch) return;
      const hop = Number(hopMatch[1]);
      const ipMatch = line.match(ipRe);
      const rttMatch = line.match(/([\d.]+)\s*ms/);
      const timeout = /\*\s+\*\s+\*/.test(line) || (!ipMatch && line.includes('*'));
      onHop({
        hop,
        host: null,
        ip: ipMatch ? ipMatch[1] : null,
        rttMs: timeout ? null : rttMatch ? parseFloat(rttMatch[1]) : null,
      });
    };

    child.stdout.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) parseLine(line);
    });
    child.stderr.on('data', () => { /* traceroute เขียน progress ลง stderr บ้าง */ });
    child.on('error', (e) => { clearTimeout(timeout); reject(new Error(`traceroute ล้มเหลว: ${e.message}`)); });
    child.on('close', () => {
      clearTimeout(timeout);
      if (buffer.trim()) parseLine(buffer);
      resolve();
    });
  });
}
