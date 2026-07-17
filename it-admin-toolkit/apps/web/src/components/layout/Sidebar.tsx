import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Search, Moon, Sun, Shield } from 'lucide-react';
import { NAV_ITEMS, NAV_GROUPS } from '@/lib/nav';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  onOpenPalette: () => void;
}

export function Sidebar({ collapsed, onToggle, onOpenPalette }: Props) {
  const { theme, toggle } = useTheme();

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-all dark:border-slate-800 dark:bg-slate-900/60 md:flex',
        collapsed ? 'w-14' : 'w-56'
      )}
    >
      {/* Header */}
      <div className="flex h-14 items-center gap-2 border-b border-slate-200 px-3 dark:border-slate-800">
        <Shield className="h-6 w-6 shrink-0 text-cyan-400" />
        {!collapsed && <span className="truncate text-sm font-semibold">IT Admin Toolkit</span>}
      </div>

      {/* Search trigger */}
      <button
        onClick={onOpenPalette}
        className={cn(
          'mx-2 mt-3 flex h-9 items-center gap-2 rounded-md border border-slate-200 px-2.5 text-sm text-slate-400 hover:border-cyan-600/50 dark:border-slate-800',
          collapsed && 'justify-center px-0'
        )}
        title="ค้นหา (Ctrl+K)"
      >
        <Search className="h-4 w-4 shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1 text-left">ค้นหา…</span>
            <span className="kbd">⌃K</span>
          </>
        )}
      </button>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {NAV_GROUPS.map((group) => (
          <div key={group} className="mb-3">
            {!collapsed && (
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {group}
              </div>
            )}
            {NAV_ITEMS.filter((i) => i.group === group).map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'mb-0.5 flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors',
                    collapsed && 'justify-center px-0',
                    isActive
                      ? 'bg-cyan-500/10 font-medium text-cyan-500 dark:text-cyan-400'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  )
                }
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <span className="flex-1 truncate">
                    {item.label}
                    {!item.ready && <span className="ml-1.5 text-[10px] text-slate-500">soon</span>}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="flex items-center gap-1 border-t border-slate-200 p-2 dark:border-slate-800">
        <button onClick={toggle} className="btn-ghost h-8 w-8 p-0" title="สลับ dark/light mode">
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <button onClick={onToggle} className="btn-ghost ml-auto h-8 w-8 p-0" title="ย่อ/ขยาย sidebar (Ctrl+B)">
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  );
}
