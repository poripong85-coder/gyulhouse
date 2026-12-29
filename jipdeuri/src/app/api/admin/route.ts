import { addPaid, cancelAdd, dropAdd } from '@/lib/adds';
import { adminLogin, adminLogout, adminReady, makeReset } from '@/lib/auth';
import { makeCodes, tidy, voidCode } from '@/lib/codes';
import { one, run } from '@/lib/db';
import { cancelGift, dropGift, giftPaid } from '@/lib/gifts';
import { api, body, limit, needAdmin, Oops, text } from '@/lib/http';
import { bankPaid, cancel, dropBank } from '@/lib/pay';
import { PLANS, siteUrl, type Item } from '@/lib/site';
import { isModel, setModel } from '@/lib/models';
import { setTaste } from '@/lib/taste';
import { refundGood } from '@/lib/goodspay';
import { chargePaid, dropCharge, refundWallet } from '@/lib/wallet';

export const POST = api(async req => {
  const b = await body(req);
  if (b.do === 'login') {
    limit('admin', 20, 15 * 60e3);
    if (!adminReady()) throw new Oops(503, '서버 설정에 ADMIN_PASSWORD를 12자 이상으로 넣어 주세요.');
    if (!(await adminLogin(typeof b.password === 'string' ? b.password : ''))) throw new Oops(401, '비밀번호가 맞지 않아요.');
    return;
  }
  await needAdmin();
  if (b.do === 'logout') return adminLogout();
  if (b.do === 'refund') {
    const reason = text(b.reason, 100); if (!reason) throw new Oops(400, '환불하는 까닭을 적어 주세요.');
    await cancel(String(b.order), { admin: reason }); return;
  }
  if (b.do === 'bank-paid') { bankPaid(String(b.order)); return; }
  if (b.do === 'bank-drop') { if (!dropBank(String(b.order))) throw new Oops(404, '이미 처리한 신청이에요.'); return; }
  if (b.do === 'add-paid') { addPaid(String(b.order)); return; }
  if (b.do === 'add-drop') { if (!dropAdd(String(b.order))) throw new Oops(404, '이미 처리한 신청이에요.'); return; }
  if (b.do === 'add-refund') { await cancelAdd(String(b.order)); return; }
  if (b.do === 'gift-paid') { giftPaid(String(b.order)); return; }
  if (b.do === 'gift-drop') { if (!dropGift(String(b.order))) throw new Oops(404, '이미 처리한 신청이에요.'); return; }
  if (b.do === 'gift-refund') { cancelGift(String(b.order)); return; }
  if (b.do === 'charge-paid') { chargePaid(String(b.order)); return; }
  if (b.do === 'charge-drop') { if (!dropCharge(String(b.order))) throw new Oops(404, '이미 처리한 신청이에요.'); return; }
  if (b.do === 'goods-refund') { await refundGood(String(b.user), String(b.item), true); return; }
  if (b.do === 'wallet-refund') { refundWallet(String(b.user), Number(b.amount)); return; }
  if (b.do === 'reset') {
    const u = one<{ id: string }>('SELECT u.id FROM users u JOIN orders o ON o.user_id=u.id WHERE o.id=?', String(b.order)) ?? one<{ id: string }>('SELECT id FROM users WHERE email=?', text(b.email, 200).toLowerCase());
    if (!u) throw new Oops(404, '그 이메일로 가입한 분이 없어요.');
    return { link: siteUrl() + '/reset/' + makeReset(u.id) };
  }
  if (b.do === 'codes') {
    const n = Number(b.count), won = Number(b.amount);
    if (b.plan !== 'renew' && !Object.hasOwn(PLANS, String(b.plan))) throw new Oops(400, '이용권 종류를 골라 주세요.');
    if (!Number.isInteger(n) || n < 1 || n > 50) throw new Oops(400, '한 번에 1장부터 50장까지 만들 수 있어요.');
    if (b.amount === '' || b.amount == null || !Number.isInteger(won) || won < 0 || won > 1e6) throw new Oops(400, '한 장 값을 숫자로 적어 주세요. 선물이면 0이에요.');
    return { codes: makeCodes(b.plan as Item, n, won, text(b.memo, 100)) };
  }
  if (b.do === 'taste') { const max = Number(b.max); if (b.max === '' || !Number.isInteger(max) || max < 0 || max > 10000) throw new Oops(400, '받을 인원을 숫자로 적어 주세요.'); setTaste(b.on === true, max); return; }
  if (b.do === 'answer') { const t = text(b.text, 2000); if (!t) throw new Oops(400, '답변을 적어 주세요.'); if (!run('UPDATE asks SET answer=?, answered_at=?, seen=0 WHERE id=?', t, Date.now(), String(b.id))) throw new Oops(404, '글을 찾지 못했어요.'); return; }
  if (b.do === 'model') { if (!isModel(b.model)) throw new Oops(400, 'AI를 골라 주세요.'); setModel(b.model); return; }
  if (b.do === 'void') return voidCode(tidy(b.code));
  throw new Oops(400, '잘못된 요청이에요.');
});
