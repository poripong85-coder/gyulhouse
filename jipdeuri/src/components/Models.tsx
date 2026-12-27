'use client';
import { useEffect, useRef, useState } from 'react';
import { painter } from '@/engine/house.js';
import type { Scene } from '@/lib/types';
import { call, say } from './client';

type Try = { state: 'wait' | 'done' | 'fail'; won: number; sec: number; scene?: Scene };
function Pic({ scene }: { scene: Scene }) { const ref = useRef<HTMLCanvasElement>(null); useEffect(() => { painter(ref.current!.getContext('2d')!, true).scene(scene, 0); }, [scene]); return <canvas ref={ref} width={160} height={120} className="paint" role="img" aria-label="시험 그림" />; }
/* 같은 사진을 AI 셋이 그린 그림과 값을 나란히 보고 고르기 */
export function Models({ now, list, avg }: { now: string; list: { id: string; name: string }[]; avg: string }) {
  const [id, setId] = useState(''), [got, setGot] = useState<Record<string, Try> | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), wait = !!id && (!got || Object.values(got).some(t => t.state === 'wait'));
  useEffect(() => { if (!wait) return; const t = setInterval(async () => { try { setGot(await call<Record<string, Try>>('/api/admin/draw?id=' + id)); } catch (x) { setErr(say(x)); setId(''); } }, 4000); return () => clearInterval(t); }, [wait, id]);
  const use = async (m: string) => { setBusy(true); setErr(''); try { await call('/api/admin', 'POST', { do: 'model', model: m }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } };
  return <section className="card"><h2>AI 그림값</h2><p>지금 쓰는 AI: <b>{list.find(m => m.id === now)?.name}</b></p><p>{avg}</p>
    <label className={'btn small'} style={{ position: 'relative' }}>{busy ? '사진 올리는 중' : wait ? '그리는 중이에요. 몇 분 걸려요' : '사진 한 장으로 비교하기'}<input type="file" accept="image/*" className="sr" disabled={busy || wait} onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setBusy(true); setErr(''); setGot(null); try { const d = new FormData(); d.set('photo', f); setId((await call<{ id: string }>('/api/admin/draw', 'POST', d)).id); } catch (x) { setErr(say(x)); } setBusy(false); }} /></label>
    <p className="soft">같은 사진을 세 AI가 하나씩 그려요. 한 번 비교하는 데 1,000원쯤 들어요. 다 그릴 때까지 이 화면을 열어 두세요.</p>
    {err && <p className="err" role="alert">{err}</p>}
    {got && list.map(m => { const t = got[m.id]; return <div key={m.id}><h3>{m.name}</h3>{t.state === 'wait' ? <p>그리는 중이에요</p> : <>{t.scene ? <Pic scene={t.scene} /> : <p>그리지 못했어요.</p>}<p>{t.won > 0 && <><b>{Math.round(t.won).toLocaleString('ko-KR')}원</b> · </>}{t.sec}초</p></>}</div>; })}
    <div className="row">{list.filter(m => m.id !== now).map(m => <button key={m.id} className="btn ghost small" disabled={busy} onClick={() => use(m.id)}>{m.name}로 바꾸기</button>)}</div></section>;
}
