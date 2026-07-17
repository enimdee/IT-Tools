interface SeedLink {
  name: string;
  category: string;
  vendor: string;
  url: string;
  version?: string;
  description?: string;
  os: ('windows' | 'macos' | 'linux')[];
  notes?: string;
}

export const SEED_LINKS: SeedLink[] = [
  // ===== Printer Drivers =====
  { name: 'Ricoh Driver Download', category: 'Printer Drivers', vendor: 'Ricoh', url: 'https://support.ricoh.com/services/device/ccmanual/', os: ['windows', 'macos'], description: 'หน้าค้นหา driver ตามรุ่น Ricoh' },
  { name: 'ZebraDesigner Essentials', category: 'Printer Drivers', vendor: 'Zebra', url: 'https://www.zebra.com/us/en/support-downloads/printer-software/zebradesigner-downloads.html', os: ['windows'], description: 'โปรแกรมออกแบบ label สำหรับ Zebra' },
  { name: 'Zebra Setup Utilities', category: 'Printer Drivers', vendor: 'Zebra', url: 'https://www.zebra.com/us/en/support-downloads/printer-software/printer-setup-utilities.html', os: ['windows'], description: 'ตั้งค่า + driver Zebra printer' },
  { name: 'HP Print Drivers', category: 'Printer Drivers', vendor: 'HP', url: 'https://support.hp.com/us-en/drivers/printers', os: ['windows', 'macos'], description: 'ค้นหา driver ตามรุ่น HP' },
  { name: 'HP Universal Print Driver (UPD)', category: 'Printer Drivers', vendor: 'HP', url: 'https://support.hp.com/us-en/document/c07105003', os: ['windows'], description: 'PCL6/PS universal driver — deploy ทีเดียวได้หลายรุ่น' },
  { name: 'Canon Drivers', category: 'Printer Drivers', vendor: 'Canon', url: 'https://www.usa.canon.com/support/software-and-drivers', os: ['windows', 'macos'] },
  { name: 'Epson Downloads', category: 'Printer Drivers', vendor: 'Epson', url: 'https://epson.com/Support/sl/s', os: ['windows', 'macos'] },
  { name: 'Brother Downloads', category: 'Printer Drivers', vendor: 'Brother', url: 'https://support.brother.com/g/b/producttop.aspx', os: ['windows', 'macos'] },

  // ===== Remote Support =====
  { name: 'AnyDesk', category: 'Remote Support', vendor: 'AnyDesk', url: 'https://anydesk.com/en/downloads/windows', os: ['windows', 'macos', 'linux'], description: 'Remote desktop เบา เร็ว' },
  { name: 'TeamViewer', category: 'Remote Support', vendor: 'TeamViewer', url: 'https://www.teamviewer.com/en/download/windows/', os: ['windows', 'macos', 'linux'] },
  { name: 'UltraVNC', category: 'Remote Support', vendor: 'UltraVNC', url: 'https://uvnc.com/downloads/ultravnc.html', os: ['windows'], description: 'VNC สำหรับ LAN ฟรี' },
  { name: 'RustDesk', category: 'Remote Support', vendor: 'RustDesk', url: 'https://rustdesk.com/', os: ['windows', 'macos', 'linux'], description: 'Open-source, self-host server ได้' },
  { name: 'Chrome Remote Desktop', category: 'Remote Support', vendor: 'Google', url: 'https://remotedesktop.google.com/', os: ['windows', 'macos', 'linux'] },

  // ===== Network Tools =====
  { name: 'WinBox', category: 'Network Tools', vendor: 'MikroTik', url: 'https://mikrotik.com/download', os: ['windows'], description: 'จัดการ MikroTik RouterOS' },
  { name: 'Advanced IP Scanner', category: 'Network Tools', vendor: 'Famatech', url: 'https://www.advanced-ip-scanner.com/', os: ['windows'] },
  { name: 'Wireshark', category: 'Network Tools', vendor: 'Wireshark', url: 'https://www.wireshark.org/download.html', os: ['windows', 'macos', 'linux'], description: 'Packet analyzer' },
  { name: 'PuTTY', category: 'Network Tools', vendor: 'PuTTY', url: 'https://www.putty.org/', os: ['windows'], description: 'SSH/Telnet/Serial client' },
  { name: 'WinSCP', category: 'Network Tools', vendor: 'WinSCP', url: 'https://winscp.net/eng/download.php', os: ['windows'], description: 'SFTP/SCP/FTP client' },
  { name: 'Angry IP Scanner', category: 'Network Tools', vendor: 'Angry IP', url: 'https://angryip.org/download/', os: ['windows', 'macos', 'linux'] },
  { name: 'Nmap', category: 'Network Tools', vendor: 'Nmap', url: 'https://nmap.org/download.html', os: ['windows', 'macos', 'linux'], description: 'Network scanner + Zenmap GUI' },

  // ===== Security/VPN =====
  { name: 'FortiClient VPN', category: 'Security / VPN', vendor: 'Fortinet', url: 'https://www.fortinet.com/support/product-downloads', os: ['windows', 'macos'], description: 'VPN-only build ฟรี' },
  { name: 'OpenVPN Connect', category: 'Security / VPN', vendor: 'OpenVPN', url: 'https://openvpn.net/client/', os: ['windows', 'macos', 'linux'] },
  { name: 'Malwarebytes', category: 'Security / VPN', vendor: 'Malwarebytes', url: 'https://www.malwarebytes.com/mwb-download', os: ['windows', 'macos'] },

  // ===== Utilities =====
  { name: '7-Zip', category: 'Utilities', vendor: '7-Zip', url: 'https://www.7-zip.org/download.html', os: ['windows'], description: 'บีบอัดไฟล์ open-source' },
  { name: 'Notepad++', category: 'Utilities', vendor: 'Notepad++', url: 'https://notepad-plus-plus.org/downloads/', os: ['windows'] },
  { name: 'VLC Media Player', category: 'Utilities', vendor: 'VideoLAN', url: 'https://www.videolan.org/vlc/', os: ['windows', 'macos', 'linux'] },
  { name: 'Rufus', category: 'Utilities', vendor: 'Rufus', url: 'https://rufus.ie/', os: ['windows'], description: 'สร้าง bootable USB' },
  { name: 'Ventoy', category: 'Utilities', vendor: 'Ventoy', url: 'https://www.ventoy.net/en/download.html', os: ['windows', 'linux'], description: 'Multi-ISO bootable USB' },
  { name: 'CrystalDiskInfo', category: 'Utilities', vendor: 'Crystal Dew World', url: 'https://crystalmark.info/en/software/crystaldiskinfo/', os: ['windows'], description: 'ดู S.M.A.R.T. สุขภาพ disk' },
  { name: 'HWiNFO', category: 'Utilities', vendor: 'HWiNFO', url: 'https://www.hwinfo.com/download/', os: ['windows'], description: 'ข้อมูล hardware + sensors ละเอียด' },
  { name: 'TreeSize Free', category: 'Utilities', vendor: 'JAM Software', url: 'https://www.jam-software.com/treesize_free', os: ['windows'], description: 'หาว่าอะไรกินพื้นที่ disk' },

  // ===== Microsoft =====
  { name: 'Office Deployment Tool', category: 'Microsoft', vendor: 'Microsoft', url: 'https://www.microsoft.com/en-us/download/details.aspx?id=49117', os: ['windows'], description: 'ODT สำหรับ deploy M365 Apps' },
  { name: 'Intune Company Portal', category: 'Microsoft', vendor: 'Microsoft', url: 'https://apps.microsoft.com/detail/9wzdncrfj3pz', os: ['windows'] },
  { name: 'Microsoft Entra Connect', category: 'Microsoft', vendor: 'Microsoft', url: 'https://www.microsoft.com/en-us/download/details.aspx?id=47594', os: ['windows'], description: 'เดิมชื่อ Azure AD Connect' },
  { name: 'PowerShell 7', category: 'Microsoft', vendor: 'Microsoft', url: 'https://github.com/PowerShell/PowerShell/releases/latest', os: ['windows', 'macos', 'linux'] },
  { name: 'Windows ADK', category: 'Microsoft', vendor: 'Microsoft', url: 'https://learn.microsoft.com/en-us/windows-hardware/get-started/adk-install', os: ['windows'], description: 'Assessment and Deployment Kit' },
  { name: 'Media Creation Tool (Win 11)', category: 'Microsoft', vendor: 'Microsoft', url: 'https://www.microsoft.com/software-download/windows11', os: ['windows'] },

  // ===== Browsers =====
  { name: 'Chrome Enterprise (MSI)', category: 'Browsers', vendor: 'Google', url: 'https://chromeenterprise.google/browser/download/', os: ['windows', 'macos'], description: 'MSI สำหรับ deploy ผ่าน GPO/Intune' },
  { name: 'Firefox ESR', category: 'Browsers', vendor: 'Mozilla', url: 'https://www.mozilla.org/en-US/firefox/enterprise/', os: ['windows', 'macos', 'linux'], description: 'Extended Support Release' },
  { name: 'Edge Enterprise', category: 'Browsers', vendor: 'Microsoft', url: 'https://www.microsoft.com/en-us/edge/business/download', os: ['windows', 'macos'] },

  // ===== Sysinternals =====
  { name: 'Sysinternals Suite', category: 'Sysinternals', vendor: 'Microsoft', url: 'https://learn.microsoft.com/en-us/sysinternals/downloads/sysinternals-suite', os: ['windows'], description: 'ชุดเต็ม รวมทุกเครื่องมือด้านล่าง' },
  { name: 'PsExec', category: 'Sysinternals', vendor: 'Microsoft', url: 'https://learn.microsoft.com/en-us/sysinternals/downloads/psexec', os: ['windows'], description: 'รันคำสั่งบนเครื่อง remote' },
  { name: 'Process Explorer', category: 'Sysinternals', vendor: 'Microsoft', url: 'https://learn.microsoft.com/en-us/sysinternals/downloads/process-explorer', os: ['windows'], description: 'Task Manager แบบ advanced' },
  { name: 'Autoruns', category: 'Sysinternals', vendor: 'Microsoft', url: 'https://learn.microsoft.com/en-us/sysinternals/downloads/autoruns', os: ['windows'], description: 'ดู/จัดการทุก startup entry' },
  { name: 'BGInfo', category: 'Sysinternals', vendor: 'Microsoft', url: 'https://learn.microsoft.com/en-us/sysinternals/downloads/bginfo', os: ['windows'], description: 'แสดงข้อมูลเครื่องบน desktop' },
];
