import { DOORS, GUIDES, HOMES } from '@/engine/house.js';
import { all, run, tx } from '@/lib/db';
import { doorLocked, dropPhoto, entryOpen, houseView, ownHouse, PLUS_DOORS } from '@/lib/houses';
import { api, body, needUser, Oops, text } from '@/lib/http';
import type { HouseConfig } from '@/lib/types';
import { onSale, TASTE_DAYS } from '@/lib/site';
import { putOn } from '@/lib/wallet';

type P = { id: string };
export const GET = api<P>(async (_req, p) => houseView(ownHouse(p.id, (await needUser()).id)));
export const PATCH = api<P>(async (req, p) => {
  const h = ownHouse(p.id, (await needUser()).id), b = await body(req);
  if ('name' in b) {
    const g = (b.guide || {}) as Record<string, unknown>, name = text(b.name, 20), kind = Object.hasOwn(GUIDES, String(g.kind)) ? String(g.kind) : 'cat';
    if (!name) throw new Oops(400, '집 이름을 적어 주세요.');
    const c: HouseConfig = { owner: text(b.owner, 12), sub: text(b.sub, 40), door: b.door === 'photo' || Object.hasOwn(DOORS, String(b.door)) ? b.door as HouseConfig['door'] : 'apt', home: Object.hasOwn(HOMES, String(b.home)) ? String(b.home) : 'apt', ending: text(b.ending, 160),
      guide: { kind, name: text(g.name, 8) || GUIDES[kind as keyof typeof GUIDES].name, color: /^#[0-9a-fA-F]{6}$/.test(String(g.color)) ? String(g.color) : GUIDES[kind as keyof typeof GUIDES].colors[0] } };
    const old = JSON.parse(h.config) as HouseConfig, free = entryOpen(h), moved = c.door !== old.door;
    if (moved && !free && PLUS_DOORS.includes(c.door)) throw new Oops(409, h.plan === 'taste' ? '맛보기에서는 아파트 문과 주택 문을 고를 수 있어요.' : '‘입구 바꾸기’를 더하면 고를 수 있는 문이에요.');
    if (moved && doorLocked(h)) throw new Oops(409, '집들이를 연 뒤에는 ‘입구 바꾸기’를 더해야 입구를 바꿀 수 있어요.');
    /* 집 바깥 모습은 입구를 따라가요. 우리 집 문 사진을 쓸 때만 따로 골라요. */
    if (c.door !== 'photo') c.home = moved ? DOORS[c.door].home : old.home;
    if (old.fixed) c.fixed = true;
    tx(() => { c.wear = 'wear' in b ? putOn(h.user_id, b.wear) : (JSON.parse(h.config) as HouseConfig).wear; run('UPDATE houses SET name=?, config=? WHERE id=?', name, JSON.stringify(c), h.id); });
  }
  if (b.status === 'open') {
    const rooms = all<{ id: string; kind: string; status: string; art: string | null; hidden: number }>('SELECT id,kind,status,art,hidden FROM rooms WHERE house_id=?', h.id);
    if (rooms.some(r => r.status === 'drawing')) throw new Oops(409, '아직 그리는 공간이 있어요. 다 그리면 열어 주세요.');
    if (!rooms.some(r => r.art && r.kind === 'room' && !r.hidden)) throw new Oops(409, '보여 줄 공간이 하나는 있어야 열 수 있어요.');
    /* 맛보기는 처음 연 날부터 세요. 닫았다 다시 열어도 늘어나지 않아요. */
    run("UPDATE houses SET status='open', expires=min(expires,?) WHERE id=?", h.plan === 'taste' ? Date.now() + TASTE_DAYS * 864e5 : h.expires, h.id);
    if (onSale(h.plan)) run("UPDATE houses SET config=json_set(config,'$.fixed',json('true')) WHERE id=?", h.id);
    /* 집이 완성되면 원본 사진은 남기지 않아요. */
    for (const r of rooms) if (r.art) await dropPhoto(r.id);
  }
  if (b.status === 'draft') run("UPDATE houses SET status='draft' WHERE id=?", h.id);
  return houseView(ownHouse(h.id, h.user_id));
});
