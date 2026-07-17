import { z } from 'zod';

// ===== Script Library =====
export const ScriptLanguage = z.enum(['powershell', 'bash', 'batch', 'python', 'sql', 'other']);
export type ScriptLanguage = z.infer<typeof ScriptLanguage>;

export const ScriptVariableSchema = z.object({
  name: z.string().min(1),
  description: z.string().default(''),
  defaultValue: z.string().default(''),
});

export const ScriptSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string().default(''),
  language: ScriptLanguage,
  category: z.string().min(1),
  tags: z.array(z.string()).default([]),
  code: z.string(),
  variables: z.array(ScriptVariableSchema).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  usageCount: z.number().int().default(0),
});
export type Script = z.infer<typeof ScriptSchema>;

// ===== Downloads Hub =====
export const OsSchema = z.enum(['windows', 'macos', 'linux']);
export type Os = z.infer<typeof OsSchema>;

export const DownloadLinkSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  category: z.string().min(1),
  vendor: z.string().default(''),
  url: z.string().url(),
  version: z.string().optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  os: z.array(OsSchema).default([]),
  lastVerified: z.string().optional(),
  linkOk: z.boolean().optional(),
  notes: z.string().optional(),
});
export type DownloadLink = z.infer<typeof DownloadLinkSchema>;

// ===== Network =====
export const ipv4Regex = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

export const CidrSchema = z.string().regex(
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}\/(3[0-2]|[12]?\d)$/,
  'รูปแบบ CIDR ไม่ถูกต้อง เช่น 192.168.1.0/24'
);

export const ScanRequestSchema = z.object({
  cidr: CidrSchema.optional(),
  startIp: z.string().regex(ipv4Regex).optional(),
  endIp: z.string().regex(ipv4Regex).optional(),
  checkPorts: z.boolean().default(false),
}).refine((v) => v.cidr || (v.startIp && v.endIp), {
  message: 'ต้องระบุ CIDR หรือ start–end IP',
});
export type ScanRequest = z.infer<typeof ScanRequestSchema>;

export const ScanResultSchema = z.object({
  ip: z.string(),
  alive: z.boolean(),
  hostname: z.string().nullable(),
  mac: z.string().nullable(),
  vendor: z.string().nullable(),
  rttMs: z.number().nullable(),
  openPorts: z.array(z.number()).default([]),
});
export type ScanResult = z.infer<typeof ScanResultSchema>;
