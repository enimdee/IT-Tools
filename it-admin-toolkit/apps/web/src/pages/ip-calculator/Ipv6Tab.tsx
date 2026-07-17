import { useMemo, useState } from 'react';
import { parseIpv6, calcIpv6 } from '@/lib/ip';
import { CopyButton } from '@/components/ui/CopyButton';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-1.5 last:border-0 dark:border-slate-800/60 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="flex items-center gap-1">
        <span className="break-all font-mono text-sm">{value}</span>
        <CopyButton value={value} label={label} />
      </span>
    </div>
  );
}

export function Ipv6Tab() {
  const [input, setInput] = useState('2001:db8:85a3::8a2e:370:7334/64');

  const result = useMemo(() => {
    const trimmed = input.trim();
    const m = trimmed.match(/^(.+?)(?:\/(\d{1,3}))?$/);
    if (!m) return { error: 'รูปแบบไม่ถูกต้อง' };
    const addr = parseIpv6(m[1]);
    if (addr === null) return { error: 'IPv6 address ไม่ถูกต้อง เช่น 2001:db8::1/64' };
    const prefix = m[2] !== undefined ? Number(m[2]) : 64;
    if (prefix > 128) return { error: 'Prefix ต้องอยู่ระหว่าง 0–128' };
    return { info: calcIpv6(addr, prefix) };
  }, [input]);

  const info = 'info' in result ? result.info : null;

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <label className="mb-1 block text-xs font-medium text-slate-500">IPv6 Address / Prefix</label>
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="2001:db8::1/64" spellCheck={false} />
        {'error' in result && result.error && <p className="mt-2 text-sm text-red-500">{result.error}</p>}
      </div>

      {info && (
        <div className="card p-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">ผลลัพธ์</h2>
          <Row label="Full form" value={info.full} />
          <Row label="Compressed" value={info.compressed} />
          <Row label="Network" value={`${info.networkCompressed}/${info.prefix}`} />
          <Row label="Network (full)" value={info.network} />
          <Row label="Host bits" value={String(info.hostBits)} />
          <Row label="จำนวน addresses ใน subnet" value={info.totalHosts} />
          <Row label="Address type" value={info.type} />
        </div>
      )}

      <div className="card p-4 text-sm text-slate-500">
        <p className="mb-1 font-medium text-slate-600 dark:text-slate-400">Quick reference</p>
        <ul className="list-inside list-disc space-y-0.5">
          <li><span className="font-mono text-cyan-600 dark:text-cyan-400">/64</span> — ขนาดมาตรฐานของ LAN segment (SLAAC ต้องใช้)</li>
          <li><span className="font-mono text-cyan-600 dark:text-cyan-400">/48</span> — ที่ ISP มักแจกให้ 1 site (65,536 × /64)</li>
          <li><span className="font-mono text-cyan-600 dark:text-cyan-400">fe80::/10</span> — link-local, <span className="font-mono">fc00::/7</span> — unique local (เทียบ private IPv4)</li>
        </ul>
      </div>
    </div>
  );
}
