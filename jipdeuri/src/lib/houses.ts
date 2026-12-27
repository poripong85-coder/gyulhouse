import { rm } from 'node:fs/promises';
import path from 'node:path';
import { DOORS, GUIDES } from '@/engine/house.js';
import { all, one, PHOTO_DIR, run } from './db';
import { Oops } from './http';
import { DRAWS_PER_ROOM, onSale, TASTE_BYE } from './site';
import { doorOf } from './door';
import type { House, HouseConfig, HouseView, RoomArt, RoomView } from './types';

type HouseRow = { id: string; slug: string; user_id: string; name: string; config: string; rooms_max: number; status: 'draft' | 'open'; expires: number; paid: string; plan: string };
export type RoomRow = { id: string; house_id: string; pos: number; kind: 'room' | 'door'; name: string; memo: string; photo: number; status: RoomView['status']; error: string; art: string | null; draws: number; attempts: number; started: number; hidden: number };
const SQL = 'SELECT h.*, o.status AS paid, o.plan FROM houses h JOIN orders o ON o.id=h.order_id WHERE ';
export const photoPath = (roomId: string) => path.join(PHOTO_DIR, roomId.replace(/[^a-z0-9]/g, '') + '.jpg');

export function ownHouse(id: string, userId: string) { const h = one<HouseRow>(SQL + 'h.id=? AND h.user_id=?', id, userId); if (!h || h.paid !== 'paid') throw new Oops(404, '집을 찾지 못했어요.'); return h; }
export function ownRoom(id: string, userId: string) { const r = one<RoomRow>('SELECT * FROM rooms WHERE id=?', id); if (!r) throw new Oops(404, '공간을 찾지 못했어요.'); return { room: r, house: ownHouse(r.house_id, userId) }; }
export const roomsOf = (id: string) => {
  /* 그리는 도중 서버가 꺼졌다면 다시 그릴 수 있게 풀어 줘요. */
  run("UPDATE rooms SET status=CASE WHEN art IS NULL THEN 'failed' ELSE 'done' END, error='그리다가 멈췄어요. 다시 눌러 주세요.' WHERE house_id=? AND status='drawing' AND started<?", id, Date.now() - 12 * 60e3);
  return all<RoomRow>('SELECT * FROM rooms WHERE house_id=? ORDER BY pos', id);
};
/* 문을 고르기 전에 만든 집('plain')은 아파트 문으로 */
const configOf = (s: string) => { const c = JSON.parse(s) as HouseConfig;
  /* 이제 없는 친구(아보카도)를 골랐던 집은 귤이 맞아요. 직접 지은 이름은 그대로 둬요. */
  if (!Object.hasOwn(GUIDES, c.guide.kind)) c.guide = { kind: 'gyul', name: c.guide.name === '아보카도' ? '귤' : c.guide.name, color: GUIDES.gyul.colors[0] };
  return Object.hasOwn(DOORS, c.door) || c.door === 'photo' ? c : { ...c, door: 'apt' as const }; };
/* 이 공간을 AI로 몇 번 더 그릴 수 있는지. 맛보기는 한 번, 이용권은 처음 그림과 다시 그리기 한 번이에요. */
export const drawsLeft = (h: Pick<HouseRow, 'plan'>, r: Pick<RoomRow, 'draws'>) => Math.max(0, (h.plan === 'taste' ? 1 : DRAWS_PER_ROOM) - r.draws);
/* 나무 문과 문 사진을 쓸 수 있는지. 예전 이용권에는 들어 있고, 지금은 '입구 바꾸기'를 더해야 해요. */
export const entryOpen = (h: Pick<HouseRow, 'id' | 'plan'>) => h.plan === 'small' || h.plan === 'big' || onSale(h.plan) && !!one("SELECT 1 FROM adds WHERE house_id=? AND door=1 AND status='paid'", h.id);
/* 집들이를 한 번 열면 고른 입구가 정해져요. 그 뒤에 바꾸려면 '입구 바꾸기'가 필요해요. */
export const doorLocked = (h: Pick<HouseRow, 'id' | 'plan' | 'config'>) => onSale(h.plan) && !!(JSON.parse(h.config) as HouseConfig).fixed && !entryOpen(h);
export const PLUS_DOORS = ['wood', 'photo'];
export function houseView(h: HouseRow): HouseView {
  const all = roomsOf(h.id).map(r => ({ kind: r.kind, v: { id: r.id, name: r.name, memo: r.memo, status: r.status, error: r.error, hasPhoto: !!r.photo, draws: r.draws, left: drawsLeft(h, r), hidden: !!r.hidden, art: r.art ? JSON.parse(r.art) as RoomArt : null } }));
  return { id: h.id, slug: h.slug, name: h.name, status: h.status, roomsMax: h.rooms_max, taste: h.plan === 'taste', locked: doorLocked(h), entry: entryOpen(h), expires: h.expires, config: configOf(h.config),
    rooms: all.filter(r => r.kind === 'room').map(r => r.v), door: all.find(r => r.kind === 'door')?.v ?? null };
}
/* 맛보기 집에는 방명록이 없어서, 헤어질 때 하는 말도 달라요. */
export function toHouse(v: HouseView): House { return { name: v.name, ...v.config, ending: v.config.ending || (v.taste ? TASTE_BYE : ''), door: doorOf(v), rooms: v.rooms.filter(r => r.art && !r.hidden).map(r => ({ ...r.art!, id: r.id, name: r.name })) }; }
export function bySlug(slug: string, viewer?: string) {
  const h = one<HouseRow>(SQL + 'h.slug=?', slug); if (!h || h.paid !== 'paid') return null;
  const owner = h.user_id === viewer;
  if (!owner && (h.status !== 'open' || h.expires < Date.now())) return null;
  return { house: houseView(h), owner };
}
export async function dropPhoto(roomId: string) { await rm(photoPath(roomId), { force: true }); run('UPDATE rooms SET photo=0 WHERE id=?', roomId); }
