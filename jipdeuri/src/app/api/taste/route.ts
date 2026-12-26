import { api, ip, limit, needUser } from '@/lib/http';
import { startTaste } from '@/lib/taste';

export const POST = api(async req => {
  const u = await needUser(); limit('taste:' + u.id, 10, 36e5); limit('taste-ip:' + ip(req), 20, 864e5);
  return { house: startTaste(u.id) };
});
