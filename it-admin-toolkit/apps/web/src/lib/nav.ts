import {
  Calculator, Radar, Network, TerminalSquare, Wrench,
  FileCode2, Download, Settings, type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  path: string;
  label: string;
  keywords: string; // สำหรับ command palette search
  icon: LucideIcon;
  group: string;
  ready: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { path: '/ip-calculator', label: 'IP Calculator', keywords: 'subnet cidr vlsm netmask ipv6 คำนวณ', icon: Calculator, group: 'Network Tools', ready: true },
  { path: '/scanner', label: 'IP Scanner', keywords: 'ping sweep discover mac vendor สแกน', icon: Radar, group: 'Network Tools', ready: true },
  { path: '/netconfig', label: 'IP Config', keywords: 'interface gateway dns public ip ipconfig', icon: Network, group: 'Network Tools', ready: true },
  { path: '/net-utils', label: 'Network Utilities', keywords: 'ping traceroute dns lookup port whois wol wake on lan http check', icon: TerminalSquare, group: 'Network Tools', ready: true },
  { path: '/extras', label: 'Extra Tools', keywords: 'password hash base64 jwt cron json qr timestamp', icon: Wrench, group: 'Network Tools', ready: true },
  { path: '/scripts', label: 'Script Library', keywords: 'powershell bash batch snippet code สคริปต์', icon: FileCode2, group: 'Scripts', ready: true },
  { path: '/downloads', label: 'Downloads Hub', keywords: 'driver installer tools ดาวน์โหลด โปรแกรม', icon: Download, group: 'Downloads', ready: true },
  { path: '/settings', label: 'Settings', keywords: 'theme auth ตั้งค่า', icon: Settings, group: 'Settings', ready: false },
];

export const NAV_GROUPS = ['Network Tools', 'Scripts', 'Downloads', 'Settings'];
