import { api, needUser } from '@/lib/http';
import { cancel } from '@/lib/pay';
export const POST = api<{ id: string }>(async (_req, p) => { await cancel(p.id, { user: (await needUser()).id }); });
