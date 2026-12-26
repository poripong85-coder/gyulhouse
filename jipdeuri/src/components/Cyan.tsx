'use client';
import { CYAN } from '@/engine/cyan.js';
import type { House } from '@/lib/types';
import { HouseStage } from './HouseStage';

/* 시안 북스테이의 온라인 집. 그림 파일이 커서 이 화면에서만 불러와요. */
export function Cyan() { return <HouseStage house={CYAN as unknown as House} storageKey="jip-found-cyan" />; }
