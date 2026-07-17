import { useState } from 'react';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import type { DownloadLink, Os } from '@toolkit/shared';
import { Modal } from '@/components/ui/Modal';
import { api } from '@/lib/api';

const OS_OPTIONS: Os[] = ['windows', 'macos', 'linux'];

interface Props {
  link?: DownloadLink;
  categories: string[];
  onClose: () => void;
  onSaved: () => void;
}

export function LinkForm({ link, categories, onClose, onSaved }: Props) {
  const [name, setName] = useState(link?.name ?? '');
  const [category, setCategory] = useState(link?.category ?? categories[0] ?? 'Utilities');
  const [vendor, setVendor] = useState(link?.vendor ?? '');
  const [url, setUrl] = useState(link?.url ?? '');
  const [version, setVersion] = useState(link?.version ?? '');
  const [description, setDescription] = useState(link?.description ?? '');
  const [os, setOs] = useState<Os[]>(link?.os ?? ['windows']);
  const [notes, setNotes] = useState(link?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const toggleOs = (o: Os) => setOs((cur) => (cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o]));

  const save = async () => {
    if (!name.trim()) return toast.error('กรุณาใส่ชื่อ');
    if (!/^https?:\/\//.test(url.trim())) return toast.error('URL ต้องขึ้นต้นด้วย http:// หรือ https://');
    setSaving(true);
    const payload = {
      name: name.trim(), category: category.trim() || 'Utilities', vendor: vendor.trim(),
      url: url.trim(), version: version.trim() || undefined, description: description.trim() || undefined,
      os, notes: notes.trim() || undefined,
    };
    try {
      if (link) await api(`/api/downloads/${link.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/api/downloads', { method: 'POST', body: JSON.stringify(payload) });
      toast.success(link ? 'บันทึกแล้ว' : `เพิ่ม "${name}" แล้ว`);
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={link ? `แก้ไข: ${link.name}` : 'เพิ่มลิงก์ใหม่'}>
      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">ชื่อ</label>
          <input className="input font-sans" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">URL</label>
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" spellCheck={false} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">หมวด</label>
            <input className="input font-sans" list="dl-categories" value={category} onChange={(e) => setCategory(e.target.value)} />
            <datalist id="dl-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Vendor</label>
            <input className="input font-sans" value={vendor} onChange={(e) => setVendor(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">คำอธิบาย</label>
          <input className="input font-sans" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">เวอร์ชัน (ถ้ามี)</label>
            <input className="input font-sans" value={version} onChange={(e) => setVersion(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">OS</label>
            <div className="flex gap-1.5 pt-1">
              {OS_OPTIONS.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => toggleOs(o)}
                  className={`rounded-md border px-2.5 py-1 text-xs capitalize ${
                    os.includes(o)
                      ? 'border-cyan-500 bg-cyan-500/10 text-cyan-500'
                      : 'border-slate-300 text-slate-500 dark:border-slate-700'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">Notes (ภายใน)</label>
          <input className="input font-sans" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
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
