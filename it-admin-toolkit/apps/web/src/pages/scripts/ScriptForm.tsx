import { useMemo, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import type { Script, ScriptLanguage } from '@toolkit/shared';
import { Modal } from '@/components/ui/Modal';
import { MONACO_LANGUAGE } from '@/lib/monaco';
import { api } from '@/lib/api';
import { useTheme } from '@/lib/theme';

const LANGUAGES: ScriptLanguage[] = ['powershell', 'bash', 'batch', 'python', 'sql', 'other'];

interface Props {
  script?: Script; // undefined = สร้างใหม่
  categories: string[];
  onClose: () => void;
  onSaved: (s: Script) => void;
}

export function ScriptForm({ script, categories, onClose, onSaved }: Props) {
  const { theme } = useTheme();
  const [title, setTitle] = useState(script?.title ?? '');
  const [description, setDescription] = useState(script?.description ?? '');
  const [language, setLanguage] = useState<ScriptLanguage>(script?.language ?? 'powershell');
  const [category, setCategory] = useState(script?.category ?? categories[0] ?? 'General');
  const [tagsInput, setTagsInput] = useState(script?.tags.join(', ') ?? '');
  const [code, setCode] = useState(script?.code ?? '');
  const [varDescs, setVarDescs] = useState<Record<string, { description: string; defaultValue: string }>>(() => {
    const init: Record<string, { description: string; defaultValue: string }> = {};
    for (const v of script?.variables ?? []) init[v.name] = { description: v.description, defaultValue: v.defaultValue };
    return init;
  });
  const [saving, setSaving] = useState(false);

  const varNames = useMemo(() => {
    const found = new Set<string>();
    for (const m of code.matchAll(/\{\{([A-Za-z0-9_]+)\}\}/g)) found.add(m[1]);
    return [...found];
  }, [code]);

  const save = async () => {
    if (!title.trim()) return toast.error('กรุณาใส่ชื่อ script');
    if (!code.trim()) return toast.error('กรุณาใส่ code');
    setSaving(true);
    const payload = {
      title: title.trim(),
      description: description.trim(),
      language,
      category: category.trim() || 'General',
      tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
      code,
      variables: varNames.length
        ? varNames.map((name) => ({
            name,
            description: varDescs[name]?.description ?? '',
            defaultValue: varDescs[name]?.defaultValue ?? '',
          }))
        : undefined,
    };
    try {
      const saved = script
        ? await api<Script>(`/api/scripts/${script.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        : await api<Script>('/api/scripts', { method: 'POST', body: JSON.stringify(payload) });
      toast.success(script ? 'บันทึกการแก้ไขแล้ว' : `สร้าง "${saved.title}" แล้ว`);
      onSaved(saved);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={script ? `แก้ไข: ${script.title}` : 'สร้าง script ใหม่'} wide>
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-500">ชื่อ</label>
            <input className="input font-sans" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-500">คำอธิบาย</label>
            <input className="input font-sans" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">ภาษา</label>
            <select className="input" value={language} onChange={(e) => setLanguage(e.target.value as ScriptLanguage)}>
              {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">หมวด (พิมพ์ใหม่ได้)</label>
            <input className="input font-sans" list="script-categories" value={category} onChange={(e) => setCategory(e.target.value)} />
            <datalist id="script-categories">
              {categories.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-500">Tags (คั่นด้วย comma)</label>
            <input className="input" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} placeholder="network, ad, printer" />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">
            Code — ใช้ <span className="font-mono text-cyan-500">{'{{VARIABLE}}'}</span> เป็น placeholder ได้
          </label>
          <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
            <Editor
              height="320px"
              language={MONACO_LANGUAGE[language] ?? 'plaintext'}
              value={code}
              onChange={(v) => setCode(v ?? '')}
              theme={theme === 'dark' ? 'vs-dark' : 'light'}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: 'JetBrains Mono, monospace',
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                tabSize: 2,
              }}
            />
          </div>
        </div>

        {varNames.length > 0 && (
          <div className="card p-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Variables ที่พบใน code ({varNames.length})
            </h3>
            <div className="space-y-2">
              {varNames.map((name) => (
                <div key={name} className="grid gap-2 sm:grid-cols-[140px_1fr_180px]">
                  <span className="self-center font-mono text-xs text-cyan-600 dark:text-cyan-400">{name}</span>
                  <input
                    className="input h-8 font-sans"
                    placeholder="คำอธิบาย"
                    value={varDescs[name]?.description ?? ''}
                    onChange={(e) => setVarDescs((d) => ({ ...d, [name]: { defaultValue: d[name]?.defaultValue ?? '', description: e.target.value } }))}
                  />
                  <input
                    className="input h-8"
                    placeholder="ค่า default"
                    value={varDescs[name]?.defaultValue ?? ''}
                    onChange={(e) => setVarDescs((d) => ({ ...d, [name]: { description: d[name]?.description ?? '', defaultValue: e.target.value } }))}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="btn-ghost">ยกเลิก</button>
          <button onClick={save} disabled={saving} className="btn-primary gap-1.5">
            <Save className="h-4 w-4" /> {saving ? 'กำลังบันทึก…' : 'บันทึก'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
