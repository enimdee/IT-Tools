import { useMemo, useState } from 'react';
import { parseCidrInput, calcSubnet, splitSubnet, ipv4ToString, formatNumber } from '@/lib/ip';
import { CopyButton } from '@/components/ui/CopyButton';
import { copyToClipboard } from '@/lib/utils';
import { Download } from 'lucide-react';

export function SplitterTab() {
  const [cidrInput, setCidrInput] = useState('192.168.1.0/24');
  const [newPrefix, setNewPrefix] = useState(26);

  const result = useMemo(() => {
    const parsed = parseCidrInput(cidrInput);
    if (!parsed) return { error: 'CIDR ไม่ถูกต้อง เช่น 192.168.1.0/24' };
    const info = calcSubnet(parsed.ip, parsed.prefix);
    if (newPrefix <= parsed.prefix) return { error: `Prefix ใหม่ต้องมากกว่า /${parsed.prefix}`, base: info };
    const total = 2 ** (newPrefix - parsed.prefix);
    const subnets = splitSubnet(info.network, parsed.prefix, newPrefix, 1024);
    return { base: info, subnets, total, truncated: total > 1024 };
  }, [cidrInput, newPrefix]);

  const exportCsv = () => {
    if (!('subnets' in result) || !result.subnets) return;
    const rows = [
      'subnet,first_host,last_host,broadcast,usable_hosts',
      ...result.subnets.map((s) =>
        `${ipv4ToString(s.network)}/${s.prefix},${ipv4ToString(s.firstHost)},${ipv4ToString(s.lastHost)},${ipv4ToString(s.broadcast)},${s.usableHosts}`
      ),
    ].join('\n');
    copyToClipboard(rows, 'ตาราง subnet (CSV)');
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Network (CIDR)</label>
            <input className="input" value={cidrInput} onChange={(e) => setCidrInput(e.target.value)} spellCheck={false} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">แบ่งเป็น prefix</label>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm text-slate-500">/</span>
              <input
                type="number" min={1} max={32}
                className="input" value={newPrefix}
                onChange={(e) => setNewPrefix(Number(e.target.value))}
              />
            </div>
          </div>
        </div>
        {'error' in result && result.error && <p className="mt-2 text-sm text-red-500">{result.error}</p>}
        {'total' in result && result.total !== undefined && (
          <p className="mt-2 text-sm text-slate-500">
            ได้ <span className="font-mono text-cyan-500">{formatNumber(result.total)}</span> subnets ×{' '}
            <span className="font-mono text-cyan-500">{formatNumber(result.subnets![0]?.usableHosts ?? 0)}</span> usable hosts
            {result.truncated && <span className="ml-2 text-amber-500">(แสดง 1,024 รายการแรก)</span>}
          </p>
        )}
      </div>

      {'subnets' in result && result.subnets && result.subnets.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Subnets</h2>
            <button onClick={exportCsv} className="btn-ghost h-7 gap-1.5 px-2 text-xs">
              <Download className="h-3.5 w-3.5" /> Copy CSV
            </button>
          </div>
          <div className="max-h-[28rem] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 text-left text-xs text-slate-500 dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-2 font-medium">#</th>
                  <th className="px-4 py-2 font-medium">Subnet</th>
                  <th className="px-4 py-2 font-medium">Host range</th>
                  <th className="px-4 py-2 font-medium">Broadcast</th>
                  <th className="px-4 py-2 text-right font-medium">Usable</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody className="font-mono">
                {result.subnets.map((s, i) => (
                  <tr key={s.network} className="border-t border-slate-100 hover:bg-slate-50 dark:border-slate-800/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-1.5 text-slate-400">{i + 1}</td>
                    <td className="px-4 py-1.5 text-cyan-600 dark:text-cyan-400">{ipv4ToString(s.network)}/{s.prefix}</td>
                    <td className="px-4 py-1.5">{ipv4ToString(s.firstHost)} – {ipv4ToString(s.lastHost)}</td>
                    <td className="px-4 py-1.5 text-slate-500">{ipv4ToString(s.broadcast)}</td>
                    <td className="px-4 py-1.5 text-right">{formatNumber(s.usableHosts)}</td>
                    <td className="px-2 py-1.5">
                      <CopyButton value={`${ipv4ToString(s.network)}/${s.prefix}`} label="subnet" />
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
