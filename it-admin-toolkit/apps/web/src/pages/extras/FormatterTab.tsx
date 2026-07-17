import { useState } from 'react';
import { toast } from 'sonner';
import { copyToClipboard, cn } from '@/lib/utils';

type Kind = 'json' | 'xml';

function formatXml(xml: string): string {
  let formatted = '';
  let indent = 0;
  const nodes = xml.replace(/>\s*</g, '><').replace(/</g, '\n<').split('\n').filter(Boolean);
  for (const node of nodes) {
    if (node.match(/^<\/\w/)) indent = Math.max(0, indent - 1);
    formatted += '  '.repeat(indent) + node + '\n';
    if (node.match(/^<\w[^>]*[^/]>$/) && !node.startsWith('<?')) indent++;
  }
  return formatted.trim();
}

export function FormatterTab() {
  const [kind, setKind] = useState<Kind>('json');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  const format = () => {
    setError('');
    setOutput('');
    if (!input.trim()) return;
    try {
      if (kind === 'json') {
        setOutput(JSON.stringify(JSON.parse(input), null, 2));
        toast.success('JSON ถูกต้อง — จัดรูปแบบแล้ว');
      } else {
        const parser = new DOMParser();
        const doc = parser.parseFromString(input, 'application/xml');
        const err = doc.querySelector('parsererror');
        if (err) throw new Error(err.textContent ?? 'XML ไม่ถูกต้อง');
        setOutput(formatXml(input));
        toast.success('XML ถูกต้อง — จัดรูปแบบแล้ว');
      }
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const minify = () => {
    setError('');
    try {
      if (kind === 'json') setOutput(JSON.stringify(JSON.parse(input)));
      else setOutput(input.replace(/>\s+</g, '><').trim());
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-1">
        {(['json', 'xml'] as Kind[]).map((k) => (
          <button key={k} onClick={() => { setKind(k); setOutput(''); setError(''); }}
            className={cn('rounded-md px-3 py-1 text-xs font-medium uppercase',
              kind === k ? 'bg-cyan-500/10 text-cyan-500' : 'text-slate-500')}>
            {k}
          </button>
        ))}
      </div>

      <div className="card p-4">
        <textarea
          className="input h-40 resize-y py-2"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={kind === 'json' ? '{"key":"value"}' : '<root><item>value</item></root>'}
          spellCheck={false}
        />
        <div className="mt-2 flex gap-2">
          <button onClick={format} className="btn-primary">Format + Validate</button>
          <button onClick={minify} className="btn-ghost border border-slate-300 dark:border-slate-700">Minify</button>
        </div>
        {error && <p className="mt-2 whitespace-pre-wrap text-sm text-red-400">{error}</p>}
      </div>

      {output && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-500">ผลลัพธ์</span>
            <button onClick={() => copyToClipboard(output, 'ผลลัพธ์')} className="btn-ghost h-7 px-2 text-xs">Copy</button>
          </div>
          <pre className="max-h-96 overflow-auto p-4 font-mono text-xs leading-relaxed">{output}</pre>
        </div>
      )}
    </div>
  );
}
