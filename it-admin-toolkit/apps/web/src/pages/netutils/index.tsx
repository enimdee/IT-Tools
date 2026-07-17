import { useState } from 'react';
import { cn } from '@/lib/utils';
import { PingTab } from './PingTab';
import { TracerouteTab } from './TracerouteTab';
import { DnsTab } from './DnsTab';
import { PortScanTab } from './PortScanTab';
import { WhoisTab } from './WhoisTab';
import { WolTab } from './WolTab';
import { HttpCheckTab } from './HttpCheckTab';

const TABS = [
  { id: 'ping', label: 'Ping' },
  { id: 'trace', label: 'Traceroute' },
  { id: 'dns', label: 'DNS Lookup' },
  { id: 'port', label: 'Port Scanner' },
  { id: 'whois', label: 'WHOIS' },
  { id: 'wol', label: 'Wake-on-LAN' },
  { id: 'http', label: 'HTTP Check' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function NetutilsPage() {
  const [tab, setTab] = useState<TabId>('ping');

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-lg font-semibold">Network Utilities</h1>
        <p className="text-sm text-slate-500">เครื่องมือ network ที่ต้องรันฝั่ง server</p>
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

      {tab === 'ping' && <PingTab />}
      {tab === 'trace' && <TracerouteTab />}
      {tab === 'dns' && <DnsTab />}
      {tab === 'port' && <PortScanTab />}
      {tab === 'whois' && <WhoisTab />}
      {tab === 'wol' && <WolTab />}
      {tab === 'http' && <HttpCheckTab />}
    </div>
  );
}
