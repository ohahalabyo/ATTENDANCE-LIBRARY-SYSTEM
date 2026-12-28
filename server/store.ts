import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createSeedDatabase, type DatabaseSchema } from './seed';
import type { UserAccount, UserRole } from '../src/types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'campusledger.json');

let dbCache: DatabaseSchema | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDb(): DatabaseSchema {
  if (dbCache) return dbCache;
  ensureDir();
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.books)) {
        if (!parsed.sessions) parsed.sessions = {};
        if (!parsed.audit) parsed.audit = [];
        dbCache = parsed;
        return dbCache;
      }
    } catch {
      // Fall through to re-seed if file is corrupted
    }
  }
  const seed = createSeedDatabase();
  dbCache = seed;
  saveDb(seed);
  return dbCache;
}

export function saveDb(db: DatabaseSchema): void {
  ensureDir();
  dbCache = db;
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function sanitizeUser(user: UserAccount): UserAccount {
  const { password: _password, ...rest } = user;
  return rest;
}

export function generateSessionToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

export function generateQrToken(id: string): string {
  const num = id.slice(-4).padStart(4, '0');
  const rand = crypto.randomInt(1000, 9999);
  return `CL26-${num}-${rand}`;
}

export function generateNextStudentId(db: DatabaseSchema): string {
  const studentNums = db.users
    .map((u) => u.id)
    .filter((id) => /^2026\d{4}$/.test(id))
    .map((id) => parseInt(id.slice(4), 10))
    .filter((n) => n >= 1000 && n < 9000);
  const maxNum = studentNums.length > 0 ? Math.max(...studentNums) : 1009;
  const next = maxNum + 1;
  return `2026${String(next).padStart(4, '0')}`;
}

export function logAudit(
  db: DatabaseSchema,
  actor: { id: string; fullName: string; role: UserRole },
  action: string,
  detail: string
): void {
  db.audit.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action,
    detail,
  });
  if (db.audit.length > 200) {
    db.audit = db.audit.slice(0, 200);
  }
}

export function isValidCampusId(id: string): boolean {
  return /^2026\d{4,}$/.test(id.trim());
}

export function extractStudentIdFromQr(payload: string): { id: string; token?: string } | null {
  const trimmed = payload.trim();
  if (!trimmed) return null;
  if (trimmed.includes('|')) {
    const parts = trimmed.split('|').map((p) => p.trim());
    if (parts[0] === 'CAMPUSLEDGER' && parts[1] && /^2026\d{4,}$/.test(parts[1])) {
      return { id: parts[1], token: parts[2] };
    }
  }
  const match = trimmed.match(/2026\d{4,}/);
  if (match) {
    return { id: match[0] };
  }
  return null;
}
