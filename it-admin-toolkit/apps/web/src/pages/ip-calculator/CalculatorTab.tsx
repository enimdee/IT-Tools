import { useMemo, useState } from 'react';
import {
  parseIpv4, ipv4ToString, prefixFromMask, calcSubnet, toBinaryOctets, formatNumber,
} from '@/lib/ip';
import { CopyButton } from '@/components/ui/CopyButton';
import { cn } from '@/lib/utils';

function Row({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-slate-100 py-1.5 last:border-0 dark:border-slate-800/60">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="flex items-center gap-1">
        <span className={cn('text-sm', mono && 'font-mono')}>{value}</span>
        <CopyButton value={value} label={label} />
      </span>
    </div>
  );
}

/** binary octets พร้อม highlight network bits (cyan) vs host bits (amber) */
function BinaryRow({ label, octets, prefix }: { label: string; octets: string[]; prefix?: number }) {
  let bitIndex = 0;
  return (
    <div className="flex flex-col gap-0.5 py-1.5 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm text-slate-500">{label}</span>
      <div className="flex items-center gap-1">
        <span className="font-mono text-[13px] tracking-tight">
          {octets.map((oct, i) => (
            <span key={i}>
              {oct.split('').map((bit, j) => {
                const isNetwork = prefix !== undefined && bitIndex++ < prefix;
                return (
                  <span
                    key={j}
                    className={
                      prefix === undefined
                        ? 'text-slate-400 dark:text-slate-500'
                        : isNetwork
                          ? 'text-cyan-500 dark:text-cyan-400'
                          : 'text-amber-600 dark:text-amber-400'
                    }
                  >
                    {bit}
                  </span>
                );
              })}
              {i < 3 && <span className="text-slate-400 dark:text-slate-600">.</span>}
            </span>
          ))}
        </span>
        <CopyButton value={octets.join('.')} label={label} />
      </div>
    </div>
  );
}

export function CalculatorTab() {
  const [ipInput, setIpInput] = useState('192.168.1.10');
  const [maskInput, setMaskInput] = useState('24');

  const result = useMemo(() => {
    let ipStr = ipInput.trim();
    let maskStr = maskInput.trim();

    // รองรับกรอก "192.168.1.10/24" ในช่อง IP เลย
    const slash = ipStr.match(/^(.+)\/(\d{1,2})$/);
    if (slash) {
      ipStr = slash[1];
      maskStr = slash[2];
    }

    const ip = parseIpv4(ipStr);
    if (ip === null) return { error: 'IP address ไม่ถูกต้อง' };

    let prefix: number | null = null;
    if (/^\d{1,2}$/.test(maskStr)) {
      const p = Number(maskStr);
      if (p <= 32) prefix = p;
    } else if (maskStr.startsWith('/')) {
      const p = Number(maskStr.slice(1));
      if (!Number.isNaN(p) && p <= 32) prefix = p;
    } else {
      prefix = prefixFromMask(maskStr);
    }
    if (prefix === null) return { error: 'Prefix หรือ subnet mask ไม่ถูกต้อง (เช่น 24, /24 หรือ 255.255.255.0)' };

    return { info: calcSubnet(ip, prefix) };
  }, [ipInput, maskInput]);

  const info = 'info' in result ? result.info : null;

  return (
    <div className="space-y-4">
      {/* Input */}
      <div className="card p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">IP Address (หรือ CIDR เช่น 10.0.0.5/22)</label>
            <input className="input" value={ipInput} onChange={(e) => setIpInput(e.target.value)} placeholder="192.168.1.10" spellCheck={false} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Prefix / Subnet Mask</label>
            <input className="input" value={maskInput} onChange={(e) => setMaskInput(e.target.value)} placeholder="24 หรือ 255.255.255.0" spellCheck={false} />
          </div>
        </div>
        {'error' in result && result.error && (
          <p className="mt-2 text-sm text-red-500">{result.error}</p>
        )}
      </div>

      {info && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Addresses */}
            <div className="card p-4">
              <h2 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">Addresses</h2>
              <Row label="Network" value={`${ipv4ToString(info.network)}/${info.prefix}`} />
              <Row label="Broadcast" value={ipv4ToString(info.broadcast)} />
              <Row label="First usable host" value={ipv4ToString(info.firstHost)} />
              <Row label="Last usable host" value={ipv4ToString(info.lastHost)} />
              <Row label="Host range" value={`${ipv4ToString(info.firstHost)} – ${ipv4ToString(info.lastHost)}`} />
            </div>

            {/* Masks & counts */}
            <div className="card p-4">
              <h2 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">Mask & Hosts</h2>
              <Row label="Subnet mask" value={ipv4ToString(info.mask)} />
              <Row label="Wildcard mask" value={ipv4ToString(info.wildcard)} />
              <Row label="Total addresses" value={formatNumber(info.totalHosts)} />
              <Row label="Usable hosts" value={formatNumber(info.usableHosts)} />
              <Row
                label="Class / Type"
                mono={false}
                value={`Class ${info.ipClass} · ${info.special ?? (info.isPrivate ? 'Private (RFC1918)' : 'Public')}`}
              />
            </div>
          </div>

          {/* Binary */}
          <div className="card p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Binary</h2>
              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-cyan-400" />network bits</span>
                <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-400" />host bits</span>
              </div>
            </div>
            <BinaryRow label={`IP (${ipv4ToString(info.ip)})`} octets={toBinaryOctets(info.ip)} prefix={info.prefix} />
            <BinaryRow label={`Mask (/${info.prefix})`} octets={toBinaryOctets(info.mask)} prefix={info.prefix} />
            <BinaryRow label="Network" octets={toBinaryOctets(info.network)} prefix={info.prefix} />
            <BinaryRow label="Broadcast" octets={toBinaryOctets(info.broadcast)} prefix={info.prefix} />
          </div>
        </>
      )}
    </div>
  );
}
