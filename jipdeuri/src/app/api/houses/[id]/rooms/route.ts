import { rm, writeFile } from 'node:fs/promises';
import { newId } from '@/lib/auth';
import { one, run, tx } from '@/lib/db';
import { entryOpen, ownHouse, photoPath } from '@/lib/houses';
import { api, limit, needUser, Oops, text } from '@/lib/http';
import { cleanPhoto } from '@/lib/photo';

export const POST = api<{ id: string }>(async (req, p) => {
  const u = await needUser(), h = ownHouse(p.id, u.id); limit('photo:' + u.id, 60, 36e5);
  const { jpg, form } = await cleanPhoto(req), kind = form.get('kind') === 'door' ? 'door' : 'room', name = kind === 'door' ? '현관문' : text(form.get('name'), 12) || '우리 공간', memo = text(form.get('memo'), 300), id = newId();
  if (kind === 'door' && h.plan === 'taste') throw new Oops(409, '우리 집 문 사진은 1년 이용권에서 쓸 수 있어요.');
  if (kind === 'door' && !entryOpen(h)) throw new Oops(409, '우리 집 문 사진은 ‘입구 바꾸기’를 더하면 쓸 수 있어요.');
  await writeFile(photoPath(id), jpg);
  try { tx(() => {
    const n = one<{ n: number; m: number }>('SELECT count(*) n, coalesce(max(pos),0) m FROM rooms WHERE house_id=? AND kind=?', h.id, kind)!;
    if (kind === 'door' && n.n) throw new Oops(409, '현관문은 하나만 만들 수 있어요. 사진을 바꿔 주세요.');
    if (n.n >= h.rooms_max) throw new Oops(409, `이 집에는 공간을 ${h.rooms_max}개까지 만들 수 있어요.${h.plan === 'taste' ? '' : ' ‘더 담고 싶나요?’에서 늘릴 수 있어요.'}`);
    run('INSERT INTO rooms(id,house_id,pos,kind,name,memo,photo) VALUES(?,?,?,?,?,?,1)', id, h.id, n.m + 1, kind, name, memo);
  }); } catch (e) { await rm(photoPath(id), { force: true }); throw e; }
  return { id };
});
