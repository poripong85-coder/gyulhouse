import type { Door, HouseView } from './types';
/* 사진에 맞춘 문을 골랐고 그림도 있으면 그 문, 아니면 null (평범한 문) */
export function doorOf(v: Pick<HouseView, 'config' | 'door'>): Door | null {
  const a = v.door?.art; return v.config.door === 'photo' && a?.leaf ? { scene: a.scene, leaf: a.leaf, hinge: a.hinge || 'left', color: a.color } : null;
}
