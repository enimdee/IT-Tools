import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer } from 'lucide-react';
import { toast } from 'sonner';

type Mode = 'wifi' | 'text';

// escape ตามสเปก WIFI: ต้อง escape \ ; , : "
function esc(s: string): string {
  return s.replace(/([\\;,:"])/g, '\\$1');
}

export function QrTab() {
  const [mode, setMode] = useState<Mode>('wifi');
  const [ssid, setSsid] = useState('');
  const [password, setPassword] = useState('');
  const [encryption, setEncryption] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [hidden, setHidden] = useState(false);
  const [text, setText] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const payload = mode === 'wifi'
    ? `WIFI:T:${encryption};S:${esc(ssid)};${encryption !== 'nopass' ? `P:${esc(password)};` : ''}${hidden ? 'H:true;' : ''};`
    : text;

  useEffect(() => {
    if (!canvasRef.current) return;
    const hasContent = mode === 'wifi' ? ssid.trim() : text.trim();
    if (!hasContent) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      return;
    }
    QRCode.toCanvas(canvasRef.current, payload, { width: 240, margin: 2, errorCorrectionLevel: 'M' }, (err) => {
      if (err) console.error(err);
    });
  }, [payload, mode, ssid, text]);

  const download = () => {
    if (!canvasRef.current) return;
    const a = document.createElement('a');
    a.href = canvasRef.current.toDataURL('image/png');
    a.download = mode === 'wifi' ? `wifi-${ssid || 'qr'}.png` : 'qr.png';
    a.click();
    toast.success('ดาวน์โหลด QR แล้ว');
  };

  const print = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`
      <html><head><title>WiFi QR</title></head>
      <body style="text-align:center;font-family:sans-serif;padding:40px">
        ${mode === 'wifi' ? `<h2>WiFi: ${ssid}</h2>` : ''}
        <img src="${dataUrl}" style="width:300px"/>
        ${mode === 'wifi' ? `<p style="color:#666">สแกนเพื่อเชื่อมต่อ WiFi</p>` : ''}
      </body></html>`);
    w.document.close();
    w.print();
  };

  const hasContent = mode === 'wifi' ? ssid.trim() : text.trim();

  return (
    <div className="space-y-4">
      <div className="flex gap-1">
        {(['wifi', 'text'] as Mode[]).map((m) => (
          <button key={m} onClick={() => setMode(m)}
            className={`rounded-md px-3 py-1 text-xs font-medium ${mode === m ? 'bg-cyan-500/10 text-cyan-500' : 'text-slate-500'}`}>
            {m === 'wifi' ? 'WiFi credentials' : 'ข้อความ / URL'}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-4">
          {mode === 'wifi' ? (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">SSID (ชื่อ WiFi)</label>
                <input className="input font-sans" value={ssid} onChange={(e) => setSsid(e.target.value)} spellCheck={false} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Encryption</label>
                <select className="input" value={encryption} onChange={(e) => setEncryption(e.target.value as 'WPA' | 'WEP' | 'nopass')}>
                  <option value="WPA">WPA/WPA2/WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">ไม่มีรหัส (open)</option>
                </select>
              </div>
              {encryption !== 'nopass' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">รหัสผ่าน</label>
                  <input className="input" value={password} onChange={(e) => setPassword(e.target.value)} spellCheck={false} />
                </div>
              )}
              <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} className="accent-cyan-500" />
                Hidden network
              </label>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">ข้อความ / URL</label>
              <textarea className="input h-32 resize-y py-2" value={text} onChange={(e) => setText(e.target.value)} placeholder="https://… หรือข้อความใด ๆ" spellCheck={false} />
            </div>
          )}
        </div>

        <div className="card flex flex-col items-center justify-center p-4">
          <canvas ref={canvasRef} className="rounded bg-white" width={240} height={240} />
          {!hasContent && <p className="mt-3 text-xs text-slate-500">กรอกข้อมูลด้านซ้ายเพื่อสร้าง QR</p>}
          {hasContent && (
            <div className="mt-3 flex gap-2">
              <button onClick={download} className="btn-ghost gap-1.5 border border-slate-300 text-xs dark:border-slate-700"><Download className="h-3.5 w-3.5" /> PNG</button>
              <button onClick={print} className="btn-ghost gap-1.5 border border-slate-300 text-xs dark:border-slate-700"><Printer className="h-3.5 w-3.5" /> พิมพ์</button>
            </div>
          )}
        </div>
      </div>
      {mode === 'wifi' && <p className="text-xs text-slate-500">QR นี้ให้แขกสแกนเชื่อม WiFi ได้ทันที (iOS/Android รองรับในตัว) — พิมพ์แจกได้เลย</p>}
    </div>
  );
}
