import { makeReset } from '@/lib/auth';
import { one } from '@/lib/db';
import { api, body, ip, limit, Oops, text } from '@/lib/http';
import { mailReady, sendReset } from '@/lib/mail';
import { siteUrl } from '@/lib/site';

/* 가입한 이메일인지 알 수 없게, 있든 없든 똑같이 대답하고 메일은 뒤에서 보내요. */
export const POST = api(async req => {
  if (!mailReady()) throw new Oops(503, '아직 메일을 보낼 준비를 하고 있어요.');
  const email = text((await body(req)).email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Oops(400, '이메일 주소를 확인해 주세요.');
  limit('forgot-ip:' + ip(req), 10, 36e5); limit('forgot:' + email, 3, 36e5);
  const u = one<{ id: string; email: string }>('SELECT id,email FROM users WHERE email=?', email); if (!u) return;
  try { limit('forgot-day', 90, 864e5); } catch { console.error('오늘 보낼 수 있는 비밀번호 메일을 다 썼어요.'); return; }   // 무료 한도인 하루 100통을 넘지 않게
  sendReset(u.email, siteUrl() + '/reset/' + makeReset(u.id, 1)).catch(e => console.error(e));
});
