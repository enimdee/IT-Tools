import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { api } from '@/lib/api';

interface HistItem {
  id: string;
  range: string;
  startedAt: string;
  aliveCount: number;
}

interface CompareResult {
  appeared: { ip: string; hostname: string | null; mac: string | null }[];
  disappeared: { ip: string; hostname: string | null; mac: string | null }[];
}

export function ScanHistoryPanel({ onClose }: { onClose: () => void }) {
  const [items, setItems] = useState<HistItem[]>([]);
  const [oldId, setOldId] = useState('');
  const [newId, setNewId] = useState('');
  const [compare, setCompare] = useState<CompareResult | null>(null);

  useEffect(() => {
    api<HistItem[]>('/api/scan/history').then(setItems).catch(() => {});
  }, []);

  const doCompare = async () => {
    if (!oldId || !newId || oldId === newId) return;
    try {
      setCompare(await api<CompareResult>(`/api/scan/compare/${oldId}/${newId}`));
    } catch { /* ignore */ }
  };

  return (
    <div className="card mb-4 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Scan History ({items.length})</h2>
        <button onClick={onClose} className="btn-ghost h-7 w-7 p-0"><X className="h-4 w-4" /></button>
      </div>

      {items.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-500">ยังไม่มีประวัติ — สแกนก่อนอย่างน้อย 1 ครั้ง</p>
      ) : (
        <>
          <div className="mb-3 max-h-40 overflow-y-auto rounded border border-slate-200 dark:border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 dark:bg-slate-900">
                <tr>
                  <th className="px-3 py-1.5 font-medium">เวลา</th>
                  <th className="px-3 py-1.5 font-medium">Range</th>
                  <th className="px-3 py-1.5 text-right font-medium">Online</th>
                  <th className="px-3 py-1.5 text-center font-medium">เก่า</th>
                  <th className="px-3 py-1.5 text-center font-medium">ใหม่</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-t border-slate-100 dark:border-slate-800/60">
                    <td className="px-3 py-1.5 text-slate-500">{new Date(it.startedAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}</td>
                    <td className="px-3 py-1.5 font-mono text-cyan-600 dark:text-cyan-400">{it.range}</td>
                    <td className="px-3 py-1.5 text-right font-mono">{it.aliveCount}</td>
                    <td className="px-3 py-1.5 text-center"><input type="radio" name="old" checked={oldId === it.id} onChange={() => setOldId(it.id)} className="accent-cyan-500" /></td>
                    <td className="px-3 py-1.5 text-center"><input type="radio" name="new" checked={newId === it.id} onChange={() => setNewId(it.id)} className="accent-cyan-500" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={doCompare} disabled={!oldId || !newId || oldId === newId} className="btn-primary gap-1.5 text-xs">
            เปรียบเทียบ <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {compare && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded border border-green-500/30 p-2">
                <h3 className="mb-1 text-xs font-semibold text-green-500">device ใหม่ที่โผล่มา ({compare.appeared.length})</h3>
                <div className="space-y-0.5 font-mono text-xs">
                  {compare.appeared.length === 0 ? <span className="text-slate-500">—</span> :
                    compare.appeared.map((d) => <div key={d.ip}>{d.ip} {d.hostname && <span className="text-slate-500">{d.hostname}</span>}</div>)}
                </div>
              </div>
              <div className="rounded border border-red-500/30 p-2">
                <h3 className="mb-1 text-xs font-semibold text-red-500">device ที่หายไป ({compare.disappeared.length})</h3>
                <div className="space-y-0.5 font-mono text-xs">
                  {compare.disappeared.length === 0 ? <span className="text-slate-500">—</span> :
                    compare.disappeared.map((d) => <div key={d.ip}>{d.ip} {d.hostname && <span className="text-slate-500">{d.hostname}</span>}</div>)}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
