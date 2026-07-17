import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Globe, Server, Wifi, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { CopyButton } from '@/components/ui/CopyButton';
import { cn } from '@/lib/utils';

interface Iface {
  name: string;
  ipv4: string | null;
  netmask: string | null;
  ipv6: string | null;
  mac: string | null;
  internal: boolean;
  cidr: string | null;
}

interface NetConfig {
  hostname: string;
  platform: string;
  interfaces: Iface[];
  gateway: string | null;
  dnsServers: string[];
  uptime: number;
}

function Field({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex items-center justify-between gap-2 border-b border-slate-100 py-1 last:border-0 dark:border-slate-800/60">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="flex items-center gap-1">
        <span className="font-mono text-xs">{value}</span>
        <CopyButton value={value} label={label} />
      </span>
    </div>
  );
}

export default function NetconfigPage() {
  const [data, setData] = useState<NetConfig | null>(null);
  const [publicIp, setPublicIp] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setData(await api<NetConfig>('/api/netconfig'));
      api<{ ip: string }>('/api/netconfig/public-ip').then((r) => setPublicIp(r.ip)).catch(() => setPublicIp(null));
    } catch (e) {
      setError((e as Error).message + ' — ตรวจสอบว่า API server รันอยู่');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const external = data?.interfaces.filter((i) => !i.internal && i.ipv4) ?? [];
  const internal = data?.interfaces.filter((i) => i.internal || !i.ipv4) ?? [];

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <div>
          <h1 className="text-lg font-semibold">IP Config</h1>
          <p className="text-sm text-slate-500">ข้อมูล network ของ server ที่รัน toolkit นี้</p>
        </div>
        <button onClick={load} className="btn-ghost ml-auto gap-1.5 border border-slate-300 text-xs dark:border-slate-700" disabled={loading}>
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} /> Refresh
        </button>
      </div>

      {loading && !data && <div className="flex items-center justify-center gap-2 py-16 text-slate-500"><Loader2 className="h-5 w-5 animate-spin" /> กำลังโหลด…</div>}
      {error && <div className="card border-red-500/30 p-4 text-sm text-red-400">{error}</div>}

      {data && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-4">
              <div className="mb-1 flex items-center gap-2 text-xs text-slate-500"><Server className="h-3.5 w-3.5" /> Host</div>
              <div className="font-mono text-sm">{data.hostname}</div>
              <div className="mt-0.5 text-xs text-slate-500">{data.platform}</div>
            </div>
            <div className="card p-4">
              <div className="mb-1 flex items-center gap-2 text-xs text-slate-500"><Wifi className="h-3.5 w-3.5" /> Default Gateway</div>
              <div className="flex items-center gap-1 font-mono text-sm">
                {data.gateway ?? '—'}
                {data.gateway && <CopyButton value={data.gateway} label="gateway" />}
              </div>
            </div>
            <div className="card p-4">
              <div className="mb-1 flex items-center gap-2 text-xs text-slate-500"><Globe className="h-3.5 w-3.5" /> Public IP</div>
              <div className="flex items-center gap-1 font-mono text-sm">
                {publicIp ?? <span className="text-slate-500">ไม่มี internet</span>}
                {publicIp && <CopyButton value={publicIp} label="public IP" />}
              </div>
            </div>
          </div>

          {/* DNS */}
          <div className="card p-4">
            <h2 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">DNS Servers</h2>
            <div className="flex flex-wrap gap-2">
              {data.dnsServers.map((s) => (
                <span key={s} className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 font-mono text-xs dark:bg-slate-800">
                  {s}<CopyButton value={s} />
                </span>
              ))}
            </div>
          </div>

          {/* Interfaces */}
          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Active Interfaces</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {external.map((i) => (
                <div key={i.name} className="card p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-green-500" />
                    <span className="font-mono text-sm font-semibold">{i.name}</span>
                  </div>
                  <Field label="IPv4" value={i.ipv4} />
                  <Field label="CIDR" value={i.cidr} />
                  <Field label="Netmask" value={i.netmask} />
                  <Field label="MAC" value={i.mac} />
                  <Field label="IPv6" value={i.ipv6} />
                </div>
              ))}
            </div>
            {internal.length > 0 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-xs text-slate-500">แสดง internal/inactive interfaces ({internal.length})</summary>
                <div className="mt-2 grid gap-3 md:grid-cols-2">
                  {internal.map((i) => (
                    <div key={i.name} className="card p-4 opacity-70">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-slate-500" />
                        <span className="font-mono text-sm font-semibold">{i.name}</span>
                      </div>
                      <Field label="IPv4" value={i.ipv4} />
                      <Field label="MAC" value={i.mac} />
                      <Field label="IPv6" value={i.ipv6} />
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
