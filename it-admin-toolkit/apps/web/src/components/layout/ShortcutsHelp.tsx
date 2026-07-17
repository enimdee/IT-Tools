const SHORTCUTS: [string, string][] = [
  ['Ctrl + K', 'เปิด command palette (ค้นหาทุกเครื่องมือ)'],
  ['Ctrl + B', 'ย่อ/ขยาย sidebar'],
  ['?', 'แสดง/ซ่อน shortcut cheatsheet'],
  ['Esc', 'ปิด dialog / ยกเลิก'],
  ['↑ ↓ + Enter', 'เลือกรายการใน palette'],
];

export function ShortcutsHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-sm font-semibold text-slate-200">Keyboard Shortcuts</h2>
        <div className="space-y-2.5">
          {SHORTCUTS.map(([key, desc]) => (
            <div key={key} className="flex items-center justify-between gap-4 text-sm">
              <span className="text-slate-400">{desc}</span>
              <span className="kbd whitespace-nowrap">{key}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
