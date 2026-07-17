import { NavLink } from 'react-router-dom';
import { Calculator, Radar, FileCode2, Download, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const ITEMS = [
  { path: '/ip-calculator', label: 'Calc', icon: Calculator },
  { path: '/scanner', label: 'Scan', icon: Radar },
  { path: '/scripts', label: 'Scripts', icon: FileCode2 },
  { path: '/downloads', label: 'Downloads', icon: Download },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 md:hidden">
      {ITEMS.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) =>
            cn(
              'flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px]',
              isActive ? 'text-cyan-400' : 'text-slate-500'
            )
          }
        >
          <item.icon className="h-5 w-5" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
