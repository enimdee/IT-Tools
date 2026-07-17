import { useEffect, useState } from 'react';
import { Zap, Plus, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface WolDevice { id: string; name: string; mac: string; notes?: string }

const MAC_RE = /^([0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}$/;

export function WolTab() {
  const [devices, setDevices] = useState<WolDevice[]>([]);
  const [mac, setMac] = useState('');
  const [name, setName] = useState('');
  const [sending, setSending] = useState('');

  const load = () => api<WolDevice[]>('/api/netutils/wol/devices').then(setDevices).catch(() => {});
  useEffect(() => { load(); }, []);

  const wake = async (m: string, label?: string) => {
    if (!MAC_RE.test(m)) return toast.error('MAC address ไม่ถูกต้อง (เช่น AA:BB:CC:DD:EE:FF)');
    setSending(m);
    try {
      await api('/api/netutils/wol', { method: 'POST', body: JSON.stringify({ mac: m }) });
      toast.success(`ส่ง magic packet ไป ${label ?? m} แล้ว`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSending('');
    }
  };

  const addDevice = async () => {
    if (!name.trim()) return toast.error('ใส่ชื่อ device');
    if (!MAC_RE.test(mac)) return toast.error('MAC address ไม่ถูกต้อง');
    try {
      await api('/api/netutils/wol/devices', { method: 'POST', body: JSON.stringify({ name: name.trim(), mac }) });
      toast.success(`บันทึก ${name} แล้ว`);
      setName(''); setMac('');
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const del = async (id: string) => {
    try {
      await api(`/api/netutils/wol/devices/${id}`, { method: 'DELETE' });
      load();
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="space-y-4">
      {/* Quick wake */}
      <div className="card p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">ปลุกเครื่องด่วน</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500">MAC address</label>
            <input className="input" value={mac} onChange={(e) => setMac(e.target.value)} placeholder="AA:BB:CC:DD:EE:FF" spellCheck={false} />
          </div>
          <button onClick={() => wake(mac)} disabled={sending === mac} className="btn-primary gap-1.5">
            {sending === mac ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} ปลุก
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">ส่ง UDP magic packet ไป broadcast 255.255.255.255 port 9 — เครื่องปลายทางต้องเปิด Wake-on-LAN ใน BIOS/NIC</p>
      </div>

      {/* Saved devices */}
      <div className="card p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Device list ที่บันทึกไว้</h2>
        <div className="mb-3 flex flex-wrap items-end gap-2">
          <input className="input flex-1 font-sans" value={name} onChange={(e) => setName(e.target.value)} placeholder="ชื่อ เช่น NAS ห้อง server" />
          <input className="input w-52" value={mac} onChange={(e) => setMac(e.target.value)} placeholder="MAC" spellCheck={false} />
          <button onClick={addDevice} className="btn-ghost gap-1.5 border border-dashed border-slate-300 dark:border-slate-700"><Plus className="h-4 w-4" /> บันทึก</button>
        </div>

        {devices.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">ยังไม่มี device — เพิ่มด้านบนเพื่อปลุกได้เร็ว ๆ</p>
        ) : (
          <div className="space-y-1.5">
            {devices.map((d) => (
              <div key={d.id} className="flex items-center gap-3 rounded border border-slate-200 px-3 py-2 dark:border-slate-800">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{d.name}</div>
                  <div className="font-mono text-xs text-slate-500">{d.mac}</div>
                </div>
                <button onClick={() => wake(d.mac, d.name)} disabled={sending === d.mac} className="btn-primary h-8 gap-1.5 text-xs">
                  {sending === d.mac ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />} ปลุก
                </button>
                <button onClick={() => del(d.id)} className="btn-ghost h-8 w-8 p-0 text-slate-500 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
