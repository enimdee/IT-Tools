import { useMemo, useState } from 'react';
import { CopyButton } from '@/components/ui/CopyButton';

// ===== Cron parser (5-field) + next-run calculator =====
function parseField(field: string, min: number, max: number): number[] | null {
  const values = new Set<number>();
  for (const part of field.split(',')) {
    let step = 1;
    let range = part;
    if (part.includes('/')) {
      const [r, s] = part.split('/');
      step = Number(s);
      range = r;
      if (!Number.isInteger(step) || step < 1) return null;
    }
    let lo = min, hi = max;
    if (range !== '*') {
      if (range.includes('-')) {
        const [a, b] = range.split('-').map(Number);
        if (Number.isNaN(a) || Number.isNaN(b)) return null;
        lo = a; hi = b;
      } else {
        const n = Number(range);
        if (Number.isNaN(n)) return null;
        lo = hi = n;
      }
    }
    if (lo < min || hi > max || lo > hi) return null;
    for (let v = lo; v <= hi; v += step) values.add(v);
  }
  return [...values].sort((a, b) => a - b);
}

interface Parsed { minute: number[]; hour: number[]; dom: number[]; month: number[]; dow: number[] }

function parseCron(expr: string): Parsed | null {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return null;
  const minute = parseField(parts[0], 0, 59);
  const hour = parseField(parts[1], 0, 23);
  const dom = parseField(parts[2], 1, 31);
  const month = parseField(parts[3], 1, 12);
  const dow = parseField(parts[4], 0, 6);
  if (!minute || !hour || !dom || !month || !dow) return null;
  return { minute, hour, dom, month, dow };
}

function nextRuns(p: Parsed, count: number): Date[] {
  const runs: Date[] = [];
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() + 1);
  let guard = 0;
  while (runs.length < count && guard < 500000) {
    guard++;
    if (
      p.minute.includes(d.getMinutes()) &&
      p.hour.includes(d.getHours()) &&
      p.month.includes(d.getMonth() + 1) &&
      p.dom.includes(d.getDate()) &&
      p.dow.includes(d.getDay())
    ) {
      runs.push(new Date(d));
    }
    d.setMinutes(d.getMinutes() + 1);
  }
  return runs;
}

const DOW = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์'];

function humanize(p: Parsed, expr: string): string {
  const parts = expr.trim().split(/\s+/);
  const every = (f: string) => f === '*';
  const fmt = (arr: number[], names?: string[]) => arr.length > 6 ? `${arr.length} ค่า` : arr.map((v) => names ? names[v] : v).join(', ');
  const bits: string[] = [];
  if (every(parts[0]) && every(parts[1])) bits.push('ทุกนาที');
  else if (every(parts[1])) bits.push(`นาทีที่ ${fmt(p.minute)} ของทุกชั่วโมง`);
  else bits.push(`เวลา ${p.hour.map((h) => `${String(h).padStart(2, '0')}:${p.minute.map((m) => String(m).padStart(2, '0')).join('/')}`).join(', ')} น.`);
  if (!every(parts[4])) bits.push(`วัน${fmt(p.dow, DOW)}`);
  if (!every(parts[2])) bits.push(`วันที่ ${fmt(p.dom)} ของเดือน`);
  if (!every(parts[3])) bits.push(`เดือน ${fmt(p.month)}`);
  return bits.join(' · ');
}

const PRESETS: [string, string][] = [
  ['*/5 * * * *', 'ทุก 5 นาที'],
  ['0 * * * *', 'ทุกต้นชั่วโมง'],
  ['0 2 * * *', 'ตี 2 ทุกวัน'],
  ['0 0 * * 0', 'เที่ยงคืนวันอาทิตย์'],
  ['0 9 * * 1-5', '9 โมงเช้า จ.-ศ.'],
  ['0 0 1 * *', 'วันที่ 1 ของทุกเดือน'],
];

export function CronTab() {
  const [expr, setExpr] = useState('0 9 * * 1-5');
  const parsed = useMemo(() => parseCron(expr), [expr]);
  const runs = useMemo(() => (parsed ? nextRuns(parsed, 5) : []), [parsed]);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <label className="mb-1 block text-xs font-medium text-slate-500">Cron expression (5 fields: นาที ชม. วันที่ เดือน วัน)</label>
        <div className="flex items-center gap-2">
          <input className="input" value={expr} onChange={(e) => setExpr(e.target.value)} spellCheck={false} />
          <CopyButton value={expr} label="cron" />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PRESETS.map(([e, label]) => (
            <button key={e} onClick={() => setExpr(e)} className="rounded border border-slate-300 px-2 py-0.5 text-[11px] text-slate-500 hover:border-cyan-500 hover:text-cyan-500 dark:border-slate-700" title={e}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {parsed ? (
        <>
          <div className="card p-4">
            <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">ความหมาย</h2>
            <p className="text-sm">{humanize(parsed, expr)}</p>
          </div>
          <div className="card p-4">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">5 ครั้งถัดไป (เวลาเครื่อง)</h2>
            <div className="space-y-1 font-mono text-sm">
              {runs.length === 0 ? <span className="text-slate-500">ไม่พบเวลาที่ตรงเงื่อนไข</span> :
                runs.map((r, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-cyan-600 dark:text-cyan-400">{r.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    <span className="text-xs text-slate-500">({DOW[r.getDay()]})</span>
                  </div>
                ))}
            </div>
          </div>
        </>
      ) : (
        <div className="card border-red-500/30 p-4 text-sm text-red-400">Cron expression ไม่ถูกต้อง — ต้องมี 5 fields</div>
      )}
    </div>
  );
}
