import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Copy } from 'lucide-react';
import { copyToClipboard } from '@/lib/utils';
import { CopyButton } from '@/components/ui/CopyButton';

const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?',
};
const AMBIGUOUS = 'Il1O0o';

function genPassword(len: number, opts: { lower: boolean; upper: boolean; digits: boolean; symbols: boolean; noAmbiguous: boolean }): string {
  let pool = '';
  if (opts.lower) pool += SETS.lower;
  if (opts.upper) pool += SETS.upper;
  if (opts.digits) pool += SETS.digits;
  if (opts.symbols) pool += SETS.symbols;
  if (opts.noAmbiguous) pool = [...pool].filter((c) => !AMBIGUOUS.includes(c)).join('');
  if (!pool) return '';
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return [...arr].map((n) => pool[n % pool.length]).join('');
}

function strength(pw: string): { label: string; pct: number; color: string } {
  if (!pw) return { label: '', pct: 0, color: '' };
  let variety = 0;
  if (/[a-z]/.test(pw)) variety++;
  if (/[A-Z]/.test(pw)) variety++;
  if (/[0-9]/.test(pw)) variety++;
  if (/[^a-zA-Z0-9]/.test(pw)) variety++;
  const entropy = pw.length * Math.log2([SETS.lower, SETS.upper, SETS.digits, SETS.symbols].filter((_, i) => i < variety).join('').length || 26);
  if (entropy < 40) return { label: 'อ่อน', pct: 30, color: 'bg-red-500' };
  if (entropy < 70) return { label: 'ปานกลาง', pct: 60, color: 'bg-amber-500' };
  if (entropy < 100) return { label: 'แข็งแรง', pct: 85, color: 'bg-green-500' };
  return { label: 'แข็งแรงมาก', pct: 100, color: 'bg-cyan-500' };
}

export function PasswordTab() {
  const [len, setLen] = useState(20);
  const [opts, setOpts] = useState({ lower: true, upper: true, digits: true, symbols: true, noAmbiguous: false });
  const [password, setPassword] = useState('');
  const [bulk, setBulk] = useState<string[]>([]);
  const [bulkCount, setBulkCount] = useState(10);

  const regen = useCallback(() => setPassword(genPassword(len, opts)), [len, opts]);
  useEffect(() => { regen(); }, [regen]);

  const s = strength(password);

  const genBulk = () => setBulk(Array.from({ length: bulkCount }, () => genPassword(len, opts)));

  const toggle = (key: keyof typeof opts) => setOpts((o) => ({ ...o, [key]: !o[key] }));

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="mb-3 flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
          <span className="flex-1 break-all font-mono text-lg">{password || '—'}</span>
          <button onClick={regen} className="btn-ghost h-8 w-8 p-0" title="สุ่มใหม่"><RefreshCw className="h-4 w-4" /></button>
          <CopyButton value={password} label="password" />
        </div>

        {s.label && (
          <div className="mb-4">
            <div className="mb-1 flex justify-between text-xs text-slate-500"><span>ความแข็งแรง</span><span>{s.label}</span></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div className={`h-full ${s.color} transition-all`} style={{ width: `${s.pct}%` }} />
            </div>
          </div>
        )}

        <div className="mb-3">
          <div className="mb-1 flex justify-between text-xs text-slate-500"><span>ความยาว</span><span className="font-mono">{len}</span></div>
          <input type="range" min={4} max={64} value={len} onChange={(e) => setLen(Number(e.target.value))} className="w-full accent-cyan-500" />
        </div>

        <div className="flex flex-wrap gap-2">
          {([['lower', 'a-z'], ['upper', 'A-Z'], ['digits', '0-9'], ['symbols', '!@#'], ['noAmbiguous', 'ตัด Il1O0o']] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => toggle(key)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                opts[key] ? 'border-cyan-500 bg-cyan-500/10 text-cyan-500' : 'border-slate-300 text-slate-500 dark:border-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk */}
      <div className="card p-4">
        <div className="mb-3 flex items-end gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">สร้างหลายอัน</label>
            <input type="number" min={1} max={500} className="input w-24" value={bulkCount} onChange={(e) => setBulkCount(Number(e.target.value))} />
          </div>
          <button onClick={genBulk} className="btn-primary">สร้าง {bulkCount} รหัส</button>
          {bulk.length > 0 && (
            <button onClick={() => copyToClipboard(bulk.join('\n'), `${bulk.length} passwords`)} className="btn-ghost gap-1.5 border border-slate-300 dark:border-slate-700">
              <Copy className="h-4 w-4" /> คัดลอกทั้งหมด
            </button>
          )}
        </div>
        {bulk.length > 0 && (
          <pre className="max-h-64 overflow-auto rounded bg-slate-50 p-3 font-mono text-xs dark:bg-slate-950">{bulk.join('\n')}</pre>
        )}
      </div>
    </div>
  );
}
