// Bundle Monaco ไว้ในแอปเอง (ไม่โหลดจาก CDN) — ใช้งานได้บน LAN ที่ไม่มี internet
import * as monaco from 'monaco-editor';
import { loader } from '@monaco-editor/react';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';

self.MonacoEnvironment = {
  getWorker: () => new editorWorker(),
};

loader.config({ monaco });

export const MONACO_LANGUAGE: Record<string, string> = {
  powershell: 'powershell',
  bash: 'shell',
  batch: 'bat',
  python: 'python',
  sql: 'sql',
  other: 'plaintext',
};

export const FILE_EXTENSION: Record<string, string> = {
  powershell: 'ps1',
  bash: 'sh',
  batch: 'bat',
  python: 'py',
  sql: 'sql',
  other: 'txt',
};
