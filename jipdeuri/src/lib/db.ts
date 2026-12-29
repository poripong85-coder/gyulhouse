import type { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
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
  draws INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0, started INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, base INTEGER NOT NULL DEFAULT -1);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, house_id TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE, name TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS resets(token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS codes(code TEXT PRIMARY KEY, plan TEXT NOT NULL, amount INTEGER NOT NULL, memo TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL,
  order_id TEXT UNIQUE REFERENCES orders(id), used_at INTEGER, void_at INTEGER);
CREATE TABLE IF NOT EXISTS charges(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), amount INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending', payer TEXT NOT NULL, method TEXT NOT NULL, created INTEGER NOT NULL, paid_at INTEGER);
CREATE TABLE IF NOT EXISTS wallet(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), delta INTEGER NOT NULL, why TEXT NOT NULL, ref TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS goods(user_id TEXT NOT NULL REFERENCES users(id), item TEXT NOT NULL, price INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, PRIMARY KEY(user_id, item));
CREATE TABLE IF NOT EXISTS buys(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), items TEXT NOT NULL, amount INTEGER NOT NULL, back INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'pending', payment_key TEXT NOT NULL, method TEXT NOT NULL, created INTEGER NOT NULL, paid_at INTEGER);
CREATE TABLE IF NOT EXISTS adds(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), house_id TEXT NOT NULL, rooms INTEGER NOT NULL, door INTEGER NOT NULL, amount INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending', payment_key TEXT, method TEXT NOT NULL, was TEXT, created INTEGER NOT NULL, paid_at INTEGER, canceled_at INTEGER);
CREATE INDEX IF NOT EXISTS adds_house ON adds(house_id);
CREATE TABLE IF NOT EXISTS gifts(id TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, user_id TEXT NOT NULL REFERENCES users(id), plan TEXT NOT NULL, amount INTEGER NOT NULL, payer TEXT NOT NULL, to_name TEXT NOT NULL, from_name TEXT NOT NULL, note TEXT NOT NULL, look TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', code TEXT UNIQUE REFERENCES codes(code), created INTEGER NOT NULL, paid_at INTEGER, canceled_at INTEGER);
CREATE INDEX IF NOT EXISTS gifts_user ON gifts(user_id, created);
CREATE TABLE IF NOT EXISTS ai(id INTEGER PRIMARY KEY, model TEXT NOT NULL, won REAL NOT NULL, ok INTEGER NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS hits(day TEXT NOT NULL, step TEXT NOT NULL, src TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(day,step,src));
CREATE INDEX IF NOT EXISTS wallet_user ON wallet(user_id);
CREATE INDEX IF NOT EXISTS rooms_house ON rooms(house_id, pos);
CREATE TABLE IF NOT EXISTS invites(id TEXT PRIMARY KEY, house_id TEXT NOT NULL REFERENCES houses(id) ON DELETE CASCADE, title TEXT NOT NULL, day TEXT NOT NULL, time TEXT NOT NULL, place TEXT NOT NULL, note TEXT NOT NULL, look TEXT NOT NULL, shown INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS invites_house ON invites(house_id, created);
CREATE INDEX IF NOT EXISTS notes_house ON notes(house_id, created);
CREATE TABLE IF NOT EXISTS asks(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL, answer TEXT, answered_at INTEGER, seen INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS asks_user ON asks(user_id, created);`;

const g = globalThis as { __jipdb?: DatabaseSync };
export function db(): DatabaseSync {
  if (!g.__jipdb) {
    mkdirSync(PHOTO_DIR, { recursive: true });
    const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
    const d = new DatabaseSync(path.join(DATA_DIR, 'jipdeuri.db'));
    d.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;' + SCHEMA);
    /* 현관문 칸이 생기기 전에 만든 데이터 */
    if (!d.prepare('PRAGMA table_info(rooms)').all().some(c => c.name === 'kind')) d.exec("ALTER TABLE rooms ADD COLUMN kind TEXT NOT NULL DEFAULT 'room'");
    /* 보여 줄 공간을 고르기 전에 만든 데이터. 이때 공간 수도 4→6개, 8→12개로 늘었어요. */
    if (!d.prepare('PRAGMA table_info(rooms)').all().some(c => c.name === 'hidden')) d.exec('BEGIN; ALTER TABLE rooms ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0; UPDATE houses SET rooms_max=CASE rooms_max WHEN 4 THEN 6 WHEN 8 THEN 12 ELSE rooms_max END; COMMIT;');
    /* base: 맛보기에서 넘어온 공간이면 그때까지 AI로 그린 횟수, 아니면 -1. 이용권으로 새로 그린 것이 있는지 가릴 때 써요. */
    if (!d.prepare('PRAGMA table_info(rooms)').all().some(c => c.name === 'base')) d.exec('ALTER TABLE rooms ADD COLUMN base INTEGER NOT NULL DEFAULT -1');
    /* buy: 카카오페이로 바로 산 물건이면 그 결제 번호(buys.id). 충전금으로 산 물건은 비어 있어요. */
    if (!d.prepare('PRAGMA table_info(goods)').all().some(c => c.name === 'buy')) d.exec('ALTER TABLE goods ADD COLUMN buy TEXT');
    g.__jipdb = d; backup(); setInterval(() => backup(), 36e5).unref();
  }
  return g.__jipdb;
}
/* 하루 한 번 데이터베이스를 통째로 복사해 최근 7일치를 남겨요. 서버 디스크 사본은 쓰는 도중에 찍히면 깨질 수 있어서 따로 만들어요. */
export const BACKUP_DIR = path.join(DATA_DIR, 'backup');
export function backup(force = false) {
  try {
    mkdirSync(BACKUP_DIR, { recursive: true });
    const f = path.join(BACKUP_DIR, new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10) + '.db'), old = readdirSync(BACKUP_DIR).filter(n => /^\d{4}-\d\d-\d\d\.db$/.test(n)).sort();
    if (!force && old.includes(path.basename(f))) return f;
    rmSync(f + '.tmp', { force: true }); g.__jipdb!.prepare('VACUUM INTO ?').run(f + '.tmp'); renameSync(f + '.tmp', f);
    for (const n of [...new Set([...old, path.basename(f)])].slice(0, -7)) rmSync(path.join(BACKUP_DIR, n), { force: true });
    return f;
  } catch (e) { console.error('backup failed', e); return null; }
}
type V = string | number | null;
export const one = <T>(sql: string, ...a: V[]) => db().prepare(sql).get(...a) as T | undefined;
export const all = <T>(sql: string, ...a: V[]) => db().prepare(sql).all(...a) as T[];
export const run = (sql: string, ...a: V[]) => Number(db().prepare(sql).run(...a).changes);
export function tx<T>(fn: () => T): T { const d = db(); d.exec('BEGIN IMMEDIATE'); try { const r = fn(); d.exec('COMMIT'); return r; } catch (e) { d.exec('ROLLBACK'); throw e; } }
