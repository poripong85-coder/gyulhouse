'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

/* 채널톡 채팅. 한 번이라도 채팅을 연 사람에게만 채널톡 스크립트를 불러와요. 회원 정보는 넘기지 않아요.
   비밀번호를 바꾸는 화면은 주소가 열쇠라서, 화면 주소를 보내는 채널톡을 켜지 않아요. */
type Talk = ((...a: unknown[]) => void) & { q?: unknown[][] };
type W = Window & { ChannelIO?: Talk; __talk?: Promise<void> };
function boot(pluginKey: string) {
  const w = window as W;
  return (w.__talk ??= new Promise<void>((ok, no) => {
    const q: unknown[][] = [], t: Talk = (...a) => { q.push(a); }; t.q = q; (t as unknown as { c: (a: unknown[]) => void }).c = a => { q.push(a); }; w.ChannelIO = t;
    const s = document.createElement('script'), stop = () => { w.__talk = undefined; s.remove(); no(new Error('채팅을 열지 못했어요')); }, late = setTimeout(stop, 12_000);
    s.async = true; s.src = 'https://cdn.channel.io/plugin/ch-plugin-web.js'; s.onerror = () => { clearTimeout(late); stop(); }; document.head.append(s);
    t('boot', { pluginKey, hideChannelButtonOnBoot: true, language: 'ko', zIndex: 50 }, (e: unknown) => { clearTimeout(late); if (e) stop(); else ok(); });
  }));
}
const used = { get: () => { try { return localStorage.getItem('jip-talk') === '1'; } catch { return false; } }, set: () => { try { localStorage.setItem('jip-talk', '1'); } catch { /* 저장이 막힌 브라우저 */ } } };

export function Talk({ pluginKey }: { pluginKey: string }) {
  const path = usePathname(), router = useRouter(), off = path.startsWith('/reset'), [n, setN] = useState(0), [busy, setBusy] = useState(false);
  const badge = () => (window as W).ChannelIO!('onBadgeChanged', (x: number) => setN(x));
  useEffect(() => { if (!off && used.get()) boot(pluginKey).then(badge).catch(() => {}); }, [off, pluginKey]);
  if (off) return null;
  const open = async () => {
    setBusy(true);
    try { await boot(pluginKey); used.set(); badge(); (window as W).ChannelIO!('showMessenger'); } catch { router.push('/ask'); }
    setBusy(false);
  };
  return <button className="talk" onClick={open} disabled={busy} aria-label={n ? `채팅 문의, 새 답변 ${n}개` : '채팅 문의'}>{busy ? '여는 중' : '문의하기'}{n > 0 && <i>{n > 9 ? '9+' : n}</i>}</button>;
}
