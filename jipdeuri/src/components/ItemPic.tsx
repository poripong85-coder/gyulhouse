'use client';
import { useEffect, useRef } from 'react';
import { ITEMS } from '@/engine/decor.js';
import { DOORS, painter } from '@/engine/house.js';

export type ItemId = keyof typeof ITEMS;
/* 물건 하나를 문이나 귤에게 달아 본 그림 */
export function ItemPic({ id }: { id: ItemId }) {
  const ref = useRef<HTMLCanvasElement>(null), it = ITEMS[id], door = it.slot !== 'hat' && it.slot !== 'neck';
  useEffect(() => {
    /* 물건이 크게 보이게 그 자리만 잘라서 그려요. */
    const x = ref.current!.getContext('2d')!, p = painter(x, true), wear = { [it.slot]: id };
    const [dx, dy] = it.slot === 'side' ? [80, 60] : it.slot === 'top' ? [40, 4] : [40, 16]; x.setTransform(1, 0, 0, 1, door ? -dx : 0, door ? -dy : 0);
    if (door) p.door(1, { open: 0, sil: 0, shake: 0 }, { ...DOORS.house.door, wear }, null, null); else { p.R(0, 0, 32, 24, '#E3EFD3'); p.guide({ x: 16, y: 23, scale: 1 }, 0, { kind: 'gyul', color: '#F98A1C', wear }); }
  }, [id, it.slot, door]);
  return <canvas ref={ref} width={door ? 80 : 32} height={door ? 60 : 24} aria-hidden="true" />;
}

/* 안내 친구 얼굴 */
export function Friend({ kind, color }: { kind: string; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const x = ref.current!.getContext('2d')!; x.clearRect(0, 0, 15, 17); painter(x, true).guide({ x: 7, y: 16, scale: 1 }, 0, { kind, color }); }, [kind, color]);
  return <canvas ref={ref} width={15} height={17} aria-hidden="true" />;
}
