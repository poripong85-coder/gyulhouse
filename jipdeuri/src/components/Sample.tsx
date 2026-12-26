'use client';
import { GYUL } from '@/engine/gyulhouse.js';
import type { House } from '@/lib/types';
import { HouseStage } from './HouseStage';

/* 첫 화면의 견본 집. 그림 파일이 커서 다른 화면에서는 불러오지 않아요. */
export function Sample() { return <HouseStage house={GYUL as unknown as House} noKeys />; }
