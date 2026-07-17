import { useState } from 'react';
import { Radar, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { isValidHostInput } from './helpers';

const PRESETS: Record<string, number[]> = {
  'Common': [21, 22, 23, 25, 53, 80, 110, 135, 139, 143, 443, 445, 3389, 8080],
  'Web': [80, 443, 8080, 8443, 8000, 3000],
  'Windows': [135, 139, 445, 3389, 5985, 5986],
  'Printer': [515, 631, 9100, 9101, 9102],
};

const SERVICE: Record<number, string> = {
  21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 80: 'HTTP', 110: 'POP3',
  135: 'RPC', 139: 'NetBIOS', 143: 'IMAP', 443: 'HTTPS', 445: 'SMB', 515: 'LPD',
  631: 'IPP', 3389: 'RDP', 5985: 'WinRM', 8080: 'HTTP-alt', 9100: 'JetDirect',
};

export function PortScanTab() {
  const [host, setHost] = useState('192.168.1.1');
  const [mode, setMode] = useState<'preset' | 'range'>('preset');
  const [preset, setPreset] = useState('Common');
  const [startPort, setStartPort] = useState(1);
  const [endPort, setEndPort] = useState(1024);
  const [result, setResult] = useState<{ open: number[]; scanned: number } | null>(null);
  const [loading, setLoading] = useState(false);

  const scan = async () => {
    if (!isValidHostInput(host)) return;
    setLoading(true);
    setResult(null);
    try {
      const body = mode === 'preset'
        ? { host, ports: PRESETS[preset] }
        : { host, startPort, endPort };
      const r = await api<{ open: number[]; scanned: number }>('/api/netutils/portscan', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setResult(r);
      toast.success(`สแกน ${r.scanned} ports — เปิด ${r.open.length}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="mb-3">
          <label className="mb-1 block text-xs font-medium text-slate-500">Host / IP</label>
          <input className="input" value={host} onChange={(e) => setHost(e.target.value)} spellCheck={false} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">โหมด</label>
            <select className="input w-32" value={mode} onChange={(e) => setMode(e.target.value as 'preset' | 'range')}>
              <option value="preset">Preset</option>
              <option value="range">ช่วง port</option>
            </select>
          </div>
          {mode === 'preset' ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Preset</label>
              <select className="input w-40 font-sans" value={preset} onChange={(e) => setPreset(e.target.value)}>
                {Object.keys(PRESETS).map((p) => <option key={p} value={p}>{p} ({PRESETS[p].length})</option>)}
              </select>
            </div>
          ) : (
            <>
              <div><label className="mb-1 block text-xs font-medium text-slate-500">จาก</label><input type="number" className="input w-24" value={startPort} onChange={(e) => setStartPort(Number(e.target.value))} /></div>
              <div><label className="mb-1 block text-xs font-medium text-slate-500">ถึง</label><input type="number" className="input w-24" value={endPort} onChange={(e) => setEndPort(Number(e.target.value))} /></div>
            </>
          )}
          <button onClick={scan} disabled={loading} className="btn-primary gap-1.5">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />} scan
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">TCP connect scan · จำกัดช่วง 1024 ports</p>
      </div>

      {result && (
        <div className="card p-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
            Open ports ({result.open.length} จาก {result.scanned} ที่สแกน)
          </h2>
          {result.open.length === 0 ? (
            <p className="text-sm text-slate-500">ไม่พบ port ที่เปิด</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {result.open.map((p) => (
                <span key={p} className="rounded bg-green-500/10 px-2 py-1 font-mono text-sm text-green-500">
                  {p}{SERVICE[p] && <span className="ml-1 text-[10px] opacity-70">{SERVICE[p]}</span>}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
