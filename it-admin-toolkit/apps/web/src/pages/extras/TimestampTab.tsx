import { useEffect, useState } from 'react';
import { CopyButton } from '@/components/ui/CopyButton';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-slate-100 py-1.5 last:border-0 dark:border-slate-800/60">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="flex items-center gap-1">
        <span className="font-mono text-sm">{value}</span>
        <CopyButton value={value} label={label} />
      </span>
    </div>
  );
}

function describe(d: Date) {
  const valid = !Number.isNaN(d.getTime());
  return {
    valid,
    unixS: valid ? Math.floor(d.getTime() / 1000).toString() : '',
    unixMs: valid ? d.getTime().toString() : '',
    iso: valid ? d.toISOString() : '',
    local: valid ? d.toLocaleString('th-TH', { dateStyle: 'full', timeStyle: 'medium' }) : '',
    bangkok: valid ? d.toLocaleString('en-GB', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'medium' }) : '',
    utc: valid ? d.toUTCString() : '',
  };
}

export function TimestampTab() {
  const [input, setInput] = useState('');
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  let parsed: Date;
  const trimmed = input.trim();
  if (!trimmed) parsed = now;
  else if (/^\d{10}$/.test(trimmed)) parsed = new Date(Number(trimmed) * 1000);
  else if (/^\d{13}$/.test(trimmed)) parsed = new Date(Number(trimmed));
  else parsed = new Date(trimmed);

  const info = describe(parsed);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <label className="mb-1 block text-xs font-medium text-slate-500">
          Unix timestamp (วินาที/มิลลิ), ISO 8601 หรือวันที่ — เว้นว่างเพื่อดูเวลาปัจจุบัน
        </label>
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="1721200000 หรือ 2026-07-17T10:00:00Z" spellCheck={false} />
        {!info.valid && trimmed && <p className="mt-2 text-sm text-red-500">แปลงค่าไม่ได้ — ตรวจสอบรูปแบบ</p>}
      </div>

      {info.valid && (
        <div className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">{trimmed ? 'ผลลัพธ์' : 'เวลาปัจจุบัน (live)'}</h2>
            {!trimmed && <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />}
          </div>
          <Row label="Unix (วินาที)" value={info.unixS} />
          <Row label="Unix (มิลลิ)" value={info.unixMs} />
          <Row label="ISO 8601 (UTC)" value={info.iso} />
          <Row label="Local (เครื่อง)" value={info.local} />
          <Row label="Asia/Bangkok" value={info.bangkok} />
          <Row label="UTC string" value={info.utc} />
        </div>
      )}
    </div>
  );
}
