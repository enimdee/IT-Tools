// MAC vendor lookup จาก OUI prefix (first 3 octets)
// bundle ชุดย่อที่พบบ่อยในองค์กร — เพิ่มได้โดยวาง oui.txt เต็มไว้ข้าง ๆ แล้ว parse
// รูปแบบ oui.txt (IEEE): "AABBCC     (base 16)		Vendor Name"
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ชุด built-in ครอบคลุม vendor ที่เจอบ่อยในโรงแรม/ออฟฟิศ
const BUILTIN: Record<string, string> = {
  '000C29': 'VMware', '005056': 'VMware', '000569': 'VMware',
  '001C14': 'VMware', '080027': 'VirtualBox', '525400': 'QEMU/KVM',
  'FCECDA': 'Ubiquiti', '0418D6': 'Ubiquiti', '788A20': 'Ubiquiti', '74ACB9': 'Ubiquiti',
  'B4FBE4': 'Ubiquiti', '245A4C': 'Ubiquiti', 'E063DA': 'Ubiquiti',
  'DC9FDB': 'Ubiquiti', '68D79A': 'Ubiquiti', 'F492BF': 'Ubiquiti',
  '4C5E0C': 'MikroTik', '6C3B6B': 'MikroTik', 'CC2DE0': 'MikroTik', '48A98A': 'MikroTik',
  '2CC81B': 'MikroTik', 'DC2C6E': 'MikroTik', 'B869F4': 'MikroTik', '744D28': 'MikroTik',
  '001B63': 'Apple', '3C0754': 'Apple', 'F0DBF8': 'Apple', 'A85C2C': 'Apple',
  '8866A5': 'Apple', 'ACBC32': 'Apple', 'F41BA1': 'Apple', 'DCA904': 'Apple',
  '001E68': 'Cisco', '00259C': 'Cisco', 'F8A5C5': 'Cisco', '00D0BC': 'Cisco',
  '58971E': 'Cisco Meraki', 'E0CB4E': 'Cisco Meraki', '0018BA': 'Cisco',
  'FCFBFB': 'Cisco', 'A0EC80': 'Cisco', '2C3F38': 'Cisco',
  '001560': 'HP', '3863BB': 'HP', '9C8E99': 'HP', 'B00CD1': 'HP', 'A0D3C1': 'HP',
  '308D99': 'HP', 'ECEBB8': 'HP', '80CE62': 'HP', '00215A': 'HP',
  '000E7F': 'HP', '001279': 'HP', 'D89EF3': 'Dell', '18DBF2': 'Dell',
  'B083FE': 'Dell', 'F8BC12': 'Dell', '509A4C': 'Dell', 'A41F72': 'Dell',
  '0026B9': 'Dell', 'C81F66': 'Dell', 'D4AE52': 'Dell', '18FB7B': 'Dell',
  'F0DEF1': 'Wistron', '001A11': 'Google', '3C5AB4': 'Google', 'F4F5D8': 'Google',
  'DA A1 19': 'Google', '001132': 'Synology', '0011D8': 'Asus', '2C56DC': 'Asus',
  '04D4C4': 'Asus', '107B44': 'Asus', 'AC220B': 'Asus', 'D850E6': 'Asus',
  '000FEA': 'Giga-Byte', 'B4B686': 'HP', 'C05627': 'Belkin',
  '5C514F': 'Intel', '001517': 'Intel', '8086F2': 'Intel', 'A0A8CD': 'Intel',
  '3CA9F4': 'Intel', '7CB27D': 'Intel', '48513B': 'Intel', 'E4B318': 'Intel',
  '00248C': 'ASUSTek', 'C4E984': 'TP-Link', '50C7BF': 'TP-Link', 'A42BB0': 'TP-Link',
  '0C8063': 'TP-Link', '1C61B4': 'TP-Link', 'B0BE76': 'TP-Link', '9C5322': 'TP-Link',
  '000D4B': 'Roku', '001788': 'Philips Hue', 'ECFABC': 'Espressif', '240AC4': 'Espressif',
  '3C71BF': 'Espressif', '84F3EB': 'Espressif', 'A020A6': 'Espressif', 'DC4F22': 'Espressif',
  '0080A3': 'Lantronix', '00408C': 'Axis', 'ACCC8E': 'Axis', 'B8A44F': 'Axis',
  '00408F': 'WYSE', '000BAB': 'Advantech', 'D4CA6D': 'Routerboard',
  '9003B7': 'Parrot', 'FCA47A': 'Zebra', '00074D': 'Zebra', '48A2E7': 'Zebra',
  '00234D': 'Ricoh', '002673': 'Ricoh', '0080A2': 'Ricoh', '58386C': 'Brother',
  '008077': 'Brother', '30055C': 'Brother', '00248D': 'Sony', 'F0272D': 'Canon',
  '001E8F': 'Canon', '2C9EFC': 'Canon', 'B8CA3A': 'Dell', '646E69': 'Liteon',
};

let ouiMap: Record<string, string> = { ...BUILTIN };

// พยายามโหลด oui.txt เต็มถ้ามี (วางไว้ที่ apps/api/src/net/oui.txt หรือ dist)
try {
  for (const p of [path.join(__dirname, 'oui.txt'), path.resolve(process.cwd(), 'oui.txt')]) {
    if (fs.existsSync(p)) {
      const text = fs.readFileSync(p, 'utf8');
      for (const line of text.split('\n')) {
        const m = line.match(/^([0-9A-Fa-f]{6})\s+\(base 16\)\s+(.+)$/);
        if (m) ouiMap[m[1].toUpperCase()] = m[2].trim();
      }
      console.log(`[oui] loaded full database from ${p}`);
      break;
    }
  }
} catch { /* ใช้ built-in */ }

export function lookupVendor(mac: string | null): string | null {
  if (!mac) return null;
  const prefix = mac.replace(/[:-]/g, '').toUpperCase().slice(0, 6);
  return ouiMap[prefix] ?? null;
}
