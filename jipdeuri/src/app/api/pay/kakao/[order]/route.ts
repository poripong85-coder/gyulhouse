import { NextResponse } from 'next/server';
import { Oops } from '@/lib/http';
import { confirmAdd } from '@/lib/adds';
import { confirmGoods } from '@/lib/goodspay';
import { confirmKakao } from '@/lib/pay';
import { siteUrl } from '@/lib/site';

/* 카카오페이에서 확인을 마치면 pg_token을 달고 이 주소로 돌아와요. 여기서 승인해야 실제로 결제돼요. */
export async function GET(req: Request, { params }: { params: Promise<{ order: string }> }) {
  const id = (await params).order, token = new URL(req.url).searchParams.get('pg_token') || '', shop = id.startsWith('buy_'), add = id.startsWith('add_'), go = (to: string) => NextResponse.redirect(siteUrl() + to, 303);
  try { if (shop) { await confirmGoods(id, token); return go('/shop?done=1'); } if (add) return go('/make/' + await confirmAdd(id, token)); return go('/make/' + await confirmKakao(id, token)); }
  catch (e) { if (!(e instanceof Oops)) console.error(e); return go(`/pay/fail?${shop ? 'to=shop&' : add ? 'to=add&' : ''}message=${encodeURIComponent(e instanceof Oops ? e.message : '결제를 확인하지 못했어요.')}`); }
}
