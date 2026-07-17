import { useState } from 'react';
import { cn } from '@/lib/utils';
import { PasswordTab } from './PasswordTab';
import { HashEncodeTab } from './HashEncodeTab';
import { MacLookupTab } from './MacLookupTab';
import { CronTab } from './CronTab';
import { FormatterTab } from './FormatterTab';
import { TimestampTab } from './TimestampTab';
import { QrTab } from './QrTab';

const TABS = [
  { id: 'password', label: 'Password' },
  { id: 'hash', label: 'Hash / Encode' },
  { id: 'mac', label: 'MAC Vendor' },
  { id: 'cron', label: 'Cron Builder' },
  { id: 'format', label: 'JSON / XML' },
  { id: 'time', label: 'Timestamp' },
  { id: 'qr', label: 'WiFi QR' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function ExtrasPage() {
  const [tab, setTab] = useState<TabId>('password');

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-lg font-semibold">Extra Tools</h1>
        <p className="text-sm text-slate-500">เครื่องมือจิปาถะ — ทำงานใน browser ทั้งหมด ไม่ส่งข้อมูลออก server</p>
      </div>

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-900">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              tab === t.id
                ? 'bg-white text-cyan-600 shadow-sm dark:bg-slate-800 dark:text-cyan-400'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'password' && <PasswordTab />}
      {tab === 'hash' && <HashEncodeTab />}
      {tab === 'mac' && <MacLookupTab />}
      {tab === 'cron' && <CronTab />}
      {tab === 'format' && <FormatterTab />}
      {tab === 'time' && <TimestampTab />}
      {tab === 'qr' && <QrTab />}
    </div>
  );
}
