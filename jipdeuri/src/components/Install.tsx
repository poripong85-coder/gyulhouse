'use client';
import { useEffect, useState } from 'react';

type Ask = Event & { prompt: () => Promise<unknown> };
type W = Window & { __ask?: Ask | null };
type How = '' | 'button' | 'ios' | 'inapp' | 'android' | 'pc';
/* 휴대폰 첫 화면에 앱으로 놓기. 버튼 하나로 되는 곳은 버튼을, 안 되는 곳은 방법을 보여 줘요. 이미 앱으로 열었으면 숨겨요. */
export function Install() {
  const [how, setHow] = useState<How>(''), [note, setNote] = useState('');
  useEffect(() => {
    if (matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone) return;
    const ua = navigator.userAgent, ready = () => setHow('button'), done = () => setHow('');
    /* 카카오톡이나 인스타그램 안에서 열면 설치할 수 없어서, 밖에서 열게 안내해요. */
    setHow((window as W).__ask ? 'button' : /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER\(/i.test(ua) ? 'inapp' : /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'pc');
    addEventListener('askready', ready); addEventListener('appinstalled', done); return () => { removeEventListener('askready', ready); removeEventListener('appinstalled', done); };
  }, []);
  if (!how) return null;
  const copy = async () => { try { await navigator.clipboard.writeText(location.origin); setNote('주소를 복사했어요'); } catch { setNote(location.origin); } };
  return <section className="card install">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/icon-192.png" alt="" width={56} height={56} /><div><h3>집들이를 앱으로 쓰기</h3>
    {how === 'button' && <><p>휴대폰이나 컴퓨터에 앱으로 놓고 바로 열어요. 무료예요.</p><button className="btn small" onClick={async () => { const w = window as W; await w.__ask?.prompt(); w.__ask = null; setHow(''); }}>앱 설치하기</button></>}
    {how === 'ios' && <ol className="plain"><li><b>공유</b> 버튼(네모에서 위로 나가는 화살표)을 눌러요</li><li><b>홈 화면에 추가</b>를 골라요</li><li>오른쪽 위 <b>추가</b>를 누르면 끝!</li></ol>}
    {how === 'android' && <ol className="plain"><li>브라우저의 <b>메뉴</b>(점 세 개나 줄 세 개)를 눌러요</li><li><b>홈 화면에 추가</b>나 <b>앱 설치</b>를 골라요</li></ol>}
    {how === 'inapp' && <><p>지금은 다른 앱 안에서 보고 있어서 설치할 수 없어요. 주소를 복사해 아이폰은 Safari, 안드로이드는 Chrome에 붙여 넣어 주세요.</p><button className="btn small" onClick={copy}>주소 복사</button></>}
    {how === 'pc' && <p>휴대폰으로 이 주소를 열면 첫 화면에 앱으로 놓을 수 있어요.</p>}
    {note && <p className="soft" role="status">{note}</p>}</div></section>;
}
