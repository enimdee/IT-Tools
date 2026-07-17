import { useState } from 'react';
import { Globe, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface HttpResult {
  url: string;
  status: number | null;
  ok: boolean;
  responseMs: number | null;
  sslExpiryDays: number | null;
  sslValidTo: string | null;
  error: string | null;
}

export function HttpCheckTab() {
  const [url, setUrl] = useState('https://google.com');
  const [result, setResult] = useState<HttpResult | null>(null);
  const [loading, setLoading] = useState(false);

  const check = async () => {
    if (!/^https?:\/\//.test(url.trim())) return toast.error('URL ต้องขึ้นต้นด้วย http:// หรือ https://');
    setLoading(true);
    setResult(null);
    try {
      setResult(await api<HttpResult>(`/api/netutils/httpcheck?url=${encodeURIComponent(url.trim())}`));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const sslColor = result?.sslExpiryDays == null ? '' :
    result.sslExpiryDays < 14 ? 'text-red-500' :
    result.sslExpiryDays < 30 ? 'text-amber-500' : 'text-green-500';

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500">URL</label>
            <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} spellCheck={false} onKeyDown={(e) => e.key === 'Enter' && check()} />
          </div>
          <button onClick={check} disabled={loading} className="btn-primary gap-1.5">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />} เช็ค
          </button>
        </div>
      </div>

      {result && (
        <div className="card p-4">
          <div className="mb-3 flex items-center gap-2">
            {result.ok ? <CheckCircle2 className="h-5 w-5 text-green-500" /> : <XCircle className="h-5 w-5 text-red-500" />}
            <span className="font-mono text-sm">{result.url}</span>
          </div>
          {result.error ? (
            <p className="text-sm text-red-400">Error: {result.error}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <div className="text-xs text-slate-500">HTTP Status</div>
                <div className={`font-mono text-lg ${result.ok ? 'text-green-500' : 'text-red-500'}`}>{result.status}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Response time</div>
                <div className="font-mono text-lg">{result.responseMs} ms</div>
              </div>
              {result.sslExpiryDays != null && (
                <div>
                  <div className="text-xs text-slate-500">SSL cert หมดอายุใน</div>
                  <div className={`font-mono text-lg ${sslColor}`}>{result.sslExpiryDays} วัน</div>
                  {result.sslValidTo && <div className="text-[10px] text-slate-500">{new Date(result.sslValidTo).toLocaleDateString('th-TH')}</div>}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
