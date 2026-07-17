import { useState } from 'react';
import { cn } from '@/lib/utils';
import { CalculatorTab } from './CalculatorTab';
import { SplitterTab } from './SplitterTab';
import { VlsmTab } from './VlsmTab';
import { Ipv6Tab } from './Ipv6Tab';

const TABS = [
  { id: 'calc', label: 'Calculator' },
  { id: 'split', label: 'Subnet Splitter' },
  { id: 'vlsm', label: 'VLSM Planner' },
  { id: 'ipv6', label: 'IPv6' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function IpCalculatorPage() {
  const [tab, setTab] = useState<TabId>('calc');

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-lg font-semibold">IP Calculator</h1>
        <p className="text-sm text-slate-500">คำนวณ subnet, แบ่ง network, วางแผน VLSM — ทำงานใน browser ทั้งหมด</p>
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

      {tab === 'calc' && <CalculatorTab />}
      {tab === 'split' && <SplitterTab />}
      {tab === 'vlsm' && <VlsmTab />}
      {tab === 'ipv6' && <Ipv6Tab />}
    </div>
  );
}
