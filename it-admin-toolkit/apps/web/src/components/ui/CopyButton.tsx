import { Copy } from 'lucide-react';
import { copyToClipboard, cn } from '@/lib/utils';

export function CopyButton({ value, label, className }: { value: string; label?: string; className?: string }) {
  return (
    <button
      onClick={() => copyToClipboard(value, label)}
      className={cn(
        'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-500 transition-colors hover:bg-slate-200 hover:text-cyan-600 dark:hover:bg-slate-800 dark:hover:text-cyan-400',
        className
      )}
      title={`คัดลอก${label ? ` ${label}` : ''}`}
    >
      <Copy className="h-3.5 w-3.5" />
    </button>
  );
}
