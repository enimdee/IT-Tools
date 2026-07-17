import { useMemo, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Copy, Download, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Script } from '@toolkit/shared';
import { Modal } from '@/components/ui/Modal';
import { MONACO_LANGUAGE, FILE_EXTENSION } from '@/lib/monaco';
import { copyToClipboard } from '@/lib/utils';
import { api } from '@/lib/api';
import { useTheme } from '@/lib/theme';

interface Props {
  script: Script;
  onClose: () => void;
  onEdit: () => void;
  onDeleted: () => void;
}

/** ดึงชื่อ {{VAR}} ทั้งหมดจาก code */
function extractVars(code: string): string[] {
  const found = new Set<string>();
  for (const m of code.matchAll(/\{\{([A-Za-z0-9_]+)\}\}/g)) found.add(m[1]);
  return [...found];
}

export function ScriptView({ script, onClose, onEdit, onDeleted }: Props) {
  const { theme } = useTheme();
  const varNames = useMemo(() => extractVars(script.code), [script.code]);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const name of varNames) {
      init[name] = script.variables?.find((v) => v.name === name)?.defaultValue ?? '';
    }
    return init;
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const substituted = useMemo(() => {
    let out = script.code;
    for (const [k, v] of Object.entries(values)) {
      out = out.replaceAll(`{{${k}}}`, v);
    }
    return out;
  }, [script.code, values]);

  const markUsed = () => api(`/api/scripts/${script.id}/use`, { method: 'POST' }).catch(() => {});

  const copyCode = () => {
    copyToClipboard(substituted, script.title);
    markUsed();
  };

  const downloadCode = () => {
    const ext = FILE_EXTENSION[script.language] ?? 'txt';
    const blob = new Blob([substituted], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${script.title.replace(/[^\w฀-๿ -]+/g, '').trim().replace(/\s+/g, '-').toLowerCase()}.${ext}`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success(`ดาวน์โหลด .${ext} แล้ว`);
    markUsed();
  };

  const doDelete = async () => {
    try {
      await api(`/api/scripts/${script.id}`, { method: 'DELETE' });
      toast.success(`ลบ "${script.title}" แล้ว`);
      onDeleted();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <Modal open onClose={onClose} title={script.title} wide>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-cyan-500/10 px-2 py-0.5 font-mono text-cyan-500">{script.language}</span>
          <span className="rounded bg-slate-200 px-2 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-400">{script.category}</span>
          {script.tags.map((t) => (
            <span key={t} className="rounded border border-slate-300 px-1.5 py-0.5 text-slate-500 dark:border-slate-700">#{t}</span>
          ))}
          <span className="ml-auto text-slate-500">ใช้ไป {script.usageCount} ครั้ง</span>
        </div>

        {script.description && <p className="text-sm text-slate-500">{script.description}</p>}

        {varNames.length > 0 && (
          <div className="card p-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Variables</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {varNames.map((name) => {
                const meta = script.variables?.find((v) => v.name === name);
                return (
                  <div key={name}>
                    <label className="mb-0.5 block font-mono text-xs text-cyan-600 dark:text-cyan-400">
                      {'{{' + name + '}}'}
                      {meta?.description && <span className="ml-1.5 font-sans text-slate-500">— {meta.description}</span>}
                    </label>
                    <input
                      className="input h-8"
                      value={values[name] ?? ''}
                      onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
                      placeholder={meta?.defaultValue || name}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
          <Editor
            height="360px"
            language={MONACO_LANGUAGE[script.language] ?? 'plaintext'}
            value={substituted}
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: 'JetBrains Mono, monospace',
              scrollBeyondLastLine: false,
              wordWrap: 'on',
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={copyCode} className="btn-primary gap-1.5">
            <Copy className="h-4 w-4" /> Copy code
          </button>
          <button onClick={downloadCode} className="btn-ghost gap-1.5 border border-slate-300 dark:border-slate-700">
            <Download className="h-4 w-4" /> Download .{FILE_EXTENSION[script.language]}
          </button>
          <div className="ml-auto flex gap-2">
            <button onClick={onEdit} className="btn-ghost gap-1.5">
              <Pencil className="h-4 w-4" /> แก้ไข
            </button>
            {confirmDelete ? (
              <button onClick={doDelete} className="btn gap-1.5 bg-red-600 text-white hover:bg-red-500">
                <Trash2 className="h-4 w-4" /> ยืนยันลบ?
              </button>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="btn-ghost gap-1.5 text-red-400 hover:text-red-500">
                <Trash2 className="h-4 w-4" /> ลบ
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
