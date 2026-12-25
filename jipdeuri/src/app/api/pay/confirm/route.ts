import { NextResponse } from 'next/server';
import { Oops } from '@/lib/http';
import { confirm } from '@/lib/pay';
import { siteUrl } from '@/lib/site';

/* 토스 결제창에서 인증이 끝나면 이 주소로 돌아와요. 여기서 승인해야 실제로 결제돼요. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  try { return NextResponse.redirect(`${siteUrl()}/make/${await confirm(q.get('orderId') || '', q.get('paymentKey') || '', Number(q.get('amount')))}`, 303); }
  catch (e) { if (!(e instanceof Oops)) console.error(e); return NextResponse.redirect(`${siteUrl()}/pay/fail?message=${encodeURIComponent(e instanceof Oops ? e.message : '결제를 확인하지 못했어요.')}`, 303); }
}
