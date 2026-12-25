import type { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

export const DATA_DIR = path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR || './data');
export const PHOTO_DIR = path.join(DATA_DIR, 'photos');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pw TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), plan TEXT NOT NULL, amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', payment_key TEXT, method TEXT, house_id TEXT, created INTEGER NOT NULL, paid_at INTEGER, canceled_at INTEGER);
CREATE TABLE IF NOT EXISTS houses(id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, user_id TEXT NOT NULL REFERENCES users(id), order_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL, config TEXT NOT NULL, rooms_max INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'draft', created INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY, house_id TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE, pos INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'room', name TEXT NOT NULL,
  memo TEXT NOT NULL DEFAULT '', photo INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'photo', error TEXT NOT NULL DEFAULT '', art TEXT,
  draws INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0, started INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, house_id TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE, name TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS rooms_house ON rooms(house_id, pos);
CREATE INDEX IF NOT EXISTS notes_house ON notes(house_id, created);`;

const g = globalThis as { __jipdb?: DatabaseSync };
export function db(): DatabaseSync {
  if (!g.__jipdb) {
    mkdirSync(PHOTO_DIR, { recursive: true });
    const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
    const d = new DatabaseSync(path.join(DATA_DIR, 'jipdeuri.db'));
    d.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;' + SCHEMA);
    /* 현관문 칸이 생기기 전에 만든 데이터 */
    if (!d.prepare('PRAGMA table_info(rooms)').all().some(c => c.name === 'kind')) d.exec("ALTER TABLE rooms ADD COLUMN kind TEXT NOT NULL DEFAULT 'room'");
    g.__jipdb = d;
  }
  return g.__jipdb;
}
type V = string | number | null;
export const one = <T>(sql: string, ...a: V[]) => db().prepare(sql).get(...a) as T | undefined;
export const all = <T>(sql: string, ...a: V[]) => db().prepare(sql).all(...a) as T[];
export const run = (sql: string, ...a: V[]) => Number(db().prepare(sql).run(...a).changes);
export function tx<T>(fn: () => T): T { const d = db(); d.exec('BEGIN IMMEDIATE'); try { const r = fn(); d.exec('COMMIT'); return r; } catch (e) { d.exec('ROLLBACK'); throw e; } }
