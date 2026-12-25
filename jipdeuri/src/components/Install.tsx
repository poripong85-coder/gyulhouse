'use client';
import { useEffect, useState } from 'react';

type Ask = Event & { prompt: () => Promise<unknown> };
type W = Window & { __ask?: Ask | null };
/* 휴대폰 첫 화면에 앱으로 놓기. 안드로이드는 버튼 하나로, 아이폰은 공유 버튼으로 해요. */
export function Install() {
  const [how, setHow] = useState<'' | 'button' | 'ios'>('');
  useEffect(() => {
    if (matchMedia('(display-mode: standalone)').matches) return;
    const ready = () => setHow('button'), done = () => setHow('');
    if ((window as W).__ask) ready(); else if (/iPhone|iPad/.test(navigator.userAgent)) setHow('ios');
    addEventListener('askready', ready); addEventListener('appinstalled', done); return () => { removeEventListener('askready', ready); removeEventListener('appinstalled', done); };
  }, []);
  if (!how) return null;
  return <section className="card"><h3>앱처럼 쓰기</h3>{how === 'ios' ? <p>공유 버튼을 누르고 &lsquo;홈 화면에 추가&rsquo;를 고르면 휴대폰 첫 화면에 집들이 앱이 생겨요.</p> : <><p>휴대폰 첫 화면에서 바로 열 수 있어요.</p><button className="btn small" onClick={async () => { const w = window as W; await w.__ask?.prompt(); w.__ask = null; setHow(''); }}>첫 화면에 놓기</button></>}</section>;
}
