import { api, body, limit, needUser } from '@/lib/http';
import { dropInvite, saveInvite, showInvite } from '@/lib/invites';

export const POST = api(async req => { const u = await needUser(), b = await body(req); limit('invite:' + u.id, 60, 36e5); return saveInvite(u.id, b); });
export const PATCH = api(async req => { const u = await needUser(), b = await body(req); return showInvite(u.id, String(b.id), b.shown === true); });
export const DELETE = api(async req => { const u = await needUser(), b = await body(req); return dropInvite(u.id, String(b.id)); });
