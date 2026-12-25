import { one } from '@/lib/db';
export const dynamic = 'force-dynamic';
export async function GET() { one('SELECT 1'); return Response.json({ ok: true }); }
