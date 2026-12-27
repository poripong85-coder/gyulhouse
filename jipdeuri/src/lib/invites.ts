import { newId } from './auth';
import { all, one, run, tx } from './db';
import { ownHouse } from './houses';
import { Oops, text } from './http';
import { INVITES, isOver, LOOKS, today, type Invite, type Look } from './invite';

type Row = Omit<Invite, 'shown'> & { house_id: string; shown: number };
const tidy = ({ id, title, day, time, place, note, look, shown }: Row): Invite => ({ id, title, day, time, place, note, look, shown: !!shown });
export const invitesOf = (house: string) => all<Row>('SELECT * FROM invites WHERE house_id=? ORDER BY created DESC', house).map(tidy);
/* 손님이 집에 왔을 때 띄울 초대장. 날짜가 지나면 저절로 안 보여요. */
export function inviteNow(house: string): Invite | null { const r = one<Row>('SELECT * FROM invites WHERE house_id=? AND shown=1', house); return r && !isOver(r) ? tidy(r) : null; }

function mine(house: string, user: string) { const h = ownHouse(house, user); if (h.plan === 'taste') throw new Oops(409, '초대장은 이용권으로 지은 집에서 만들 수 있어요.'); return h; }
function own(id: string, user: string) { const r = one<Row>('SELECT * FROM invites WHERE id=?', id); if (!r) throw new Oops(404, '초대장을 찾지 못했어요.'); mine(r.house_id, user); return r; }
function read(b: Record<string, unknown>) {
  const title = text(b.title, 30).replace(/\s+/g, ' '), day = text(b.day, 10), time = day ? text(b.time, 5) : '', place = text(b.place, 60).replace(/\s+/g, ' '), note = text(b.note, 200), look = String(b.look);
  if (!title) throw new Oops(400, '초대장 제목을 적어 주세요.');
  if (day && (!/^20\d\d-\d\d-\d\d$/.test(day) || !(Date.parse(day + 'T00:00:00Z') > 0) || new Date(day + 'T00:00:00Z').toISOString().slice(0, 10) !== day)) throw new Oops(400, '날짜를 다시 골라 주세요.');
  if (day && day < today()) throw new Oops(400, '지난 날짜예요. 오늘이나 앞으로 올 날을 골라 주세요.');
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Oops(400, '시간을 다시 골라 주세요.');
  if (!Object.hasOwn(LOOKS, look)) throw new Oops(400, '초대장 색을 골라 주세요.');
  return { title, day, time, place, note, look: look as Look };
}
/* 집 한 채에 하나만 띄워요. 새로 띄우면 앞의 것은 내려가요. */
const show = (house: string, id: string) => run('UPDATE invites SET shown=(id=?) WHERE house_id=?', id, house);
export function saveInvite(user: string, b: Record<string, unknown>) {
  const old = b.id ? own(String(b.id), user) : null, house = old ? old.house_id : mine(String(b.house), user).id, v = read(b), id = old?.id ?? newId();
  tx(() => {
    if (old) run('UPDATE invites SET title=?,day=?,time=?,place=?,note=?,look=? WHERE id=?', v.title, v.day, v.time, v.place, v.note, v.look, id);
    else {
      if (one<{ n: number }>('SELECT count(*) n FROM invites WHERE house_id=?', house)!.n >= INVITES) throw new Oops(409, `초대장은 집마다 ${INVITES}장까지 둘 수 있어요. 지난 초대장을 지워 주세요.`);
      run('INSERT INTO invites(id,house_id,title,day,time,place,note,look,created) VALUES(?,?,?,?,?,?,?,?,?)', id, house, v.title, v.day, v.time, v.place, v.note, v.look, Date.now());
    }
    if (b.show === true) show(house, id);
  });
  return invitesOf(house);
}
export function showInvite(user: string, id: string, on: boolean) {
  const r = own(id, user); if (on && isOver(r)) throw new Oops(409, '날짜가 지난 초대장이에요. 날짜를 바꾼 뒤 띄워 주세요.');
  tx(() => { if (on) show(r.house_id, id); else run('UPDATE invites SET shown=0 WHERE id=?', id); }); return invitesOf(r.house_id);
}
export function dropInvite(user: string, id: string) { const r = own(id, user); run('DELETE FROM invites WHERE id=?', id); return invitesOf(r.house_id); }
