/* 방 그림 형식. 160x120 도트 화면을 한 줄에 한 획씩 적은 글로 그려요.
   AI가 사진을 보고 이 글을 쓰고, 서버와 화면이 같은 규칙으로 읽어요. 코드가 아니라 데이터라 안전해요.

   r x y w h #색            네모
   e cx cy rx ry #색        타원
   l x1 y1 x2 y2 #색        선
   p #색 x y x y x y ...    다각형
   a 투명도 x y w h #색     반투명 네모
   q 투명도 #색 x y x y ... 반투명 다각형 (햇살)
   g x y w h 칸 #색         격자 줄 (타일)
   s x y w h 간격 #색 h|v   줄무늬 (마루, 커튼)
   f x y w h 개수 #색       흩뿌린 점 (질감)
   v x y w h                창밖 풍경 (하늘이 시간대에 따라 바뀜)
   k n                      이제부터 n번째 물건 (0이면 배경)                      */
export const W = 160, H = 120, MAX_OPS = 700;
const HEX = /^#[0-9a-fA-F]{6}$/;
const SHAPE = { r:'nnnnc', e:'nnnnc', l:'nnnnc', a:'onnnnc', g:'nnnnnc', s:'nnnnncd', f:'nnnnnc', v:'nnnn', k:'n' };

export function parseDraw(text){
  const ops = []; let k = 0, bad = 0;
  for (const raw of String(text || '').split('\n')){
    const w = raw.trim().split(/\s+/); if (!w[0]) continue;
    if (ops.length >= MAX_OPS) break;
    const t = w[0], a = w.slice(1);
    const num = (v, lo=-200, hi=400) => { const n = Number(v); if (v === undefined || v === '' || !Number.isFinite(n) || n < lo || n > hi) throw 0; return n; };
    const col = v => { if (!HEX.test(v || '')) throw 0; return v; };
    try {
      if (t === 'p' || t === 'q'){
        const o = t === 'q' ? num(a.shift(),0,1) : 1, c = col(a.shift());
        if (a.length < 6 || a.length % 2 || a.length > 80) throw 0;
        ops.push({ t:'p', o, c, v:a.map(x => num(x)), k }); continue;
      }
      const spec = SHAPE[t]; if (!spec) throw 0;
      const vals = [...spec].map((s,i) => s === 'c' ? col(a[i]) : s === 'o' ? num(a[i],0,1) : s === 'd' ? (a[i] === 'v' ? 'v' : 'h') : num(a[i]));
      if (t === 'k'){ k = Math.max(0, Math.min(20, Math.round(vals[0]))); continue; }
      if ((t === 'g' || t === 's') && vals[4] < 2) throw 0;
      if (t === 'e' && (vals[2] < 0 || vals[3] < 0)) throw 0;
      if (t === 'f') vals[4] = Math.min(300, vals[4]);
      ops.push({ t, v:vals, k });
    } catch { bad++; }
  }
  return { ops, bad };
}

/* 사진 도트 모드: 색표 + 칸마다 색 번호 (base64) */
export function decodePixels(px){
  const bin = atob(px.data), pal = px.palette.map(h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)]);
  const out = new Uint8ClampedArray(W*H*4);
  for (let i=0;i<W*H;i++){ const p = pal[bin.charCodeAt(i)] || [0,0,0]; out[i*4]=p[0]; out[i*4+1]=p[1]; out[i*4+2]=p[2]; out[i*4+3]=255; }
  return out;
}

/* 손님이 만질 때 일어나는 일 */
export const FX = {
  look:'살펴보기', light:'불 켜고 끄기', steam:'김이 모락', water:'물 주기', chime:'딸랑딸랑', eat:'냠냠', open:'똑똑 열기', rest:'앉아서 쉬기'
};
