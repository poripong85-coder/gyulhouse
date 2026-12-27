'use client';
import { useEffect } from 'react';

/* 방문 한 번을 알려요. 온 곳은 사이트 이름만 보내고, 이 창을 닫으면 사라져요. 쿠키는 쓰지 않아요. */
export function Hit({ at }: { at: string }) {
  useEffect(() => {
    let ref = '';
    try { const u = document.referrer && new URL(document.referrer).host; ref = sessionStorage.getItem('jip-from') ?? (u && u !== location.host ? u : ''); sessionStorage.setItem('jip-from', ref); } catch { /* 저장이 막힌 브라우저 */ }
    fetch('/api/hit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ at, ref }) }).catch(() => {});
  }, [at]);
  return null;
}
