'use client';
import { useEffect, useRef } from 'react';
import { mountHouse } from '@/engine/house.js';
import type { House } from '@/lib/types';

/* 집 한 채. 엔진이 이 칸 안을 직접 그려요. */
export function HouseStage({ house, storageKey, noKeys }: { house: House; storageKey?: string; noKeys?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), json = JSON.stringify(house);
  useEffect(() => { const h = mountHouse(ref.current!, JSON.parse(json), { storageKey, noKeys }); return () => h.destroy(); }, [json, storageKey, noKeys]);
  return <div className="house" ref={ref} />;
}
