import { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '@/lib/api';
import { isValidHostInput } from './helpers';

interface Point { seq: number; rtt: number | null }

export function PingTab() {
  const [host, setHost] = useState('8.8.8.8');
  const [running, setRunning] = useState(false);
  const [points, setPoints] = useState<Point[]>([]);
  const [stats, setStats] = useState({ sent: 0, lost: 0 });
  const seqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const runningRef = useRef(false);

  const tick = async () => {
    if (!runningRef.current) return;
    try {
      const r = await api<{ alive: boolean; rttMs: number | null }>(`/api/netutils/ping?host=${encodeURIComponent(host)}`);
      const seq = ++seqRef.current;
      setPoints((p) => [...p.slice(-59), { seq, rtt: r.alive ? r.rttMs ?? 0 : null }]);
      setStats((s) => ({ sent: s.sent + 1, lost: s.lost + (r.alive ? 0 : 1) }));
    } catch {
      setStats((s) => ({ sent: s.sent + 1, lost: s.lost + 1 }));
      setPoints((p) => [...p.slice(-59), { seq: ++seqRef.current, rtt: null }]);
    }
    if (runningRef.current) timerRef.current = setTimeout(tick, 1000);
  };

  const start = () => {
    if (!isValidHostInput(host)) return;
    setPoints([]);
    setStats({ sent: 0, lost: 0 });
    seqRef.current = 0;
    runningRef.current = true;
    setRunning(true);
    tick();
  };

  const stop = () => {
    runningRef.current = false;
    setRunning(false);
    clearTimeout(timerRef.current);
  };

  useEffect(() => () => { runningRef.current = false; clearTimeout(timerRef.current); }, []);

  const validRtts = points.filter((p) => p.rtt != null).map((p) => p.rtt!) as number[];
  const avg = validRtts.length ? (validRtts.reduce((a, b) => a + b, 0) / validRtts.length).toFixed(1) : '—';
  const min = validRtts.length ? Math.min(...validRtts).toFixed(1) : '—';
  const max = validRtts.length ? Math.max(...validRtts).toFixed(1) : '—';
  const lossPct = stats.sent ? ((stats.lost / stats.sent) * 100).toFixed(0) : '0';

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500">Host / IP</label>
            <input className="input" value={host} onChange={(e) => setHost(e.target.value)} disabled={running} spellCheck={false} onKeyDown={(e) => e.key === 'Enter' && !running && start()} />
          </div>
          {!running ? (
            <button onClick={start} className="btn-primary gap-1.5"><Play className="h-4 w-4" /> เริ่ม ping</button>
          ) : (
            <button onClick={stop} className="btn gap-1.5 bg-red-600 text-white hover:bg-red-500"><Square className="h-4 w-4" /> หยุด</button>
          )}
        </div>
      </div>

      {points.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['ส่ง', stats.sent], ['loss', `${lossPct}%`], ['avg', `${avg} ms`], ['min/max', `${min}/${max}`]].map(([k, v]) => (
              <div key={k} className="card p-3">
                <div className="text-xs text-slate-500">{k}</div>
                <div className="font-mono text-lg">{v}</div>
              </div>
            ))}
          </div>
          <div className="card p-4">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={points}>
                  <XAxis dataKey="seq" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} unit="ms" width={44} />
                  <Tooltip
                    contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: '#94a3b8' }}
                    formatter={(v) => [v == null ? 'timeout' : `${v} ms`, 'RTT']}
                  />
                  <Line type="monotone" dataKey="rtt" stroke="#22d3ee" strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
