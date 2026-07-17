import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, Upload, Download, FileCode2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Script } from '@toolkit/shared';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { ScriptView } from './ScriptView';
import { ScriptForm } from './ScriptForm';

const LANG_COLORS: Record<string, string> = {
  powershell: 'text-blue-400 bg-blue-500/10',
  bash: 'text-green-400 bg-green-500/10',
  batch: 'text-yellow-400 bg-yellow-500/10',
  python: 'text-cyan-400 bg-cyan-500/10',
  sql: 'text-orange-400 bg-orange-500/10',
  other: 'text-slate-400 bg-slate-500/10',
};

export default function ScriptsPage() {
  const [scripts, setScripts] = useState<Script[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [langFilter, setLangFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [viewing, setViewing] = useState<Script | null>(null);
  const [editing, setEditing] = useState<Script | null>(null);
  const [creating, setCreating] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>();

  const load = useCallback(async (query = '') => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      const data = await api<Script[]>(`/api/scripts?${params}`);
      setScripts(data);
    } catch (e) {
      setError((e as Error).message + ' — ตรวจสอบว่า API server รันอยู่ (npm run dev)');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // debounce search 250ms
  useEffect(() => {
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => load(q), 250);
    return () => clearTimeout(searchTimer.current);
  }, [q, load]);

  const categories = useMemo(() => [...new Set(scripts.map((s) => s.category))].sort(), [scripts]);
  const languages = useMemo(() => [...new Set(scripts.map((s) => s.language))].sort(), [scripts]);

  const filtered = useMemo(
    () => scripts.filter((s) => (!langFilter || s.language === langFilter) && (!catFilter || s.category === catFilter)),
    [scripts, langFilter, catFilter]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, Script[]>();
    for (const s of filtered) {
      if (!map.has(s.category)) map.set(s.category, []);
      map.get(s.category)!.push(s);
    }
    return [...map.entries()];
  }, [filtered]);

  const exportJson = async () => {
    try {
      const data = await api<{ scripts: Script[] }>('/api/scripts/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `script-library-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success(`Export ${data.scripts.length} scripts แล้ว`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const importJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const payload = { scripts: parsed.scripts ?? parsed };
      const result = await api<{ added: number; skipped: number }>('/api/scripts/import', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      toast.success(`Import สำเร็จ: เพิ่ม ${result.added}, ข้าม ${result.skipped} (ชื่อซ้ำ)`);
      load(q);
    } catch (e) {
      toast.error(`Import ล้มเหลว: ${(e as Error).message}`);
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div>
          <h1 className="text-lg font-semibold">Script Library</h1>
          <p className="text-sm text-slate-500">{scripts.length} scripts · คลิกเพื่อดู/copy พร้อมแทนค่า variables</p>
        </div>
        <div className="ml-auto flex gap-2">
          <button onClick={() => fileRef.current?.click()} className="btn-ghost gap-1.5 border border-slate-300 text-xs dark:border-slate-700">
            <Upload className="h-3.5 w-3.5" /> Import
          </button>
          <button onClick={exportJson} className="btn-ghost gap-1.5 border border-slate-300 text-xs dark:border-slate-700">
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <button onClick={() => setCreating(true)} className="btn-primary gap-1.5 text-xs">
            <Plus className="h-4 w-4" /> New Script
          </button>
          <input
            ref={fileRef} type="file" accept=".json" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = ''; }}
          />
        </div>
      </div>

      {/* Search + filters */}
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <input
            className="input pl-8 font-sans"
            placeholder="ค้นหาชื่อ, คำอธิบาย, tags หรือเนื้อ code…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select className="input w-36" value={langFilter} onChange={(e) => setLangFilter(e.target.value)}>
          <option value="">ทุกภาษา</option>
          {languages.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <select className="input w-44 font-sans" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="">ทุกหมวด</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" /> กำลังโหลด…
        </div>
      )}
      {error && !loading && (
        <div className="card border-red-500/30 p-4 text-sm text-red-400">{error}</div>
      )}
      {!loading && !error && filtered.length === 0 && (
        <div className="py-16 text-center text-sm text-slate-500">ไม่พบ script ที่ตรงเงื่อนไข</div>
      )}

      {/* Grouped list */}
      <div className="space-y-5">
        {grouped.map(([cat, items]) => (
          <div key={cat}>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{cat} · {items.length}</h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setViewing(s)}
                  className="card group p-3 text-left transition-colors hover:border-cyan-600/50"
                >
                  <div className="mb-1 flex items-center gap-2">
                    <FileCode2 className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-cyan-400" />
                    <span className="truncate text-sm font-medium">{s.title}</span>
                  </div>
                  <p className="mb-2 line-clamp-2 min-h-8 text-xs text-slate-500">{s.description}</p>
                  <div className="flex items-center gap-1.5">
                    <span className={cn('rounded px-1.5 py-0.5 font-mono text-[10px]', LANG_COLORS[s.language])}>{s.language}</span>
                    {(s.variables?.length ?? 0) > 0 && (
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800">
                        {s.variables!.length} vars
                      </span>
                    )}
                    <span className="ml-auto text-[10px] text-slate-500">ใช้ {s.usageCount}×</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Dialogs */}
      {viewing && !editing && (
        <ScriptView
          script={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => setEditing(viewing)}
          onDeleted={() => { setViewing(null); load(q); }}
        />
      )}
      {(editing || creating) && (
        <ScriptForm
          script={editing ?? undefined}
          categories={categories}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSaved={(saved) => {
            setEditing(null);
            setCreating(false);
            setViewing(saved);
            load(q);
          }}
        />
      )}
    </div>
  );
}
