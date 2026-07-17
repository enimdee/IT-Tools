import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, CornerDownLeft, Moon } from 'lucide-react';
import { NAV_ITEMS } from '@/lib/nav';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface Entry {
  id: string;
  label: string;
  hint?: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

export function CommandPalette({ open, onClose }: Props) {
  const navigate = useNavigate();
  const { toggle } = useTheme();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const entries: Entry[] = useMemo(
    () => [
      ...NAV_ITEMS.map((item) => ({
        id: item.path,
        label: item.label,
        hint: item.group,
        keywords: item.keywords,
        icon: item.icon,
        run: () => navigate(item.path),
      })),
      {
        id: 'toggle-theme',
        label: 'สลับ Dark / Light mode',
        hint: 'Action',
        keywords: 'theme dark light mode สลับ ธีม',
        icon: Moon,
        run: toggle,
      },
    ],
    [navigate, toggle]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) => e.label.toLowerCase().includes(q) || e.keywords.toLowerCase().includes(q)
    );
  }, [query, entries]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelected(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => setSelected(0), [query]);

  if (!open) return null;

  const runEntry = (e: Entry) => {
    e.run();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[12vh]" onClick={onClose}>
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-slate-800 px-3">
          <Search className="h-4 w-4 text-slate-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelected((s) => Math.min(s + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelected((s) => Math.max(s - 1, 0));
              } else if (e.key === 'Enter' && results[selected]) {
                runEntry(results[selected]);
              }
            }}
            placeholder="ค้นหาเครื่องมือ หรือพิมพ์คำสั่ง…"
            className="h-12 flex-1 bg-transparent text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none"
          />
          <span className="kbd">esc</span>
        </div>
        <div className="max-h-72 overflow-y-auto p-1.5">
          {results.length === 0 && (
            <div className="px-3 py-8 text-center text-sm text-slate-500">ไม่พบผลลัพธ์สำหรับ "{query}"</div>
          )}
          {results.map((e, i) => (
            <button
              key={e.id}
              onClick={() => runEntry(e)}
              onMouseEnter={() => setSelected(i)}
              className={cn(
                'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm',
                i === selected ? 'bg-cyan-500/10 text-cyan-400' : 'text-slate-300'
              )}
            >
              <e.icon className="h-4 w-4 shrink-0 opacity-70" />
              <span className="flex-1">{e.label}</span>
              {e.hint && <span className="text-[10px] uppercase tracking-wide text-slate-600">{e.hint}</span>}
              {i === selected && <CornerDownLeft className="h-3.5 w-3.5 text-slate-500" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
