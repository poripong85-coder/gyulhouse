import { checkPw, endSession, newId } from '@/lib/auth';
import { all, one, run, tx } from '@/lib/db';
import { forgetGifts } from '@/lib/gifts';
import { dropPhoto } from '@/lib/houses';
import { api, body, limit, needUser, Oops } from '@/lib/http';
import { won } from '@/lib/site';
import { balance } from '@/lib/wallet';

/* 탈퇴: 집, 사진, 방명록, 이메일과 이름을 지우고, 법으로 보관해야 하는 결제 기록만 남겨요. */
export const POST = api(async req => {
  const u = await needUser(), b = await body(req); limit('leave:' + u.id, 8, 15 * 60e3);
  if (!(await checkPw(typeof b.password === 'string' ? b.password.slice(0, 200) : '', one<{ pw: string }>('SELECT pw FROM users WHERE id=?', u.id)!.pw))) throw new Oops(401, '비밀번호가 맞지 않아요.');
  if (one("SELECT id FROM orders WHERE user_id=? AND status='canceling'", u.id)) throw new Oops(409, '취소를 처리하는 중이에요. 끝난 뒤에 다시 해 주세요.');
  if (one('SELECT 1 FROM goods WHERE user_id=? AND used>=2', u.id)) throw new Oops(409, '상점 물건의 환불을 처리하는 중이에요. 끝난 뒤에 다시 해 주세요.');
  if (one("SELECT 1 FROM adds WHERE user_id=? AND status='canceling'", u.id)) throw new Oops(409, '추가 결제의 취소를 처리하는 중이에요. 끝난 뒤에 다시 해 주세요.');
  if (one("SELECT 1 FROM gifts WHERE user_id=? AND status='canceling'", u.id)) throw new Oops(409, '선물 환불을 처리하는 중이에요. 끝난 뒤에 다시 해 주세요.');
  const left = balance(u.id); if (left > 0 && b.giveUp !== true) throw new Oops(409, `충전금 ${won(left)}이 남아 있어요. 먼저 돌려받거나, 돌려받지 않겠다고 표시해 주세요.`);
  for (const r of all<{ id: string }>('SELECT r.id FROM rooms r JOIN houses h ON h.id=r.house_id WHERE h.user_id=?', u.id)) await dropPhoto(r.id);
  tx(() => { run("UPDATE codes SET memo='' WHERE order_id IN (SELECT id FROM orders WHERE user_id=?)", u.id); run('DELETE FROM houses WHERE user_id=?', u.id); run("DELETE FROM asks WHERE user_id=? AND kind='idea'", u.id); run('DELETE FROM sessions WHERE user_id=?', u.id); run('DELETE FROM resets WHERE user_id=?', u.id); run("DELETE FROM orders WHERE user_id=? AND status='pending'", u.id); run("DELETE FROM adds WHERE user_id=? AND status='pending'", u.id); forgetGifts(u.id); run('DELETE FROM goods WHERE user_id=?', u.id); run("DELETE FROM buys WHERE user_id=? AND status='pending'", u.id); run("DELETE FROM charges WHERE user_id=? AND status='pending'", u.id); if (balance(u.id) > 0) run("INSERT INTO wallet(id,user_id,delta,why,ref,created) VALUES(?,?,?,'giveup','',?)", newId(18), u.id, -balance(u.id), Date.now()); run("UPDATE users SET email='left-'||id, name='탈퇴한 회원', pw=? WHERE id=?", '00:' + '00'.repeat(64), u.id); });
  await endSession();
});
