interface SeedScript {
  title: string;
  description: string;
  language: 'powershell' | 'bash' | 'batch' | 'python' | 'sql' | 'other';
  category: string;
  tags: string[];
  code: string;
  variables?: { name: string; description: string; defaultValue: string }[];
}

export const SEED_SCRIPTS: SeedScript[] = [
  // ===== PowerShell =====
  {
    title: 'Get-ADUser bulk export',
    description: 'Export AD users ทั้งหมด (ชื่อ, UPN, OU, สถานะ, last logon) เป็น CSV',
    language: 'powershell',
    category: 'PowerShell',
    tags: ['active-directory', 'export', 'csv', 'users'],
    code: `Get-ADUser -Filter * -Properties DisplayName, EmailAddress, Enabled, LastLogonDate, DistinguishedName |
  Select-Object SamAccountName, DisplayName, UserPrincipalName, EmailAddress, Enabled, LastLogonDate,
    @{n='OU';e={($_.DistinguishedName -split ',',2)[1]}} |
  Export-Csv -Path "{{OUTPUT_PATH}}" -NoTypeInformation -Encoding UTF8

Write-Host "Exported to {{OUTPUT_PATH}}"`,
    variables: [{ name: 'OUTPUT_PATH', description: 'path ไฟล์ CSV ปลายทาง', defaultValue: 'C:\\Temp\\ad-users.csv' }],
  },
  {
    title: 'Reset local admin password',
    description: 'เปลี่ยนรหัสผ่าน local administrator บนเครื่อง (รันแบบ elevated)',
    language: 'powershell',
    category: 'PowerShell',
    tags: ['password', 'local-admin', 'security'],
    code: `$Password = Read-Host -AsSecureString "New password for {{USERNAME}}"
Set-LocalUser -Name "{{USERNAME}}" -Password $Password
Write-Host "Password for {{USERNAME}} has been reset."`,
    variables: [{ name: 'USERNAME', description: 'ชื่อ local account', defaultValue: 'Administrator' }],
  },
  {
    title: 'Force Group Policy update',
    description: 'บังคับ update GPO ทันที ทั้ง computer และ user policy พร้อม log',
    language: 'powershell',
    category: 'PowerShell',
    tags: ['gpo', 'group-policy'],
    code: `gpupdate /force
gpresult /r /scope:computer
# ดูรายละเอียดเต็ม: gpresult /h C:\\Temp\\gpreport.html`,
  },
  {
    title: 'Clear Windows Update cache',
    description: 'หยุด service, ล้าง SoftwareDistribution แล้ว start ใหม่ — แก้ Windows Update ค้าง',
    language: 'powershell',
    category: 'PowerShell',
    tags: ['windows-update', 'cache', 'troubleshooting'],
    code: `Stop-Service -Name wuauserv, bits, cryptsvc -Force
Remove-Item -Path "$env:SystemRoot\\SoftwareDistribution\\*" -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path "$env:SystemRoot\\System32\\catroot2\\*" -Recurse -Force -ErrorAction SilentlyContinue
Start-Service -Name cryptsvc, bits, wuauserv
Write-Host "Windows Update cache cleared. Run 'usoclient StartScan' or check for updates manually."`,
  },
  {
    title: 'Get installed software list',
    description: 'ดึงรายการโปรแกรมที่ติดตั้ง (ทั้ง 64/32-bit) พร้อมเวอร์ชัน export CSV ได้',
    language: 'powershell',
    category: 'PowerShell',
    tags: ['inventory', 'software', 'audit'],
    code: `$paths = @(
  'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
  'HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
)
Get-ItemProperty $paths |
  Where-Object DisplayName |
  Select-Object DisplayName, DisplayVersion, Publisher, InstallDate |
  Sort-Object DisplayName |
  Format-Table -AutoSize
# Export: | Export-Csv C:\\Temp\\software.csv -NoTypeInformation -Encoding UTF8`,
  },
  {
    title: 'Test-NetConnection sweep',
    description: 'ทดสอบ port หลายเครื่องพร้อมกัน เช่นเช็คว่า RDP/SMB เปิดไหมทั้ง range',
    language: 'powershell',
    category: 'PowerShell',
    tags: ['network', 'port', 'test'],
    code: `$subnet = "{{SUBNET}}"   # เช่น 192.168.1
$port = {{PORT}}
{{START}}..{{END}} | ForEach-Object -Parallel {
  $ip = "$using:subnet.$_"
  $r = Test-NetConnection -ComputerName $ip -Port $using:port -WarningAction SilentlyContinue
  if ($r.TcpTestSucceeded) { Write-Host "$ip : port $using:port OPEN" -ForegroundColor Green }
} -ThrottleLimit 50`,
    variables: [
      { name: 'SUBNET', description: 'subnet 3 octets แรก', defaultValue: '192.168.1' },
      { name: 'PORT', description: 'TCP port ที่จะเช็ค', defaultValue: '3389' },
      { name: 'START', description: 'host เริ่มต้น', defaultValue: '1' },
      { name: 'END', description: 'host สุดท้าย', defaultValue: '254' },
    ],
  },
  {
    title: 'Restart print spooler',
    description: 'restart Print Spooler service + ล้าง job ค้าง — แก้ปัญหาพิมพ์ไม่ออกยอดฮิต',
    language: 'powershell',
    category: 'PowerShell',
    tags: ['printer', 'spooler', 'troubleshooting'],
    code: `Stop-Service -Name Spooler -Force
Remove-Item -Path "$env:SystemRoot\\System32\\spool\\PRINTERS\\*" -Force -ErrorAction SilentlyContinue
Start-Service -Name Spooler
Write-Host "Print spooler restarted and queue cleared."`,
  },
  {
    title: 'Get disk space all drives',
    description: 'ดูพื้นที่ disk ทุก drive พร้อม % ว่าง ไฮไลต์ drive ที่เหลือน้อยกว่า 10%',
    language: 'powershell',
    category: 'PowerShell',
    tags: ['disk', 'storage', 'monitoring'],
    code: `Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" | ForEach-Object {
  $freePct = [math]::Round($_.FreeSpace / $_.Size * 100, 1)
  $color = if ($freePct -lt 10) { 'Red' } elseif ($freePct -lt 20) { 'Yellow' } else { 'Green' }
  Write-Host ("{0}  {1,8:N1} GB free / {2,8:N1} GB  ({3}%)" -f $_.DeviceID,
    ($_.FreeSpace/1GB), ($_.Size/1GB), $freePct) -ForegroundColor $color
}`,
  },

  // ===== Microsoft 365 / Entra =====
  {
    title: 'Connect-MgGraph (มาตรฐาน)',
    description: 'เชื่อมต่อ Microsoft Graph พร้อม scopes ที่ใช้บ่อยสำหรับงาน admin',
    language: 'powershell',
    category: 'Microsoft 365 / Entra',
    tags: ['graph', 'm365', 'entra', 'connect'],
    code: `# ติดตั้งครั้งแรก: Install-Module Microsoft.Graph -Scope CurrentUser
Connect-MgGraph -Scopes @(
  "User.ReadWrite.All",
  "Group.ReadWrite.All",
  "Directory.ReadWrite.All",
  "DeviceManagementManagedDevices.PrivilegedOperations.All"
)
Get-MgContext | Format-List Account, Scopes`,
  },
  {
    title: 'Bulk create users จาก CSV',
    description: 'สร้าง user ใน Entra ID จากไฟล์ CSV (คอลัมน์: displayName,userPrincipalName,password)',
    language: 'powershell',
    category: 'Microsoft 365 / Entra',
    tags: ['graph', 'users', 'bulk', 'csv'],
    code: `$users = Import-Csv "{{CSV_PATH}}"
foreach ($u in $users) {
  $params = @{
    AccountEnabled = $true
    DisplayName = $u.displayName
    UserPrincipalName = $u.userPrincipalName
    MailNickname = ($u.userPrincipalName -split '@')[0]
    PasswordProfile = @{
      Password = $u.password
      ForceChangePasswordNextSignIn = $true
    }
  }
  try {
    New-MgUser @params | Out-Null
    Write-Host "Created: $($u.userPrincipalName)" -ForegroundColor Green
  } catch {
    Write-Host "FAILED: $($u.userPrincipalName) — $($_.Exception.Message)" -ForegroundColor Red
  }
}`,
    variables: [{ name: 'CSV_PATH', description: 'path ไฟล์ CSV', defaultValue: 'C:\\Temp\\new-users.csv' }],
  },
  {
    title: 'License assignment',
    description: 'ดู SKU ที่มี + assign license ให้ user (ต้องตั้ง usageLocation ก่อน)',
    language: 'powershell',
    category: 'Microsoft 365 / Entra',
    tags: ['graph', 'license', 'm365'],
    code: `# ดู license ที่มีในองค์กร
Get-MgSubscribedSku | Select-Object SkuPartNumber, SkuId,
  @{n='Available';e={$_.PrepaidUnits.Enabled - $_.ConsumedUnits}}

# assign
Update-MgUser -UserId "{{UPN}}" -UsageLocation "TH"
Set-MgUserLicense -UserId "{{UPN}}" -AddLicenses @{SkuId = "{{SKU_ID}}"} -RemoveLicenses @()`,
    variables: [
      { name: 'UPN', description: 'user principal name', defaultValue: 'user@company.com' },
      { name: 'SKU_ID', description: 'SkuId จากคำสั่งด้านบน', defaultValue: '' },
    ],
  },
  {
    title: 'List Shared Mailboxes',
    description: 'รายการ shared mailbox ทั้งหมดพร้อมขนาด (Exchange Online)',
    language: 'powershell',
    category: 'Microsoft 365 / Entra',
    tags: ['exchange', 'mailbox', 'm365'],
    code: `# ติดตั้งครั้งแรก: Install-Module ExchangeOnlineManagement -Scope CurrentUser
Connect-ExchangeOnline
Get-Mailbox -RecipientTypeDetails SharedMailbox -ResultSize Unlimited |
  Get-MailboxStatistics |
  Select-Object DisplayName, TotalItemSize, ItemCount |
  Sort-Object DisplayName`,
  },
  {
    title: 'Revoke sign-in sessions',
    description: 'บังคับ logout user ทุก session ทันที (ใช้ตอนพนักงานลาออก/เครื่องหาย)',
    language: 'powershell',
    category: 'Microsoft 365 / Entra',
    tags: ['security', 'entra', 'session', 'offboarding'],
    code: `# Revoke ทุก refresh token — user ต้อง sign in ใหม่ทุก device
Revoke-MgUserSignInSession -UserId "{{UPN}}"

# แนะนำทำคู่กัน: disable account
Update-MgUser -UserId "{{UPN}}" -AccountEnabled:$false
Write-Host "Sessions revoked + account disabled for {{UPN}}"`,
    variables: [{ name: 'UPN', description: 'user ที่ต้องการ revoke', defaultValue: 'user@company.com' }],
  },
  {
    title: 'Intune device sync (bulk)',
    description: 'สั่ง sync ทุก device ที่ managed โดย Intune ของ user หรือทั้งหมด',
    language: 'powershell',
    category: 'Microsoft 365 / Entra',
    tags: ['intune', 'device', 'sync', 'mdm'],
    code: `# sync ทุก device ของ user คนเดียว
$devices = Get-MgDeviceManagementManagedDevice -Filter "userPrincipalName eq '{{UPN}}'"
foreach ($d in $devices) {
  Sync-MgDeviceManagementManagedDevice -ManagedDeviceId $d.Id
  Write-Host "Sync requested: $($d.DeviceName)"
}`,
    variables: [{ name: 'UPN', description: 'เจ้าของ device', defaultValue: 'user@company.com' }],
  },

  // ===== Bash =====
  {
    title: 'Check disk usage',
    description: 'ดู disk ที่ใช้เกิน threshold + หา directory ที่กินพื้นที่มากสุด',
    language: 'bash',
    category: 'Bash',
    tags: ['disk', 'monitoring', 'linux'],
    code: `#!/usr/bin/env bash
THRESHOLD={{THRESHOLD}}
df -h --output=source,pcent,target | tail -n +2 | while read -r src pct mnt; do
  usage=\${pct%\\%}
  if [ "\$usage" -ge "\$THRESHOLD" ]; then
    echo "WARNING: \$src at \$pct (\$mnt)"
  fi
done

# top 10 directories ที่ใหญ่สุด
du -xh {{PATH}} 2>/dev/null | sort -rh | head -10`,
    variables: [
      { name: 'THRESHOLD', description: 'เตือนเมื่อใช้เกิน %', defaultValue: '80' },
      { name: 'PATH', description: 'path ที่จะสำรวจ', defaultValue: '/var' },
    ],
  },
  {
    title: 'Tail log with filter',
    description: 'ตาม log แบบ realtime กรองเฉพาะบรรทัดที่สนใจ พร้อมไฮไลต์',
    language: 'bash',
    category: 'Bash',
    tags: ['log', 'monitoring', 'grep'],
    code: `#!/usr/bin/env bash
# ตาม log กรอง error/warn แบบ case-insensitive
tail -F "{{LOG_FILE}}" | grep --line-buffered -iE "{{PATTERN}}" | \\
  while read -r line; do
    echo "[\$(date '+%H:%M:%S')] \$line"
  done`,
    variables: [
      { name: 'LOG_FILE', description: 'path ไฟล์ log', defaultValue: '/var/log/syslog' },
      { name: 'PATTERN', description: 'regex ที่จะกรอง', defaultValue: 'error|fail|critical' },
    ],
  },
  {
    title: 'SSL cert expiry check',
    description: 'เช็ควันหมดอายุ cert ของหลาย domain — เตือนถ้าเหลือน้อยกว่า 30 วัน',
    language: 'bash',
    category: 'Bash',
    tags: ['ssl', 'certificate', 'monitoring'],
    code: `#!/usr/bin/env bash
DOMAINS="{{DOMAINS}}"   # คั่นด้วย space
WARN_DAYS=30

for d in \$DOMAINS; do
  expiry=\$(echo | openssl s_client -servername "\$d" -connect "\$d:443" 2>/dev/null | \\
    openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
  if [ -z "\$expiry" ]; then echo "\$d: ERROR connecting"; continue; fi
  exp_epoch=\$(date -d "\$expiry" +%s)
  days_left=\$(( (exp_epoch - \$(date +%s)) / 86400 ))
  if [ "\$days_left" -lt "\$WARN_DAYS" ]; then
    echo "\$d: EXPIRES IN \$days_left DAYS (\$expiry)  <-- ⚠"
  else
    echo "\$d: OK, \$days_left days left"
  fi
done`,
    variables: [{ name: 'DOMAINS', description: 'รายชื่อ domain คั่น space', defaultValue: 'example.com www.example.com' }],
  },
  {
    title: 'rsync backup template',
    description: 'template สำรองข้อมูลด้วย rsync + เก็บ log + ลบ backup เก่าเกิน N วัน',
    language: 'bash',
    category: 'Bash',
    tags: ['backup', 'rsync', 'cron'],
    code: `#!/usr/bin/env bash
set -euo pipefail
SRC="{{SOURCE}}"
DEST="{{DEST}}/\$(date +%Y-%m-%d)"
LOG="/var/log/backup-\$(date +%Y%m%d).log"
KEEP_DAYS={{KEEP_DAYS}}

mkdir -p "\$DEST"
rsync -avh --delete --stats "\$SRC/" "\$DEST/" | tee "\$LOG"

# ลบ backup เก่า
find "{{DEST}}" -maxdepth 1 -type d -mtime +\$KEEP_DAYS -exec rm -rf {} \\;
echo "Backup complete: \$DEST"`,
    variables: [
      { name: 'SOURCE', description: 'โฟลเดอร์ต้นทาง', defaultValue: '/srv/data' },
      { name: 'DEST', description: 'โฟลเดอร์ปลายทาง backup', defaultValue: '/mnt/backup' },
      { name: 'KEEP_DAYS', description: 'เก็บ backup กี่วัน', defaultValue: '14' },
    ],
  },

  // ===== Batch =====
  {
    title: 'Flush DNS',
    description: 'ล้าง DNS cache + re-register — first aid เวลาเว็บเข้าไม่ได้',
    language: 'batch',
    category: 'Batch',
    tags: ['dns', 'network', 'troubleshooting'],
    code: `@echo off
ipconfig /flushdns
ipconfig /registerdns
echo DNS cache flushed.
pause`,
  },
  {
    title: 'Reset network stack',
    description: 'reset Winsock + TCP/IP stack — แก้ปัญหา network เพี้ยน (ต้อง restart)',
    language: 'batch',
    category: 'Batch',
    tags: ['network', 'winsock', 'troubleshooting'],
    code: `@echo off
echo Resetting network stack... (run as Administrator)
netsh winsock reset
netsh int ip reset
ipconfig /release
ipconfig /renew
ipconfig /flushdns
echo.
echo Done. RESTART the computer to complete.
pause`,
  },
  {
    title: 'Map network drive',
    description: 'map drive ถาวรพร้อม credentials — ใช้ใน login script ได้',
    language: 'batch',
    category: 'Batch',
    tags: ['network-drive', 'smb', 'login-script'],
    code: `@echo off
net use {{DRIVE}}: /delete /y >nul 2>&1
net use {{DRIVE}}: \\\\{{SERVER}}\\{{SHARE}} /persistent:yes
if %errorlevel%==0 (echo Mapped {{DRIVE}}: to \\\\{{SERVER}}\\{{SHARE}}) else (echo FAILED - check credentials/path)
pause`,
    variables: [
      { name: 'DRIVE', description: 'ตัวอักษร drive', defaultValue: 'Z' },
      { name: 'SERVER', description: 'ชื่อ/IP file server', defaultValue: 'fileserver01' },
      { name: 'SHARE', description: 'ชื่อ share', defaultValue: 'shared' },
    ],
  },

  // ===== Printer =====
  {
    title: 'ZPL test label',
    description: 'ส่ง ZPL test label ตรงไป Zebra printer ผ่าน port 9100 (รันจากเครื่องที่ถึง printer ได้)',
    language: 'powershell',
    category: 'Printer',
    tags: ['zebra', 'zpl', 'label', 'printer'],
    code: `$zpl = @"
^XA
^FO50,50^A0N,40,40^FDTest Label^FS
^FO50,110^A0N,28,28^FDPrinter: {{PRINTER_IP}}^FS
^FO50,150^A0N,28,28^FD\$(Get-Date -Format 'yyyy-MM-dd HH:mm')^FS
^FO50,200^BY2^BCN,80,Y,N,N^FD123456789^FS
^XZ
"@
$client = New-Object System.Net.Sockets.TcpClient("{{PRINTER_IP}}", 9100)
$stream = $client.GetStream()
$bytes = [System.Text.Encoding]::ASCII.GetBytes($zpl)
$stream.Write($bytes, 0, $bytes.Length)
$stream.Close(); $client.Close()
Write-Host "Test label sent to {{PRINTER_IP}}:9100"`,
    variables: [{ name: 'PRINTER_IP', description: 'IP ของ Zebra printer', defaultValue: '192.168.1.200' }],
  },
  {
    title: 'Add TCP/IP printer port + printer',
    description: 'สร้าง TCP/IP port และติดตั้ง printer ด้วย driver ที่มีอยู่แล้ว',
    language: 'powershell',
    category: 'Printer',
    tags: ['printer', 'port', 'install'],
    code: `$ip = "{{PRINTER_IP}}"
$portName = "IP_$ip"
Add-PrinterPort -Name $portName -PrinterHostAddress $ip -ErrorAction SilentlyContinue
Add-Printer -Name "{{PRINTER_NAME}}" -DriverName "{{DRIVER_NAME}}" -PortName $portName
Write-Host "Printer '{{PRINTER_NAME}}' installed on $portName"
# ดู driver ที่มี: Get-PrinterDriver | Select Name`,
    variables: [
      { name: 'PRINTER_IP', description: 'IP printer', defaultValue: '192.168.1.201' },
      { name: 'PRINTER_NAME', description: 'ชื่อ printer ที่จะแสดง', defaultValue: 'Front Office Printer' },
      { name: 'DRIVER_NAME', description: 'ชื่อ driver (ต้องติดตั้งแล้ว)', defaultValue: 'HP Universal Printing PCL 6' },
    ],
  },
  {
    title: 'Clear print queue (เครื่อง remote ได้)',
    description: 'ล้าง print job ทั้งหมดบนเครื่อง local หรือ remote',
    language: 'powershell',
    category: 'Printer',
    tags: ['printer', 'queue', 'spooler'],
    code: `$computer = "{{COMPUTER}}"   # ใส่ . สำหรับเครื่องตัวเอง
Invoke-Command -ComputerName $computer -ScriptBlock {
  Stop-Service Spooler -Force
  Remove-Item "$env:SystemRoot\\System32\\spool\\PRINTERS\\*" -Force -ErrorAction SilentlyContinue
  Start-Service Spooler
  Write-Host "Print queue cleared on $env:COMPUTERNAME"
}`,
    variables: [{ name: 'COMPUTER', description: 'ชื่อเครื่อง (. = local)', defaultValue: '.' }],
  },
];
