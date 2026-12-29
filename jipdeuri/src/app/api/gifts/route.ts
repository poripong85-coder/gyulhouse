import { applyGift, cancelGift, dropGift, editGift, giftBy, giftState } from '@/lib/gifts';
import { api, body, limit, needUser, Oops } from '@/lib/http';
import { bankAccount } from '@/lib/site';

/* 신청한 화면이 입금 확인을 기다리며 물어봐요. */
export const GET = api(async req => { const u = await needUser(), g = giftBy(new URL(req.url).searchParams.get('token') || ''); return { state: g?.user_id === u.id ? giftState(g) : null }; });
export const POST = api(async req => {
  const u = await needUser(), b = await body(req); limit('gift:' + u.id, 20, 36e5);
  if (!bankAccount()) throw new Oops(503, '아직 선물하기를 준비하고 있어요.');
  if (b.agree !== true) throw new Oops(400, '취소와 환불 안내를 확인하고 동의해 주세요.');
  return { token: applyGift(u.id, b) };
});
export const PATCH = api(async req => { const u = await needUser(), b = await body(req); limit('gift-edit:' + u.id, 60, 36e5); editGift(u.id, b); });
/* 입금 전에는 신청을 지우고, 입금 뒤에는 환불을 신청해요. */
export const DELETE = api(async req => { const u = await needUser(), b = await body(req); if (b.refund === true) cancelGift(String(b.id), u.id); else if (!dropGift(String(b.id), u.id)) throw new Oops(409, '이미 입금이 확인됐거나 지운 선물이에요. 화면을 새로 고쳐 주세요.'); });
