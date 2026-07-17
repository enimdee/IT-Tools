import { toast } from 'sonner';

const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const HOSTNAME = /^(?=.{1,253}$)([a-zA-Z0-9](-?[a-zA-Z0-9])*)(\.[a-zA-Z0-9](-?[a-zA-Z0-9])*)*$/;

export function isValidHostInput(host: string): boolean {
  const h = host.trim();
  const ok = IPV4.test(h) || HOSTNAME.test(h);
  if (!ok) toast.error('host/IP ไม่ถูกต้อง');
  return ok;
}

/** อ่าน SSE stream ผ่าน fetch (สำหรับ traceroute) */
export async function readSse(
  url: string,
  handlers: Record<string, (data: any) => void>,
  signal?: AbortSignal
) {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error);
  }
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split('\n\n');
    buffer = chunks.pop() ?? '';
    for (const chunk of chunks) {
      const ev = chunk.match(/event: (\w+)/)?.[1];
      const dataStr = chunk.match(/data: (.+)/)?.[1];
      if (ev && dataStr && handlers[ev]) handlers[ev](JSON.parse(dataStr));
    }
  }
}
