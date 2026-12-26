import { DOORS } from '@/engine/doors.js';
import type { Door, HouseView } from './types';
/* 사진에 맞춘 문을 골랐고 그림도 있으면 그 문, 아니면 고른 문 */
export function doorOf(v: Pick<HouseView, 'config' | 'door'>): Door {
  const a = v.door?.art, d = v.config.door === 'photo' && a?.leaf ? { scene: a.scene, leaf: a.leaf, hinge: a.hinge || 'left', color: a.color } : (DOORS[v.config.door as keyof typeof DOORS] || DOORS.apt).door as Door;
  return { ...d, wear: v.config.wear };
}
