import { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { CopyButton } from '@/components/ui/CopyButton';

export function WhoisTab() {
  const [domain, setDomain] = useState('google.com');
  const [raw, setRaw] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lookup = async () => {
    const d = domain.trim().toLowerCase();
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(d)) return toast.error('domain ไม่ถูกต้อง');
    setLoading(true);
    setRaw(null);
    try {
      const r = await api<{ raw: string }>(`/api/netutils/whois?domain=${encodeURIComponent(d)}`);
      setRaw(r.raw);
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
            <label className="mb-1 block text-xs font-medium text-slate-500">Domain</label>
            <input className="input" value={domain} onChange={(e) => setDomain(e.target.value)} spellCheck={false} onKeyDown={(e) => e.key === 'Enter' && lookup()} />
          </div>
          <button onClick={lookup} disabled={loading} className="btn-primary gap-1.5">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} lookup
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">ต้องมีคำสั่ง whois บน server (Linux/Docker image มีให้แล้ว)</p>
      </div>

      {raw && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">WHOIS: {domain}</h2>
            <CopyButton value={raw} label="WHOIS" />
          </div>
          <pre className="max-h-[28rem] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-600 dark:text-slate-400">{raw}</pre>
        </div>
      )}
    </div>
  );
}
