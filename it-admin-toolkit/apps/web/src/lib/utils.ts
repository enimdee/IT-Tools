import { clsx, type ClassValue } from 'clsx';
import { toast } from 'sonner';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export async function copyToClipboard(value: string, label?: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(label ? `คัดลอก ${label} แล้ว` : 'คัดลอกแล้ว', {
      description: value.length > 64 ? value.slice(0, 64) + '…' : value,
    });
  } catch {
    toast.error('คัดลอกไม่สำเร็จ — browser อาจไม่รองรับ clipboard API');
  }
}
