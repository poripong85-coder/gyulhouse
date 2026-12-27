import { newId } from './auth';
import { all, one, run, tx } from './db';
import { Oops } from './http';
import { approve, kakaoBack, openKakao } from './pay';
import { amountOf, balance, move, type Charge } from './wallet';

/* 코인을 카카오페이로 충전하고, 남은 코인을 결제한 카카오페이로 바로 돌려줘요. 장부(wallet)는 원으로 적고 화면에서만 코인으로 보여요. */
const mine = (user: string) => all<Charge>("SELECT * FROM charges WHERE user_id=? AND status='paid' AND method LIKE 'kakao%' ORDER BY paid_at DESC, id", user);
/* 지금 단추 하나로 돌려받을 수 있는 금액. 계좌이체로 충전한 만큼은 빠져요. 환불을 확인하는 중인 금액(moving)은 이미 잔액에서 뺐어요. */
export const refundable = (user: string) => { const l = mine(user); return { now: Math.min(Math.max(0, balance(user)), l.reduce((n, c) => n + c.amount - c.back - c.moving, 0)), stuck: l.reduce((n, c) => n + c.moving, 0) }; };

export async function startCharge(user: string, v: unknown, mobile: boolean) {
  const amount = amountOf(v), id = 'chg_' + newId(18), r = await openKakao({ id, user, name: `온라인 집들이 ${amount / 100}코인`, amount, mobile, to: 'shop' });
  run('INSERT INTO charges(id,user_id,amount,payer,method,payment_key,created) VALUES(?,?,?,?,?,?,?)', id, user, amount, '', r.method, r.key, Date.now());
  return r.url;
}
export async function confirmCharge(id: string, token: string) {
  const c = one<Charge>("SELECT * FROM charges WHERE id=? AND method LIKE 'kakao%'", id); if (!c) throw new Oops(404, '주문을 찾지 못했어요.');
  if (c.status === 'paid') return;
  if (!(await approve(c, token))) throw new Oops(402, '결제가 끝나지 않았어요. 카카오페이 내역을 확인하고, 결제됐다면 문의해 주세요.');
  tx(() => { if (run("UPDATE charges SET status='paid', paid_at=? WHERE id=? AND status='pending'", Date.now(), id)) move(c.user_id, c.amount, 'charge', id); });
}

/* 한 사람의 환불이 동시에 두 번 돌지 않게 줄을 세워요. 서버는 한 대예요. */
const busy = new Set<string>();
/* 먼저 코인을 빼 두고 카카오페이에 환불을 부탁해요. 확실히 실패하면 코인을 되돌리고, 답을 못 받으면 moving에 남겨 다음에 확인부터 해요. */
export async function refundCoins(user: string): Promise<number> {
  if (busy.has(user)) throw new Oops(409, '환불을 처리하고 있어요. 잠시 뒤 다시 봐 주세요.');
  busy.add(user); let sent = 0, failed = false, unsure = false;
  try {
    for (const { id } of mine(user)) {
      const c = tx(() => {
        const c = one<Charge>('SELECT * FROM charges WHERE id=?', id)!; if (c.moving) return { ...c, look: true };
        const n = Math.min(balance(user), c.amount - c.back); if (n <= 0) return null;
        run('UPDATE charges SET moving=? WHERE id=?', n, id); move(user, -n, 'refund', id); return { ...c, moving: n, look: false };
      });
      if (!c) continue;
      const ok = await kakaoBack(c, c.moving, c.back, c.look);
      if (ok) { run('UPDATE charges SET back=back+moving, moving=0 WHERE id=?', id); sent += c.moving; }
      else if (ok === false) { tx(() => { run('UPDATE charges SET moving=0 WHERE id=?', id); move(user, c.moving, 'refund-fail', id); }); failed = true; break; }
      else { unsure = true; break; }
    }
  } finally { busy.delete(user); }
  if (unsure) throw new Oops(502, '카카오페이의 답을 기다리고 있어요. 잠시 뒤 환불을 다시 눌러 확인해 주세요. 코인은 안전하게 적어 뒀어요.');
  if (failed) throw new Oops(502, (sent ? `${sent / 100}코인은 돌려드렸고, 나머지는 ` : '') + '돌려드리지 못했어요. 잠시 뒤 다시 하거나 문의해 주세요.');
  if (!sent) throw new Oops(409, '카카오페이로 돌려받을 코인이 없어요.');
  return sent;
}
