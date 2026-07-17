import { useMemo, useState } from 'react';
import CryptoJS from 'crypto-js';
import { CopyButton } from '@/components/ui/CopyButton';
import { cn } from '@/lib/utils';

type Mode = 'hash' | 'base64' | 'url' | 'jwt';

function decodeJwt(token: string): { header: string; payload: string; error?: string } {
  const parts = token.trim().split('.');
  if (parts.length < 2) return { header: '', payload: '', error: 'ไม่ใช่ JWT (ต้องมี 3 ส่วนคั่นด้วย .)' };
  const dec = (b64: string) => {
    try {
      const s = b64.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.stringify(JSON.parse(decodeURIComponent(escape(atob(s)))), null, 2);
    } catch {
      return null;
    }
  };
  const header = dec(parts[0]);
  const payload = dec(parts[1]);
  if (header === null || payload === null) return { header: '', payload: '', error: 'decode ไม่สำเร็จ — token อาจไม่ถูกต้อง' };
  return { header, payload };
}

function OutRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-slate-100 py-1.5 last:border-0 dark:border-slate-800/60">
      <span className="w-20 shrink-0 text-xs text-slate-500">{label}</span>
      <span className="min-w-0 flex-1 break-all text-right font-mono text-sm">{value}</span>
      <CopyButton value={value} label={label} />
    </div>
  );
}

export function HashEncodeTab() {
  const [mode, setMode] = useState<Mode>('hash');
  const [input, setInput] = useState('');
  const [b64dir, setB64dir] = useState<'encode' | 'decode'>('encode');
  const [urldir, setUrldir] = useState<'encode' | 'decode'>('encode');

  const hashes = useMemo(() => {
    if (mode !== 'hash' || !input) return null;
    return {
      MD5: CryptoJS.MD5(input).toString(),
      SHA1: CryptoJS.SHA1(input).toString(),
      SHA256: CryptoJS.SHA256(input).toString(),
      SHA512: CryptoJS.SHA512(input).toString(),
    };
  }, [mode, input]);

  const b64result = useMemo(() => {
    if (mode !== 'base64' || !input) return '';
    try {
      return b64dir === 'encode'
        ? CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(input))
        : CryptoJS.enc.Utf8.stringify(CryptoJS.enc.Base64.parse(input));
    } catch {
      return '⚠ decode ไม่สำเร็จ';
    }
  }, [mode, input, b64dir]);

  const urlresult = useMemo(() => {
    if (mode !== 'url' || !input) return '';
    try {
      return urldir === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input);
    } catch {
      return '⚠ decode ไม่สำเร็จ';
    }
  }, [mode, input, urldir]);

  const jwt = useMemo(() => (mode === 'jwt' && input ? decodeJwt(input) : null), [mode, input]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1">
        {(['hash', 'base64', 'url', 'jwt'] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={cn('rounded-md px-3 py-1 text-xs font-medium capitalize',
              mode === m ? 'bg-cyan-500/10 text-cyan-500' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200')}
          >
            {m === 'hash' ? 'Hash' : m === 'base64' ? 'Base64' : m === 'url' ? 'URL' : 'JWT decode'}
          </button>
        ))}
      </div>

      <div className="card p-4">
        <label className="mb-1 block text-xs font-medium text-slate-500">
          {mode === 'jwt' ? 'JWT token' : 'ข้อความ input'}
        </label>
        <textarea
          className="input h-24 resize-y py-2"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={mode === 'jwt' ? 'eyJhbGci...' : 'พิมพ์ข้อความที่นี่'}
          spellCheck={false}
        />
        {(mode === 'base64' || mode === 'url') && (
          <div className="mt-2 flex gap-1">
            {(['encode', 'decode'] as const).map((d) => (
              <button
                key={d}
                onClick={() => (mode === 'base64' ? setB64dir(d) : setUrldir(d))}
                className={cn('rounded px-2.5 py-1 text-xs capitalize',
                  (mode === 'base64' ? b64dir : urldir) === d ? 'bg-cyan-500/10 text-cyan-500' : 'text-slate-500')}
              >
                {d}
              </button>
            ))}
          </div>
        )}
      </div>

      {hashes && (
        <div className="card p-4">
          {Object.entries(hashes).map(([k, v]) => <OutRow key={k} label={k} value={v} />)}
        </div>
      )}
      {mode === 'base64' && b64result && (
        <div className="card p-4"><OutRow label={b64dir === 'encode' ? 'Base64' : 'Decoded'} value={b64result} /></div>
      )}
      {mode === 'url' && urlresult && (
        <div className="card p-4"><OutRow label={urldir === 'encode' ? 'Encoded' : 'Decoded'} value={urlresult} /></div>
      )}
      {jwt && (
        jwt.error ? (
          <div className="card p-4 text-sm text-red-400">{jwt.error}</div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="card p-3">
              <h3 className="mb-1 text-xs font-semibold text-slate-500">HEADER</h3>
              <pre className="overflow-auto font-mono text-xs text-cyan-600 dark:text-cyan-400">{jwt.header}</pre>
            </div>
            <div className="card p-3">
              <h3 className="mb-1 text-xs font-semibold text-slate-500">PAYLOAD</h3>
              <pre className="overflow-auto font-mono text-xs text-cyan-600 dark:text-cyan-400">{jwt.payload}</pre>
            </div>
          </div>
        )
      )}
    </div>
  );
}
