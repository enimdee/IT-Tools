import { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { CopyButton } from '@/components/ui/CopyButton';
import { isValidHostInput } from './helpers';

const TYPES = ['A', 'AAAA', 'MX', 'TXT', 'CNAME', 'NS', 'PTR'];

export function DnsTab() {
  const [host, setHost] = useState('google.com');
  const [type, setType] = useState('A');
  const [records, setRecords] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);

  const lookup = async () => {
    if (type !== 'PTR' && !isValidHostInput(host)) return;
    setLoading(true);
    setRecords(null);
    try {
      const r = await api<{ records: string[] }>(`/api/netutils/dns?host=${encodeURIComponent(host)}&type=${type}`);
      setRecords(r.records);
      if (r.records.length === 0) toast.info('ไม่พบ record');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500">Domain / IP (สำหรับ PTR)</label>
            <input className="input" value={host} onChange={(e) => setHost(e.target.value)} spellCheck={false} onKeyDown={(e) => e.key === 'Enter' && lookup()} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Type</label>
            <select className="input w-28" value={type} onChange={(e) => setType(e.target.value)}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <button onClick={lookup} disabled={loading} className="btn-primary gap-1.5">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} lookup
          </button>
        </div>
      </div>

      {records && records.length > 0 && (
        <div className="card p-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">{type} records ({records.length})</h2>
          <div className="space-y-1">
            {records.map((r, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded bg-slate-50 px-3 py-1.5 font-mono text-sm dark:bg-slate-800/50">
                <span className="break-all">{r}</span>
                <CopyButton value={r} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
