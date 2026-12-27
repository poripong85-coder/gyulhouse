'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DOORS, GUIDES, HOMES, painter } from '@/engine/house.js';
import { ITEMS, SLOTS } from '@/engine/decor.js';
import { FX } from '@/engine/scene.js';
import type { Fx, House, HouseConfig, HouseView, RoomView, Spot, Wear } from '@/lib/types';
import { doorOf } from '@/lib/door';
import { ADD, dayText, TASTE_BYE, TASTE_DAYS, won } from '@/lib/site';
import { call, say } from './client';
import { More, type MoreInfo } from './More';
import { Invites } from './Invite';
import type { Invite } from '@/lib/invite';
import { HouseStage } from './HouseStage';
import { Friend, ItemPic, type ItemId } from './ItemPic';

/* 폰 사진은 커서, 올리기 전에 줄여요. 못 줄이면 원본을 그대로 보내요. */
async function shrink(f: File): Promise<Blob> {
  try {
    const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob(x => (x ? ok(x) : no()), 'image/jpeg', .88));
  } catch { return f; }
}

/* 사진 올리는 칸. 눌러서 고르거나, 컴퓨터에서는 끌어다 놓아요. */
function Drop({ title, off, many, onFiles, fail, children }: { title: string; off: boolean; many?: boolean; onFiles: (f: File[]) => void; fail: (s: string) => void; children: React.ReactNode }) {
  const [over, setOver] = useState(false);
  const drop = (e: React.DragEvent) => {
    setOver(false); if (off) return;
    const all = [...e.dataTransfer.files], ok = all.filter(f => f.type.startsWith('image/') || /\.hei[cf]$/i.test(f.name));
    if (!ok.length) fail('사진 파일을 끌어다 놓아 주세요.'); else if (!many && ok.length > 1) fail('여기에는 사진을 한 장만 놓아 주세요.'); else onFiles(ok);
  };
  return <label className={'drop' + (over ? ' over' : '')} onDragOver={e => { if (!off && e.dataTransfer.types.includes('Files')) setOver(true); }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }} onDrop={drop}>
    <b>{over ? '여기에 놓아 주세요' : title}</b><span>{children}</span><span className="mouse">사진을 끌어다 놓아도 돼요</span>
    <input type="file" className="sr" accept="image/*" multiple={many} disabled={off} onChange={e => { const f = [...(e.target.files || [])]; e.target.value = ''; if (f.length) onFiles(f); }} /></label>;
}

type Rect = [number, number, number, number];
function Paint({ room, spots, onDraw, sel }: { room: RoomView; spots: Spot[]; onDraw?: (r: Rect) => void; sel: number }) {
  const ref = useRef<HTMLCanvasElement>(null), start = useRef<[number, number] | null>(null), [drag, setDrag] = useState<Rect | null>(null);
  useEffect(() => {
    const p = painter(ref.current!.getContext('2d')!, true); p.scene(room.art!.scene, 0);
    const box = (r: Rect, c: string) => { const [x, y, w, h] = r; p.R(x, y, w, 1, c); p.R(x, y + h - 1, w, 1, c); p.R(x, y, 1, h, c); p.R(x + w - 1, y, 1, h, c); };
    if (onDraw) spots.forEach((s, i) => box(s.r, i === sel ? '#F98A1C' : '#3B2416')); if (drag) box(drag, '#F98A1C');
  }, [room, spots, drag, sel, onDraw]);
  const at = (e: React.PointerEvent): [number, number] => { const b = ref.current!.getBoundingClientRect(); return [Math.max(0, Math.min(160, Math.round((e.clientX - b.left) / b.width * 160))), Math.max(0, Math.min(120, Math.round((e.clientY - b.top) / b.height * 120)))]; };
  const rect = (a: [number, number], b: [number, number]): Rect => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])];
  const on = onDraw ? {
    onPointerDown: (e: React.PointerEvent) => { start.current = at(e); e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e: React.PointerEvent) => { if (start.current) setDrag(rect(start.current, at(e))); },
    onPointerUp: (e: React.PointerEvent) => { if (!start.current) return; let r = rect(start.current, at(e)); start.current = null; setDrag(null); if (r[2] < 6 || r[3] < 6) { const [x, y] = at(e); r = [Math.max(0, Math.min(140, x - 10)), Math.max(0, Math.min(100, y - 10)), 20, 20]; } onDraw(r); },
    onPointerCancel: () => { start.current = null; setDrag(null); }
  } : {};
  return <canvas ref={ref} width={160} height={120} className={'paint' + (onDraw ? ' edit' : '')} role="img" aria-label={room.art!.alt} {...on} />;
}

function RoomCard({ r, ai, reload, fail, keep }: { r: RoomView; ai: boolean; reload: () => Promise<void>; fail: (s: string) => void; keep: (p: Promise<unknown>) => Promise<unknown> }) {
  const [edit, setEdit] = useState(false), [name, setName] = useState(r.name), [memo, setMemo] = useState(r.memo), [line, setLine] = useState(''), [hint, setHint] = useState(''), [spots, setSpots] = useState<Spot[]>([]), [sel, setSel] = useState(-1), [busy, setBusy] = useState(false), [v, setV] = useState(0);
  const go = async (fn: () => Promise<unknown>) => { setBusy(true); fail(''); try { await fn(); await reload(); } catch (x) { fail(say(x)); } setBusy(false); };
  /* 적은 글은 칸을 떠날 때 저장해요. 그리기는 저장이 끝난 뒤에 시작해요. */
  const saved = useRef({ name: r.name, memo: r.memo });
  useEffect(() => { if (r.name !== saved.current.name) { saved.current.name = r.name; setName(r.name); } }, [r.name]);
  const store = () => { if (!name.trim()) return setName(saved.current.name); if (name === saved.current.name && memo === saved.current.memo) return; saved.current = { name, memo }; void keep(call('/api/rooms/' + r.id, 'PATCH', { name, memo }).catch(x => { saved.current = { name: r.name, memo: r.memo }; fail(say(x)); })); };
  const draw = (mode: 'ai' | 'pixel') => go(async () => { await keep(Promise.resolve()); await call(`/api/rooms/${r.id}/draw`, 'POST', { mode }); });
  const open = () => { setLine(r.art!.line); setHint(r.art!.hint); setSpots(r.art!.spots); setSel(-1); setEdit(true); };
  const put = (i: number, p: Partial<Spot>) => setSpots(spots.map((s, k) => (k === i ? { ...s, ...p } : s)));
  const drawing = r.status === 'drawing', left = r.left;
  return (
    <article className="card room">
      <div className="pair">
        <figure>{r.hasPhoto ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/rooms/${r.id}/photo?v=${v}`} alt={r.name + ' 사진'} /> : <div className="blank">원본 사진은 지웠어요</div>}<figcaption>사진</figcaption></figure>
        <figure>{drawing ? <div className="blank busy" role="status">그리는 중이에요{ai ? '. 몇 분 걸릴 수 있고, 화면을 닫아도 계속 그려요' : ''}</div> : r.art ? <Paint room={r} spots={r.art.spots} sel={-1} /> : <div className="blank">아직 그리기 전이에요</div>}<figcaption>온라인 집</figcaption></figure>
      </div>
      {r.error && !drawing && <p className="err">{r.error}</p>}
      {!edit && <>
        <label className="f">공간 이름<input value={name} maxLength={12} disabled={drawing} onChange={e => setName(e.target.value)} onBlur={store} /></label>
        <label className="f">이 공간의 이야기<textarea value={memo} maxLength={300} disabled={drawing} placeholder="예: 커튼은 엄마가 만들어 주셨고, 저녁마다 이 소파에서 책을 읽어요" onChange={e => setMemo(e.target.value)} onBlur={store} /></label>
        {r.art && <Show r={r} fail={fail} reload={reload} />}
        <div className="row">
          {r.hasPhoto && ai && left > 0 && <button className={'btn small' + (r.art ? ' ghost' : '')} disabled={busy || drawing} onClick={() => draw('ai')}>{r.art ? `다시 그리기 (${left}번 남음)` : '이 공간 그리기'}</button>}
          {r.hasPhoto && !(r.art?.scene.type === 'ops') && <button className={'btn small' + (ai || r.art ? ' ghost' : '')} disabled={busy || drawing} onClick={() => draw('pixel')}>사진 그대로 도트로</button>}
          {r.art && <button className="btn small" disabled={busy || drawing} onClick={open}>말과 물건 고치기</button>}
        </div>
        {r.art && r.hasPhoto && ai && left > 0 && <p className="soft">다시 그리면 지금 그림은 사라져요. 바꾸고 싶은 점을 이야기 칸에 적으면 그림에 반영해요.</p>}
        <div className="row">
          {!(ai && r.art?.scene.type === 'ops' && left < 1) && <label className="link" style={{ position: 'relative' }}>사진 바꾸기<input type="file" accept="image/*" className="sr" disabled={busy || drawing} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void go(async () => { const d = new FormData(); d.set('photo', await shrink(f), 'photo.jpg'); await call(`/api/rooms/${r.id}/photo`, 'POST', d); setV(v + 1); }); }} /></label>}
          {!r.draws && !drawing && <button className="link" disabled={busy} onClick={() => go(() => call('/api/rooms/' + r.id, 'DELETE'))}>공간 빼기</button>}
        </div>
      </>}
      {edit && r.art && <>
        <p className="note">그림 위를 끌어서 네모를 그리면 손님이 눌러 볼 수 있는 물건이 돼요.</p>
        <Paint room={r} spots={spots} sel={sel} onDraw={rect => { if (spots.length >= 10) return fail('물건은 공간마다 10개까지 넣을 수 있어요.'); setSpots([...spots, { name: '새 물건', say: '', fx: 'look', r: rect }]); setSel(spots.length); }} />
        <label className="f">소개하는 말<textarea value={line} maxLength={200} onChange={e => setLine(e.target.value)} /></label>
        <label className="f">자유 탐색 첫마디<textarea value={hint} maxLength={200} onChange={e => setHint(e.target.value)} /></label>
        {spots.map((s, i) => <div className="spot" key={i} onFocus={() => setSel(i)}>
          <input aria-label="물건 이름" value={s.name} maxLength={20} onChange={e => put(i, { name: e.target.value })} />
          <select aria-label="누르면 일어나는 일" value={s.fx} onChange={e => put(i, { fx: e.target.value as Fx })}>{Object.entries(FX).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
          <button className="link" onClick={() => setSpots(spots.filter((_, k) => k !== i))}>빼기</button>
          <input className="say" aria-label={s.name + '을 누르면 하는 말'} placeholder="누르면 하는 말" value={s.say} maxLength={160} onChange={e => put(i, { say: e.target.value })} /></div>)}
        <div className="row"><button className="btn small" disabled={busy} onClick={() => go(async () => { await call('/api/rooms/' + r.id, 'PATCH', { line, hint, spots }); setEdit(false); })}>저장</button><button className="btn ghost small" onClick={() => setEdit(false)}>닫기</button></div>
      </>}
    </article>
  );
}

/* 손님에게 보여 줄지 고르기 */
function Show({ r, reload, fail, named }: { r: RoomView; reload: () => Promise<void>; fail: (s: string) => void; named?: boolean }) {
  const [busy, setBusy] = useState(false);
  const flip = async () => { setBusy(true); fail(''); try { await call('/api/rooms/' + r.id, 'PATCH', { hidden: !r.hidden }); await reload(); } catch (x) { fail(say(x)); } setBusy(false); };
  return <label className="check"><input type="checkbox" checked={!r.hidden} disabled={busy || r.status === 'drawing'} onChange={flip} />{named ? r.name : '손님에게 보여주기'}</label>;
}

/* 현관문 고르기 그림 */
function DoorPic({ k }: { k: keyof typeof DOORS }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { painter(ref.current!.getContext('2d')!, true).scene(DOORS[k].door.scene, 0); }, [k]);
  return <canvas ref={ref} width={160} height={120} aria-hidden="true" />;
}

function DoorCard({ h, ai, reload, fail }: { h: HouseView; ai: boolean; reload: () => Promise<void>; fail: (s: string) => void }) {
  const d = h.door, [busy, setBusy] = useState(false), drawing = d?.status === 'drawing', left = d ? d.left : 1, leaf = d?.art?.leaf, hinge = d?.art?.hinge || 'left';
  const go = async (fn: () => Promise<unknown>) => { setBusy(true); fail(''); try { await fn(); await reload(); } catch (x) { fail(say(x)); } setBusy(false); };
  const upload = (f?: File) => { if (f) void go(async () => {
    const b = new FormData(); b.set('photo', await shrink(f), 'photo.jpg'); b.set('kind', 'door');
    const id = d ? d.id : (await call<{ id: string }>(`/api/houses/${h.id}/rooms`, 'POST', b)).id; if (d) await call(`/api/rooms/${id}/photo`, 'POST', b);
    if (!ai) await call(`/api/rooms/${id}/draw`, 'POST', { mode: 'pixel' });
  }); };
  const set = (p: object) => go(() => call('/api/rooms/' + d!.id, 'PATCH', { leaf, hinge, ...p }));
  return (
    <div className="room door-card">
      {!(ai && d?.art?.scene.type === 'ops' && left < 1) && <Drop title={busy ? '잠시만요' : d ? '문 사진 바꾸기' : '현관문 사진 올리기'} off={busy || drawing} onFiles={f => upload(f[0])} fail={fail}>문 전체가 보이게 정면에서 찍어 주세요. 호수나 비밀번호 숫자는 안 보이게요.</Drop>}
      {drawing && <p className="note" role="status">문을 그리는 중이에요. 몇 분 걸릴 수 있고, 화면을 닫아도 계속 그려요.</p>}
      {d?.error && !drawing && <p className="err">{d.error}</p>}
      {d?.hasPhoto && !drawing && <div className="row">{ai && left > 0 && <button type="button" className={'btn small' + (d.art ? ' ghost' : '')} disabled={busy} onClick={() => go(() => call(`/api/rooms/${d.id}/draw`, 'POST', { mode: 'ai' }))}>{d.art ? `다시 그리기 (${left}번 남음)` : '문 그리기'}</button>}{ai && d.art?.scene.type !== 'ops' && <button type="button" className="btn ghost small" disabled={busy} onClick={() => go(() => call(`/api/rooms/${d.id}/draw`, 'POST', { mode: 'pixel' }))}>사진 그대로 도트로</button>}</div>}
      {d?.art && leaf && !drawing && <>
        <p className="soft">주황 네모가 열리는 문짝이에요. 어긋나면 그림 위를 끌어서 다시 그려 주세요.</p>
        <Paint room={d} spots={[{ name: '문짝', say: '', fx: 'open', r: leaf }]} sel={0} onDraw={r => set({ leaf: r })} />
        <fieldset className="f"><legend>손잡이 쪽</legend><div className="pick"><label><input type="radio" name="hinge" checked={hinge === 'right'} disabled={busy} onChange={() => set({ hinge: 'right' })} />왼쪽</label><label><input type="radio" name="hinge" checked={hinge === 'left'} disabled={busy} onChange={() => set({ hinge: 'left' })} />오른쪽</label></div></fieldset>
      </>}
    </div>
  );
}

function Decor({ mine, h, save, next, ai, more, reload, fail }: { mine: string[]; h: HouseView; ai: boolean; more: MoreInfo; reload: () => Promise<void>; fail: (s: string) => void; save: (d: object) => Promise<boolean>; next: () => void }) {
  const [name, setName] = useState(h.name), [c, setC] = useState<HouseConfig>(h.config), [busy, setBusy] = useState(false), [door, setDoor] = useState(false), dirty = useRef(false), last = useRef<() => void>(() => {});
  const flush = async () => { if (!dirty.current || !name.trim()) return true; dirty.current = false; const ok = await save({ name, ...c }); if (!ok) dirty.current = true; return ok; };
  /* 저장을 안 누르고 다른 칸으로 가도 고른 것이 남아요. */
  useEffect(() => { last.current = () => { void flush(); }; });
  useEffect(() => () => last.current(), []);
  const set = (p: Partial<HouseConfig>) => { setC({ ...c, ...p }); dirty.current = true; }, G = GUIDES as Record<string, { name: string; group?: string; colors: string[] }>;
  const preview: House = { name, ...c, door: doorOf({ config: c, door: h.door }), rooms: [] };
  return (
    <div className="narrow">
      <DoorPreview house={preview} />
      <div className="card">
        <label className="f">집 이름<input value={name} maxLength={20} onChange={e => { setName(e.target.value); dirty.current = true; }} /></label>
        <label className="f">집주인 이름<input value={c.owner || ''} maxLength={12} placeholder="예: 세모, 세모와 네모" onChange={e => { const v = e.target.value; if (name === (c.owner || '') + '네 집') setName((v || '우리') + '네 집'); set({ owner: v }); }} /></label>
        <label className="f">한 줄 소개<input value={c.sub} maxLength={40} placeholder="예: 동글동글 알록달록, 우리의 첫 집" onChange={e => set({ sub: e.target.value })} /></label>
        <fieldset className="f"><legend>안내 친구</legend>{['동물', '과일과 채소'].map(t => <div key={t}><p className="soft">{t}</p><div className="pick friends">{Object.entries(G).filter(([, g]) => (g.group || '동물') === t).map(([k, g]) => <label key={k}><input type="radio" className="sr" name="kind" checked={c.guide.kind === k} onChange={() => set({ guide: { kind: k, color: g.colors[0], name: Object.values(G).some(x => x.name === c.guide.name) ? g.name : c.guide.name } })} /><Friend kind={k} color={c.guide.kind === k ? c.guide.color : g.colors[0]} />{g.name}</label>)}</div></div>)}</fieldset>
        <fieldset className="f"><legend>친구 색</legend><div className="pick">{(G[c.guide.kind] || G.cat).colors.map((x, i) => <label key={x}><input type="radio" name="color" aria-label={`색 ${i + 1}`} checked={c.guide.color === x} onChange={() => set({ guide: { ...c.guide, color: x } })} /><span className="swatch" style={{ background: x }} /></label>)}</div></fieldset>
        <label className="f">안내 친구 이름<input value={c.guide.name} maxLength={8} onChange={e => set({ guide: { ...c.guide, name: e.target.value } })} /></label>
        <fieldset className="f"><legend>입구</legend><div className="pick doors">{(Object.keys(DOORS) as (keyof typeof DOORS)[]).filter(k => c.door === k || !h.locked && (k !== 'wood' || h.entry)).map(k => <label key={k}><input type="radio" className="sr" name="door" checked={c.door === k} onChange={() => set({ door: k, home: DOORS[k].home })} /><DoorPic k={k} />{DOORS[k].name}</label>)}{h.entry && <label className="mine"><input type="radio" className="sr" name="door" checked={c.door === 'photo'} onChange={() => set({ door: 'photo' })} />우리 집 문 사진 올리기</label>}</div><p className="soft">입구를 고르면 집 바깥 모습도 어울리게 바뀌어요.{!h.entry && !h.taste && (h.locked ? ' 집들이를 열어서 지금은 고른 입구로 정해졌어요.' : ` 집들이를 열기 전까지 자유롭게 고르고, 연 뒤에 바꾸려면 ${won(ADD.door)}이 들어요.`)}</p></fieldset>
        {c.door === 'photo' && h.entry && <><DoorCard h={h} ai={ai} reload={reload} fail={fail} /><fieldset className="f"><legend>이 문이 있는 집은</legend><div className="pick">{Object.entries(HOMES).map(([k, n]) => <label key={k}><input type="radio" name="home" checked={c.home === k} onChange={() => set({ home: k })} />{n}</label>)}</div></fieldset></>}
        {!h.taste && !h.entry && (door || more.lines.some(l => l.status === 'pending') ? <More info={more} house={h.id} max={h.roomsMax} entry={h.entry} want="door" before={flush} /> : <button type="button" className="link" onClick={() => setDoor(true)}>{h.locked ? '입구와 바깥 모습 바꾸기' : '나무 문이나 우리 집 문 사진으로 바꾸기'} ({won(ADD.door)})</button>)}
        <fieldset className="f"><legend>장식과 옷</legend>{(Object.keys(SLOTS) as (keyof Wear)[]).map(s => { const have = mine.filter(k => ITEMS[k as ItemId].slot === s) as ItemId[]; return have.length > 0 && <div key={s}><p className="soft">{SLOTS[s]}</p><div className="pick wear"><label><input type="radio" className="sr" name={'wear-' + s} checked={!c.wear?.[s]} onChange={() => set({ wear: { ...c.wear, [s]: undefined } })} />없음</label>{have.map(k => <label key={k}><input type="radio" className="sr" name={'wear-' + s} checked={c.wear?.[s] === k} onChange={() => set({ wear: { ...c.wear, [s]: k } })} /><ItemPic id={k} />{ITEMS[k].name}</label>)}</div></div>; })}<p className="soft">{mine.length ? '더 필요하면 ' : '리스, 트리, 모자와 목도리는 '}<Link href="/shop">꾸미기 상점</Link>에 있어요.</p></fieldset>
        <label className="f">헤어질 때 하는 말<textarea value={c.ending} maxLength={160} placeholder={h.taste ? '비워 두면 고맙다는 인사를 해요' : '비워 두면 방명록을 부탁하는 인사를 해요'} onChange={e => set({ ending: e.target.value })} /></label>
        <button className="btn" disabled={busy || !name.trim()} onClick={async () => { setBusy(true); if (await flush()) next(); else setBusy(false); }}>저장하고 다음으로</button>
      </div>
    </div>
  );
}
function DoorPreview({ house }: { house: House }) {
  const ref = useRef<HTMLCanvasElement>(null), out = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const p = painter(ref.current!.getContext('2d')!, true), look = { ...house.guide, wear: house.wear }; p.door(1, { open: house.wear?.wreath ? 0 : 1, sil: 0, shake: 0 }, house.door, look, null); p.guide({ x: house.door!.leaf.reduce((v, n, i) => (i === 0 ? n : i === 2 ? v + n / 2 : v), 0) + 8, y: 113 }, 0, look);
    const q = painter(out.current!.getContext('2d')!, true); q.outside(1, house.home, look, house.door, true, false);
  });
  return <div className="pair"><canvas ref={ref} width={160} height={120} className="paint" role="img" aria-label="현관문 미리보기" /><canvas ref={out} width={160} height={120} className="paint" role="img" aria-label="집 바깥 미리보기" /></div>;
}

export function Maker({ first, ai, base, more, mine, invites, start }: { invites: Invite[]; first: HouseView; ai: boolean; base: string; more: MoreInfo; mine: string[]; start: number }) {
  const [h, setH] = useState(first), [tab, setTab] = useState(start), [err, setErr] = useState(''), [up, setUp] = useState(''), [copied, setCopied] = useState(false);
  const reload = useCallback(async () => setH(await call<HouseView>('/api/houses/' + first.id)), [first.id]);
  const drawing = [...h.rooms, h.door].some(r => r?.status === 'drawing'), drawn = h.rooms.filter(r => r.art), done = drawn.length, shown = drawn.filter(r => !r.hidden);
  useEffect(() => { if (!drawing) return; const t = setInterval(() => reload().catch(() => {}), 2500); return () => clearInterval(t); }, [drawing, reload]);
  const save = async (d: object) => { setErr(''); try { setH(await call<HouseView>('/api/houses/' + h.id, 'PATCH', d)); return true; } catch (x) { setErr(say(x)); return false; } };
  /* 사진을 칸 밖에 놓쳐도 화면이 사진으로 바뀌지 않게 막아요. */
  useEffect(() => { const no = (e: DragEvent) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); }; addEventListener('dragover', no); addEventListener('drop', no); return () => { removeEventListener('dragover', no); removeEventListener('drop', no); }; }, []);
  const pending = useRef<Promise<unknown>>(Promise.resolve()), keep = (p: Promise<unknown>) => (pending.current = Promise.all([pending.current, p]));
  async function add(files: File[]) {
    const list = files.slice(0, h.roomsMax - h.rooms.length); setErr(files.length > list.length ? `공간이 ${list.length}개 남아서 앞의 사진 ${list.length}장만 올려요.` : '');
    try { for (const [i, f] of list.entries()) { setUp(`사진 올리는 중 ${i + 1} / ${list.length}`); const d = new FormData(); d.set('photo', await shrink(f), 'photo.jpg'); d.set('name', '공간 ' + (h.rooms.length + i + 1)); await call(`/api/houses/${h.id}/rooms`, 'POST', d); } } catch (x) { setErr(say(x)); }
    setUp(''); await reload().catch(() => {});
  }
  const todo = h.rooms.filter(r => !r.art && r.hasPhoto && r.status !== 'drawing'), link = `${base}/h/${h.slug}`;
  const drawAll = async () => { setErr(''); await pending.current; for (const r of todo) try { await call(`/api/rooms/${r.id}/draw`, 'POST', { mode: ai ? 'ai' : 'pixel' }); } catch (x) { setErr(say(x)); } await reload().catch(() => {}); };
  const house: House = { name: h.name, ...h.config, ending: h.config.ending || (h.taste ? TASTE_BYE : ''), door: doorOf(h), rooms: shown.map(r => ({ ...r.art!, id: r.id, name: r.name })) };
  return (
    <div className="narrow">
      <h1>{h.name}</h1>
      <div className="tabs four" role="tablist" aria-label="집 짓는 순서">{['공간 사진', '꾸미기', '집들이 열기', '초대장'].map((t, i) => <button key={t} role="tab" aria-selected={tab === i} onClick={() => { setTab(i); setErr(''); }}>{t}</button>)}</div>
      {err && <p className="err" role="alert">{err}</p>}
      {tab === 0 && <>
        {h.rooms.length < h.roomsMax && <Drop title={up || '집 사진 올리기'} off={!!up} many onFiles={f => void add(f)} fail={setErr}>방, 마당, 작업실, 좋아하는 구석 어디든 좋아요. {h.taste ? '맛보기는 공간 하나, AI 그림 한 번이에요. 가장 보여 주고 싶은 곳을 골라 주세요' : `사진 한 장이 공간 하나가 되고, ${h.roomsMax - h.rooms.length}개 더 올릴 수 있어요`}</Drop>}
        <p className="note">공간 전체가 보이게 정면에서 찍은 사진이 가장 잘 나와요. 얼굴, 서류, 택배 송장이 안 보이는지 확인해 주세요. {ai && <>그림을 그리려고 사진을 미국 Anthropic의 AI로 보내요. </>}<Link href="/privacy" target="_blank">사진을 다루는 방법</Link></p>
        {todo.length > 1 && <button className="btn" onClick={drawAll}>공간 {todo.length}개 한꺼번에 그리기</button>}
        {h.rooms.map(r => <RoomCard key={r.id} r={r} ai={ai} reload={reload} fail={setErr} keep={keep} />)}
        {h.taste && done > 0 && !drawing && <p className="note">공간을 더 담거나 다시 그리고 싶다면 <Link href="/buy">1년 이용권으로 이어서 지을 수 있어요</Link>. 지금 그림은 그대로 남아요.</p>}
        {!h.taste && <More info={more} house={h.id} max={h.roomsMax} entry={h.entry} />}
        {done > 0 && !drawing && <button className="btn" onClick={() => setTab(1)}>다음: 꾸미기</button>}
      </>}
      {tab === 1 && <Decor mine={mine} h={h} save={save} next={() => setTab(2)} ai={ai} more={more} reload={reload} fail={setErr} />}
      {tab === 3 && (h.taste ? <div className="card"><h2>집들이 초대장</h2><p>날짜와 장소를 적은 초대장을 집 첫 화면에 띄울 수 있어요. 1년 이용권으로 지은 집에서 만들 수 있어요.</p><Link className="btn" href="/buy">이어서 짓기</Link></div> : <Invites first={invites} house={house} id={h.id} link={link} open={h.status === 'open' && h.expires > Date.now()} />)}
      {tab === 2 && (done === 0 ? <div className="card"><h2>아직 그린 공간이 없어요</h2><p>공간 사진을 올리고 하나 이상 그리면 집들이를 열 수 있어요.</p><button className="btn" onClick={() => setTab(0)}>공간 사진 올리러 가기</button></div> : <>
        <div className="card"><h2>보여 줄 공간</h2><p className="soft">체크한 공간만 손님이 볼 수 있어요. 집들이를 연 뒤에도 바꿀 수 있어요.</p>{drawn.map(r => <Show key={r.id} r={r} named reload={reload} fail={setErr} />)}</div>
        <div className="card peel">
          {h.status === 'open' ? <><h2>집들이가 열렸어요!</h2><p>링크를 아는 사람만 들어올 수 있고, 검색에는 나오지 않아요. {h.expires < Date.now() ? '기간이 끝나서 지금은 나만 볼 수 있어요. ' + (h.taste ? '1년 이용권으로 이어서 지으면 다시 열려요.' : '‘내 집’에서 연장할 수 있어요.') : `${dayText(h.expires)}까지 열려 있어요.`}</p><input readOnly value={link} aria-label="집 주소" onFocus={e => e.target.select()} />
            <div className="row"><button className="btn small" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { setErr('주소를 길게 눌러 복사해 주세요.'); } }}>{copied ? '복사했어요' : '초대 링크 복사'}</button><a className="btn ghost small" href={'/h/' + h.slug} target="_blank">집 보러 가기</a><button className="link" onClick={() => save({ status: 'draft' })}>문 닫기</button></div>{!h.taste && <button className="btn ghost" onClick={() => setTab(3)}>집들이 초대장 만들기</button>}</>
            : <><h2>손님 맞을 준비 끝!</h2><p>아래에서 미리 둘러보세요. 집들이를 열면 완성한 공간의 원본 사진은 지워요. 말과 물건은 연 뒤에도 고칠 수 있어요. {!h.taste && !h.entry && !h.locked && `입구는 지금 고른 것으로 정해지고, 나중에 바꾸려면 ${won(ADD.door)}이 들어요. `}{h.taste ? `맛보기는 연 날부터 ${TASTE_DAYS}일 동안 친구를 초대할 수 있어요.` : '다시 그리려면 사진을 새로 올려야 해요.'}</p><button className="btn" disabled={drawing || !shown.length} onClick={() => save({ status: 'open' })}>집들이 열기</button></>}
        </div>
        {shown.length > 0 && <HouseStage house={house} noKeys />}
      </>)}
    </div>
  );
}
