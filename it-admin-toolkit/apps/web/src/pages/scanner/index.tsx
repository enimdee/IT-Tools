import { useMemo, useRef, useState } from 'react';
import { Play, Square, Download, Loader2, Radar, History } from 'lucide-react';
import { toast } from 'sonner';
import { CopyButton } from '@/components/ui/CopyButton';
import { copyToClipboard, cn } from '@/lib/utils';
import { ScanHistoryPanel } from './ScanHistory';

interface ScanRow {
  ip: string;
  alive: boolean;
  hostname: string | null;
  mac: string | null;
  vendor: string | null;
  rttMs: number | null;
  openPorts: number[];
  label: string | null;
}

export default function ScannerPage() {
  const [cidr, setCidr] = useState('192.168.1.0/24');
  const [checkPorts, setCheckPorts] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [filterOnline, setFilterOnline] = useState(true);
  const [filterNamed, setFilterNamed] = useState(false);
  const [vendorFilter, setVendorFilter] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const startScan = async () => {
    setRows([]);
    setProgress({ done: 0, total: 0 });
    setScanning(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cidr, checkPorts }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(err.error);
      }
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() ?? '';
        for (const chunk of chunks) {
          const eventMatch = chunk.match(/event: (\w+)/);
          const dataMatch = chunk.match(/data: (.+)/);
          if (!eventMatch || !dataMatch) continue;
          const event = eventMatch[1];
          const data = JSON.parse(dataMatch[1]);
          if (event === 'start') setProgress({ done: 0, total: data.total });
          else if (event === 'host') setRows((r) => [...r, data]);
          else if (event === 'progress') setProgress({ done: data.done, total: data.total });
          else if (event === 'done') toast.success(`สแกนเสร็จ — พบ ${data.aliveCount} เครื่อง online`);
        }
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error((e as Error).message);
    } finally {
      setScanning(false);
      abortRef.current = null;
    }
  };

  const stopScan = () => {
    abortRef.current?.abort();
    setScanning(false);
    toast.info('หยุดสแกนแล้ว');
  };

  const saveLabel = async (mac: string, label: string) => {
    try {
      await fetch(`/api/scan/labels/${mac}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label }),
      });
      setRows((r) => r.map((row) => (row.mac === mac ? { ...row, label: label || null } : row)));
    } catch { toast.error('บันทึก label ไม่สำเร็จ'); }
  };

  const vendors = useMemo(() => [...new Set(rows.map((r) => r.vendor).filter(Boolean))].sort() as string[], [rows]);

  const filtered = useMemo(
    () => rows.filter((r) => {
      if (filterOnline && !r.alive) return false;
      if (filterNamed && !r.hostname) return false;
      if (vendorFilter && r.vendor !== vendorFilter) return false;
      return true;
    }).sort((a, b) => a.ip.localeCompare(b.ip, undefined, { numeric: true })),
    [rows, filterOnline, filterNamed, vendorFilter]
  );

  const exportData = (format: 'csv' | 'json') => {
    if (format === 'json') {
      copyToClipboard(JSON.stringify(filtered, null, 2), 'ผลสแกน (JSON)');
      return;
    }
    const csv = [
      'label,ip,hostname,mac,vendor,rtt_ms,open_ports',
      ...filtered.map((r) =>
        `"${r.label ?? ''}",${r.ip},${r.hostname ?? ''},${r.mac ?? ''},"${r.vendor ?? ''}",${r.rttMs ?? ''},"${r.openPorts.join(' ')}"`
      ),
    ].join('\n');
    copyToClipboard(csv, 'ผลสแกน (CSV)');
  };

  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <div>
          <h1 className="text-lg font-semibold">IP Scanner</h1>
          <p className="text-sm text-slate-500">ICMP sweep + MAC/vendor + reverse DNS + port check</p>
        </div>
        <button onClick={() => setShowHistory((v) => !v)} className="btn-ghost ml-auto gap-1.5 border border-slate-300 text-xs dark:border-slate-700">
          <History className="h-3.5 w-3.5" /> History
        </button>
      </div>

      {showHistory && <ScanHistoryPanel onClose={() => setShowHistory(false)} />}

      {/* Controls */}
      <div className="card mb-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500">CIDR range หรือ start-end IP</label>
            <input className="input" value={cidr} onChange={(e) => setCidr(e.target.value)} placeholder="192.168.1.0/24" spellCheck={false} disabled={scanning} />
          </div>
          <label className="flex h-9 items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <input type="checkbox" checked={checkPorts} onChange={(e) => setCheckPorts(e.target.checked)} disabled={scanning} className="accent-cyan-500" />
            เช็ค ports
          </label>
          {!scanning ? (
            <button onClick={startScan} className="btn-primary gap-1.5"><Play className="h-4 w-4" /> เริ่มสแกน</button>
          ) : (
            <button onClick={stopScan} className="btn gap-1.5 bg-red-600 text-white hover:bg-red-500"><Square className="h-4 w-4" /> หยุด</button>
          )}
        </div>
        {(scanning || progress.total > 0) && (
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span>{scanning ? 'กำลังสแกน…' : 'เสร็จ'} {progress.done}/{progress.total}</span>
              <span>พบ {rows.length} online</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div className="h-full bg-cyan-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Filters + export */}
      {rows.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
            <input type="checkbox" checked={filterOnline} onChange={(e) => setFilterOnline(e.target.checked)} className="accent-cyan-500" /> online
          </label>
          <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
            <input type="checkbox" checked={filterNamed} onChange={(e) => setFilterNamed(e.target.checked)} className="accent-cyan-500" /> มี hostname
          </label>
          <select className="input h-8 w-40 font-sans" value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)}>
            <option value="">ทุก vendor</option>
            {vendors.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <div className="ml-auto flex gap-2">
            <button onClick={() => exportData('csv')} className="btn-ghost h-8 gap-1.5 border border-slate-300 text-xs dark:border-slate-700"><Download className="h-3.5 w-3.5" /> CSV</button>
            <button onClick={() => exportData('json')} className="btn-ghost h-8 gap-1.5 border border-slate-300 text-xs dark:border-slate-700"><Download className="h-3.5 w-3.5" /> JSON</button>
          </div>
        </div>
      )}

      {/* Results table */}
      {filtered.length > 0 ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 dark:bg-slate-900">
                <tr>
                  <th className="px-3 py-2 font-medium">Label</th>
                  <th className="px-3 py-2 font-medium">IP</th>
                  <th className="px-3 py-2 font-medium">Hostname</th>
                  <th className="px-3 py-2 font-medium">MAC</th>
                  <th className="px-3 py-2 font-medium">Vendor</th>
                  <th className="px-3 py-2 text-right font-medium">RTT</th>
                  <th className="px-3 py-2 font-medium">Open ports</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {filtered.map((r) => (
                  <tr key={r.ip} className="border-t border-slate-100 hover:bg-slate-50 dark:border-slate-800/60 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-1.5">
                      <input
                        className="w-28 rounded border border-transparent bg-transparent px-1 font-sans text-xs hover:border-slate-300 focus:border-cyan-500 focus:outline-none dark:hover:border-slate-700"
                        defaultValue={r.label ?? ''}
                        placeholder={r.mac ? '+ label' : '—'}
                        disabled={!r.mac}
                        onBlur={(e) => { if (r.mac && e.target.value !== (r.label ?? '')) saveLabel(r.mac, e.target.value); }}
                      />
                    </td>
                    <td className="px-3 py-1.5 text-cyan-600 dark:text-cyan-400">
                      <span className="inline-flex items-center gap-1">{r.ip}<CopyButton value={r.ip} /></span>
                    </td>
                    <td className="px-3 py-1.5 text-slate-600 dark:text-slate-400">{r.hostname ?? <span className="text-slate-400 dark:text-slate-600">—</span>}</td>
                    <td className="px-3 py-1.5 text-slate-500">{r.mac ?? <span className="text-slate-400 dark:text-slate-600">—</span>}</td>
                    <td className="px-3 py-1.5 font-sans text-slate-600 dark:text-slate-400">{r.vendor ?? ''}</td>
                    <td className="px-3 py-1.5 text-right text-slate-500">{r.rttMs != null ? `${r.rttMs} ms` : ''}</td>
                    <td className="px-3 py-1.5">
                      <div className="flex flex-wrap gap-1">
                        {r.openPorts.map((p) => (
                          <span key={p} className="rounded bg-green-500/10 px-1 text-[10px] text-green-500">{p}</span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        !scanning && rows.length === 0 && (
          <div className="flex flex-col items-center py-16 text-center text-slate-500">
            <Radar className="mb-3 h-10 w-10 text-slate-600" />
            <p className="text-sm">ใส่ range แล้วกด "เริ่มสแกน"</p>
            <p className="mt-1 text-xs">อนุญาตเฉพาะ private IP (RFC1918) — ตั้ง ALLOW_PUBLIC_SCAN=true เพื่อเปิด public</p>
          </div>
        )
      )}
      {scanning && filtered.length === 0 && (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" /> กำลังค้นหา host…
        </div>
      )}
    </div>
  );
}
