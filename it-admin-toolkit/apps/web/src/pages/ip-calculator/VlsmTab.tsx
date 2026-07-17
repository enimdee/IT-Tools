import { useMemo, useState } from 'react';
import { Plus, Trash2, Download } from 'lucide-react';
import { parseCidrInput, calcSubnet, planVlsm, ipv4ToString, formatNumber, type VlsmRequirement } from '@/lib/ip';
import { CopyButton } from '@/components/ui/CopyButton';
import { copyToClipboard } from '@/lib/utils';

export function VlsmTab() {
  const [baseInput, setBaseInput] = useState('192.168.0.0/22');
  const [reqs, setReqs] = useState<VlsmRequirement[]>([
    { name: 'Office LAN', hosts: 200 },
    { name: 'WiFi Guest', hosts: 120 },
    { name: 'Servers', hosts: 30 },
    { name: 'Management', hosts: 10 },
  ]);

  const result = useMemo(() => {
    const parsed = parseCidrInput(baseInput);
    if (!parsed) return { error: 'Base network ไม่ถูกต้อง เช่น 192.168.0.0/22' };
    const info = calcSubnet(parsed.ip, parsed.prefix);
    const { allocations, error } = planVlsm(info.network, parsed.prefix, reqs);
    const used = allocations.reduce((sum, a) => sum + 2 ** (32 - a.prefix), 0);
    return { allocations, planError: error, base: info, used, total: info.totalHosts };
  }, [baseInput, reqs]);

  const update = (i: number, patch: Partial<VlsmRequirement>) =>
    setReqs((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const exportCsv = () => {
    if (!('allocations' in result) || !result.allocations) return;
    const rows = [
      'name,requested_hosts,subnet,mask_bits,first_host,last_host,broadcast,usable_hosts',
      ...result.allocations.map((a) =>
        `${a.name},${a.requestedHosts},${ipv4ToString(a.network)}/${a.prefix},${a.prefix},${ipv4ToString(a.firstHost)},${ipv4ToString(a.lastHost)},${ipv4ToString(a.broadcast)},${a.usableHosts}`
      ),
    ].join('\n');
    copyToClipboard(rows, 'VLSM plan (CSV)');
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="grid gap-3 sm:grid-cols-[280px_1fr]">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Base network (CIDR)</label>
            <input className="input" value={baseInput} onChange={(e) => setBaseInput(e.target.value)} spellCheck={false} />
          </div>
          {'used' in result && result.used !== undefined && (
            <div className="flex items-end pb-1 text-sm text-slate-500">
              ใช้ไป <span className="mx-1.5 font-mono text-cyan-500">{formatNumber(result.used)}</span> /
              <span className="mx-1.5 font-mono">{formatNumber(result.total!)}</span> addresses
            </div>
          )}
        </div>
        {'error' in result && result.error && <p className="mt-2 text-sm text-red-500">{result.error}</p>}
      </div>

      {/* Requirements editor */}
      <div className="card p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Subnets ที่ต้องการ</h2>
        <div className="space-y-2">
          {reqs.map((r, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                className="input flex-1 font-sans"
                value={r.name}
                onChange={(e) => update(i, { name: e.target.value })}
                placeholder={`Subnet ${i + 1}`}
              />
              <input
                type="number" min={1}
                className="input w-28"
                value={r.hosts || ''}
                onChange={(e) => update(i, { hosts: Number(e.target.value) })}
                placeholder="hosts"
              />
              <button
                onClick={() => setReqs((rs) => rs.filter((_, idx) => idx !== i))}
                className="btn-ghost h-9 w-9 shrink-0 p-0 text-red-400 hover:text-red-500"
                title="ลบ"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={() => setReqs((rs) => [...rs, { name: `Subnet ${rs.length + 1}`, hosts: 10 }])}
          className="btn-ghost mt-3 gap-1.5 border border-dashed border-slate-300 text-xs dark:border-slate-700"
        >
          <Plus className="h-3.5 w-3.5" /> เพิ่ม subnet
        </button>
        {'planError' in result && result.planError && (
          <p className="mt-3 text-sm text-red-500">{result.planError}</p>
        )}
      </div>

      {/* Allocation table */}
      {'allocations' in result && result.allocations && result.allocations.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Allocation (เรียงจาก subnet ใหญ่ → เล็ก)
            </h2>
            <button onClick={exportCsv} className="btn-ghost h-7 gap-1.5 px-2 text-xs">
              <Download className="h-3.5 w-3.5" /> Copy CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 text-right font-medium">ขอ</th>
                  <th className="px-4 py-2 font-medium">Subnet</th>
                  <th className="px-4 py-2 font-medium">Host range</th>
                  <th className="px-4 py-2 text-right font-medium">Usable</th>
                  <th className="px-4 py-2 text-right font-medium">เหลือเผื่อ</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {result.allocations.map((a) => (
                  <tr key={a.network} className="border-t border-slate-100 hover:bg-slate-50 dark:border-slate-800/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-1.5">{a.name}</td>
                    <td className="px-4 py-1.5 text-right font-mono text-slate-500">{formatNumber(a.requestedHosts)}</td>
                    <td className="px-4 py-1.5 font-mono text-cyan-600 dark:text-cyan-400">{ipv4ToString(a.network)}/{a.prefix}</td>
                    <td className="px-4 py-1.5 font-mono">{ipv4ToString(a.firstHost)} – {ipv4ToString(a.lastHost)}</td>
                    <td className="px-4 py-1.5 text-right font-mono">{formatNumber(a.usableHosts)}</td>
                    <td className="px-4 py-1.5 text-right font-mono text-slate-500">+{formatNumber(a.usableHosts - a.requestedHosts)}</td>
                    <td className="px-2 py-1.5">
                      <CopyButton value={`${ipv4ToString(a.network)}/${a.prefix}`} label={a.name} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
