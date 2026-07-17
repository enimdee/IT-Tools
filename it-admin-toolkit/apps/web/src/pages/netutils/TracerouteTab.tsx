import { useRef, useState } from 'react';
import { Play, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { readSse, isValidHostInput } from './helpers';

interface Hop { hop: number; ip: string | null; rttMs: number | null }

export function TracerouteTab() {
  const [host, setHost] = useState('1.1.1.1');
  const [running, setRunning] = useState(false);
  const [hops, setHops] = useState<Hop[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const start = async () => {
    if (!isValidHostInput(host)) return;
    setHops([]);
    setRunning(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      await readSse(`/api/netutils/traceroute?host=${encodeURIComponent(host)}`, {
        hop: (h: Hop) => setHops((prev) => [...prev, h]),
        error: (e: { message: string }) => toast.error(e.message),
        done: () => {},
      }, ctrl.signal);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error((e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500">Host / IP ปลายทาง</label>
            <input className="input" value={host} onChange={(e) => setHost(e.target.value)} disabled={running} spellCheck={false} onKeyDown={(e) => e.key === 'Enter' && !running && start()} />
          </div>
          <button onClick={start} disabled={running} className="btn-primary gap-1.5">
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} trace
          </button>
        </div>
      </div>

      {hops.length > 0 && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 dark:bg-slate-900">
              <tr>
                <th className="px-4 py-2 font-medium">Hop</th>
                <th className="px-4 py-2 font-medium">IP</th>
                <th className="px-4 py-2 text-right font-medium">RTT</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {hops.map((h, i) => (
                <tr key={i} className="border-t border-slate-100 dark:border-slate-800/60">
                  <td className="px-4 py-1.5 text-slate-400">{h.hop}</td>
                  <td className="px-4 py-1.5 text-cyan-600 dark:text-cyan-400">{h.ip ?? <span className="text-slate-500">* * * (timeout)</span>}</td>
                  <td className="px-4 py-1.5 text-right text-slate-500">{h.rttMs != null ? `${h.rttMs} ms` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {running && hops.length === 0 && <div className="flex items-center justify-center gap-2 py-8 text-slate-500"><Loader2 className="h-5 w-5 animate-spin" /> กำลัง trace…</div>}
    </div>
  );
}
