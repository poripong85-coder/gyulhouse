import { NextResponse } from 'next/server';
import { Oops } from '@/lib/http';
import { confirmKakao } from '@/lib/pay';
import { siteUrl } from '@/lib/site';

/* 카카오페이에서 확인을 마치면 pg_token을 달고 이 주소로 돌아와요. 여기서 승인해야 실제로 결제돼요. */
export async function GET(req: Request, { params }: { params: Promise<{ order: string }> }) {
  try { return NextResponse.redirect(`${siteUrl()}/make/${await confirmKakao((await params).order, new URL(req.url).searchParams.get('pg_token') || '')}`, 303); }
  catch (e) { if (!(e instanceof Oops)) console.error(e); return NextResponse.redirect(`${siteUrl()}/pay/fail?message=${encodeURIComponent(e instanceof Oops ? e.message : '결제를 확인하지 못했어요.')}`, 303); }
}
