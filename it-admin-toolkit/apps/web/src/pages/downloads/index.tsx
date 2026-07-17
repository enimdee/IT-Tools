import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus, Search, ExternalLink, Pencil, Trash2, ChevronDown, ShieldCheck,
  Loader2, CheckCircle2, XCircle, HelpCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import type { DownloadLink, Os } from '@toolkit/shared';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { LinkForm } from './LinkForm';

const OS_BADGE: Record<Os, string> = {
  windows: 'Win',
  macos: 'Mac',
  linux: 'Linux',
};

function HealthDot({ link }: { link: DownloadLink }) {
  if (link.linkOk === undefined) return <HelpCircle className="h-3.5 w-3.5 text-slate-500" />;
  return link.linkOk
    ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
    : <XCircle className="h-3.5 w-3.5 text-red-500" />;
}

export default function DownloadsPage() {
  const [links, setLinks] = useState<DownloadLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [osFilter, setOsFilter] = useState<Os | ''>('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [checking, setChecking] = useState(false);
  const [editing, setEditing] = useState<DownloadLink | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setLinks(await api<DownloadLink[]>('/api/downloads'));
    } catch (e) {
      setError((e as Error).message + ' — ตรวจสอบว่า API server รันอยู่');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const vendors = useMemo(() => [...new Set(links.map((l) => l.vendor).filter(Boolean))].sort(), [links]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return links.filter((l) => {
      if (osFilter && !l.os.includes(osFilter)) return false;
      if (vendorFilter && l.vendor !== vendorFilter) return false;
      if (query && !`${l.name} ${l.vendor} ${l.description ?? ''} ${l.category}`.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [links, q, osFilter, vendorFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, DownloadLink[]>();
    for (const l of filtered) {
      if (!map.has(l.category)) map.set(l.category, []);
      map.get(l.category)!.push(l);
    }
    return [...map.entries()];
  }, [filtered]);

  const brokenCount = links.filter((l) => l.linkOk === false).length;

  const checkAll = async () => {
    setChecking(true);
    toast.info('กำลังเช็คลิงก์ทั้งหมด… (อาจใช้เวลาสักครู่)');
    try {
      const r = await api<{ checked: number; broken: number; ok: number }>('/api/downloads/check-all', { method: 'POST' });
      toast.success(`เช็คเสร็จ ${r.checked} ลิงก์ — ปกติ ${r.ok}, เสีย ${r.broken}`);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setChecking(false);
    }
  };

  const checkOne = async (link: DownloadLink) => {
    try {
      const r = await api<{ linkOk: boolean }>(`/api/downloads/${link.id}/check`, { method: 'POST' });
      toast[r.linkOk ? 'success' : 'error'](`${link.name}: ${r.linkOk ? 'ปกติ' : 'เข้าไม่ได้'}`);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const del = async (link: DownloadLink) => {
    try {
      await api(`/api/downloads/${link.id}`, { method: 'DELETE' });
      toast.success(`ลบ "${link.name}" แล้ว`);
      setConfirmDelete(null);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const toggleCollapse = (cat: string) =>
    setCollapsed((s) => {
      const next = new Set(s);
      next.has(cat) ? next.delete(cat) : next.add(cat);
      return next;
    });

  const categories = useMemo(() => [...new Set(links.map((l) => l.category))].sort(), [links]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div>
          <h1 className="text-lg font-semibold">Downloads Hub</h1>
          <p className="text-sm text-slate-500">
            {links.length} ลิงก์
            {brokenCount > 0 && <span className="ml-1 text-red-400">· {brokenCount} เสีย</span>}
          </p>
        </div>
        <div className="ml-auto flex gap-2">
          <button onClick={checkAll} disabled={checking} className="btn-ghost gap-1.5 border border-slate-300 text-xs dark:border-slate-700">
            {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            เช็คลิงก์ทั้งหมด
          </button>
          <button onClick={() => setCreating(true)} className="btn-primary gap-1.5 text-xs">
            <Plus className="h-4 w-4" /> เพิ่มลิงก์
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <input className="input pl-8 font-sans" placeholder="ค้นหาโปรแกรม, vendor…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-32" value={osFilter} onChange={(e) => setOsFilter(e.target.value as Os | '')}>
          <option value="">ทุก OS</option>
          <option value="windows">Windows</option>
          <option value="macos">macOS</option>
          <option value="linux">Linux</option>
        </select>
        <select className="input w-44 font-sans" value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)}>
          <option value="">ทุก vendor</option>
          {vendors.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" /> กำลังโหลด…
        </div>
      )}
      {error && !loading && <div className="card border-red-500/30 p-4 text-sm text-red-400">{error}</div>}
      {!loading && !error && filtered.length === 0 && (
        <div className="py-16 text-center text-sm text-slate-500">ไม่พบลิงก์ที่ตรงเงื่อนไข</div>
      )}

      <div className="space-y-3">
        {grouped.map(([cat, items]) => {
          const isCollapsed = collapsed.has(cat);
          return (
            <div key={cat} className="card overflow-hidden">
              <button
                onClick={() => toggleCollapse(cat)}
                className="flex w-full items-center gap-2 border-b border-slate-200 px-4 py-2.5 text-left dark:border-slate-800"
              >
                <ChevronDown className={cn('h-4 w-4 text-slate-500 transition-transform', isCollapsed && '-rotate-90')} />
                <span className="text-sm font-semibold">{cat}</span>
                <span className="text-xs text-slate-500">· {items.length}</span>
              </button>
              {!isCollapsed && (
                <div className="grid gap-px bg-slate-200 dark:bg-slate-800 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((l) => (
                    <div key={l.id} className="group flex flex-col gap-1.5 bg-white p-3 dark:bg-slate-900">
                      <div className="flex items-start gap-2">
                        <HealthDot link={l} />
                        <div className="min-w-0 flex-1">
                          <a
                            href={l.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-sm font-medium text-slate-800 hover:text-cyan-500 dark:text-slate-200"
                          >
                            <span className="truncate">{l.name}</span>
                            <ExternalLink className="h-3 w-3 shrink-0 opacity-50" />
                          </a>
                          {l.description && <p className="line-clamp-2 text-xs text-slate-500">{l.description}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {l.vendor && <span className="text-[10px] text-slate-500">{l.vendor}</span>}
                        {l.version && <span className="rounded bg-slate-200 px-1 font-mono text-[10px] text-slate-500 dark:bg-slate-800">{l.version}</span>}
                        {l.os.map((o) => (
                          <span key={o} className="rounded bg-slate-100 px-1 font-mono text-[10px] text-slate-500 dark:bg-slate-800">{OS_BADGE[o]}</span>
                        ))}
                        <div className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                          <button onClick={() => checkOne(l)} className="btn-ghost h-6 w-6 p-0" title="เช็คลิงก์นี้">
                            <ShieldCheck className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => setEditing(l)} className="btn-ghost h-6 w-6 p-0" title="แก้ไข">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {confirmDelete === l.id ? (
                            <button onClick={() => del(l)} className="btn-ghost h-6 w-6 p-0 text-red-500" title="ยืนยันลบ">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button onClick={() => setConfirmDelete(l.id)} className="btn-ghost h-6 w-6 p-0 text-slate-500 hover:text-red-400" title="ลบ">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      {l.lastVerified && (
                        <span className="text-[10px] text-slate-400 dark:text-slate-600">
                          เช็คล่าสุด {new Date(l.lastVerified).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {(creating || editing) && (
        <LinkForm
          link={editing ?? undefined}
          categories={categories}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={() => { setCreating(false); setEditing(null); load(); }}
        />
      )}
    </div>
  );
}
