import { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';

export function MacLookupTab() {
  const [mac, setMac] = useState('');
  const [result, setResult] = useState<{ mac: string; vendor: string | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lookup = async () => {
    setError('');
    setResult(null);
    const hex = mac.replace(/[:-]/g, '');
    if (hex.length < 6 || !/^[0-9a-fA-F]+$/.test(hex)) {
      setError('ใส่อย่างน้อย 3 octets เช่น FC:EC:DA หรือ FCECDA');
      return;
    }
    setLoading(true);
    try {
      setResult(await api<{ mac: string; vendor: string | null }>(`/api/netutils/oui?mac=${encodeURIComponent(mac)}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500">MAC address หรือ OUI prefix</label>
            <input className="input" value={mac} onChange={(e) => setMac(e.target.value)} placeholder="FC:EC:DA:12:34:56 หรือ FCECDA" spellCheck={false} onKeyDown={(e) => e.key === 'Enter' && lookup()} />
          </div>
          <button onClick={lookup} disabled={loading} className="btn-primary gap-1.5">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} lookup
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
        <p className="mt-2 text-xs text-slate-500">ใช้ OUI database ในตัว (offline) — วางไฟล์ oui.txt เต็มที่ apps/api/src/net/ เพื่อครอบคลุมมากขึ้น</p>
      </div>

      {result && (
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Vendor</span>
            <span className="text-lg font-semibold">
              {result.vendor ?? <span className="text-slate-400">ไม่พบใน database</span>}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
