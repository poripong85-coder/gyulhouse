/* 온라인 집들이 엔진. 귤 하우스(gyulhouse.com)의 화면과 움직임을 그대로 옮기고, 집마다 다른 부분만 데이터로 뺐어요. */
import { W, H, parseDraw, decodePixels } from './scene.js';
import { decorate, dress } from './decor.js';
export { DOORS } from './doors.js';

/* ---------- 안내 친구 ---------- 13 x 16칸. e 눈, m 입, o/l 몸 색, p 볼, k 테두리, s 줄무늬 */
const BODY = {
  gyul: ["......kk.....",".....kgGk....","...kkkkkkk...","..klloooook..",".klleoooeook.",".klloooooook.",".klppomoppok.",".kllooMooook.","..klooooook..","...kkkkkkk..."],
  cat:  ["..kk.....kk..","..kok...kok..","..koskkksok..","..klloooook..",".klleoooeook.",".klloooooook.","kklppomoppokk",".kllooMooook.","..klooooook..","...kkkkkkk..."],
  dog:  [".............","..kkkkkkkkk..",".ksllooooosk.","kssllooooossk","kssleoooeossk","kssloooooossk",".kkppomoppkk.",".kllooMooook.","..klooooook..","...kkkkkkk..."],
  bunny:["..kopk.kpok..","..kopk.kpok..","..kookkkook..","..klloooook..",".klleoooeook.",".klloooooook.",".klppomoppok.",".kllooMooook.","..klooooook..","...kkkkkkk..."],
  bear: [".kkk.....kkk.",".koskkkkksok.","..klloooook..",".klloooooook.",".klleoooeook.",".kllowkwoook.",".klppwmwppok.",".kllooMooook.","..klooooook..","...kkkkkkk..."],
  chick:["......kk.....",".....kk......","...kkkkkkk...","..klloooook..",".klleoooeook.",".kllobbboook.",".klppoboppok.","kkllooMooookk","..klooooook..","...kkkkkkk..."],
  corn:["..kldododok..","..kleoooeok..","..kldododok..","..kppomoppk..","kGklooMoookGk","kGGkldodokGGk","kGxGklodkGxGk",".kGxGkokGxGk.",".kGGxGkGxGGk.","..kkkkkkkkk.."],
  sweetpotato:["..klloooook..",".klleoooeook.",".klloooooook.",".klppomoppok.",".kllooMooook.",".klloooossok.",".kllsooooook.","..kllooosok..","..klloooook..","...kkkkkkk..."],
  chestnut:["......k......",".....kok.....","...kklookk...","..klloooook..",".klleoooeook.",".klloooooook.",".klppomoppok.",".kllooMooook.",".kccccccccck.","..kkkkkkkkk.."],
  apple:["......kkGGk..","..kkk.kGkkk..",".klllkkkoook.",".klloooooook.",".klleoooeook.",".klloooooook.",".klppomoppok.",".kllooMooook.","..klooooook..","...kkkkkkk..."],
  tomato:["......k......","...kkGgGkk...","..kGgGGGgGk..",".kllgoGogook.","kllleoooeoook","klllooooooook","kllppomoppook","klllooMoooook",".klloooooook.","..kkkkkkkkk.."]
};
const EARS = { bunny:["...kk...kk...","..kook.kook..","..kopk.kpok..","..kopk.kpok.."], corn:["....kkkkk....","...kldodok...","..kldododok..","..klooooook.."], sweetpotato:["......kkk....","....kkYyyk...","...kYyyyyok..","..klyoyyook.."] };
/* 손님을 맞는 안내 친구. 처음 색은 colors의 첫 번째예요. */
export const GUIDES = {
  cat:{ name:'고양이', colors:['#F2A65A','#8E8A84','#FFFFFF','#4A4340'] }, dog:{ name:'강아지', colors:['#E8C48A','#FFFFFF','#A5713F','#6B5A4D'] },
  bear:{ name:'곰돌이', colors:['#B98354','#F3E3C8','#8A5A3C','#F5CDB6'] }, chick:{ name:'병아리', colors:['#FFD84A','#FFF1B8','#FFB65C','#FFFFFF'] },
  bunny:{ name:'토끼', colors:['#FFFFFF','#F7C6D0','#C9B7A2','#8E8A84'] },
  gyul:{ name:'귤', group:'과일과 채소', colors:['#F98A1C','#FFB23E','#F2683C','#8DBB4F'] }, corn:{ name:'옥수수', group:'과일과 채소', colors:['#FFD23F','#FFF0B0','#F7A83C','#C9A0DC'] },
  sweetpotato:{ name:'고구마', group:'과일과 채소', colors:['#B4527A','#C9705A','#8C5A9E','#D99A4E'] },
  chestnut:{ name:'알밤', group:'과일과 채소', colors:['#C07A45','#9C6240','#DDA366','#B5654A'] }, apple:{ name:'사과', group:'과일과 채소', colors:['#F0605A','#A9D066','#F5CE57','#F7A3AE'] },
  tomato:{ name:'토마토', group:'과일과 채소', colors:['#F4603A','#FF9442','#F7CB3C','#9CC45C'] }
};
/* 문 사진이 없을 때 쓰는 평범한 문. leaf는 열리는 문짝 자리, hinge는 경첩이 달린 쪽이에요. */
export const PLAIN_DOOR = { leaf:[54,16,52,84], hinge:'left', color:'#C89B6C', scene:{ type:'ops', draw:`r 0 0 160 100 #F1ECE2
r 0 0 160 3 #E3DCCF
r 0 95 160 5 #FFFFFF
r 0 94 160 1 #DDD5C7
r 0 100 160 20 #D6CFC3
r 0 100 160 1 #B9B0A2
g 0 101 160 19 20 #C7BFB2
r 48 10 64 90 #3B2416
r 49 11 62 89 #FBF8F1
r 53 15 54 85 #3B2416
r 54 16 52 84 #C89B6C
r 54 16 52 1 #DDB68B
s 58 18 46 80 9 #BE9061 v
r 60 23 40 30 #A87C50
r 61 24 38 28 #D2A777
r 61 24 38 1 #E3BE93
r 60 60 40 33 #A87C50
r 61 61 38 31 #D2A777
r 61 61 38 1 #E3BE93
r 98 52 6 9 #3B2416
r 99 53 4 7 #D9D5CC
r 92 55 9 3 #3B2416
r 93 56 8 1 #F4F2EC
e 80 32 1 1 #3B2416
r 116 44 7 11 #3B2416
r 117 45 5 9 #FFFFFF
e 119 48 1 1 #8E8A84
r 56 105 48 8 #3B2416
r 57 106 46 6 #B9A37E
s 59 106 43 6 3 #A8916B v
r 128 86 16 17 #3B2416
r 129 87 14 15 #F7F2E8
r 129 87 14 2 #E4DCCB
l 136 87 130 68 #3F7A44
l 136 87 136 62 #3F7A44
l 136 87 143 70 #3F7A44
e 130 67 4 4 #4E9A56
e 136 60 4 5 #5AA65A
e 143 69 4 4 #4E9A56
e 135 74 4 3 #6DB466` } };
const doorOf = d => (d && typeof d === 'object' && d.scene && Array.isArray(d.leaf)) ? d : PLAIN_DOOR;
export const HOMES = { apt:'아파트', house:'단독주택' };

const mix = (hex, to, k) => { const p = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)); const a = p(hex), b = p(to); return '#' + a.map((v,i) => Math.round(v+(b[i]-v)*k).toString(16).padStart(2,'0')).join(''); };
const INK = '#3B2416';
const SKIES = {
  day:  {name:'낮',   sky:'#CFE6F2', far:'#D3E4EC', bld:'#CBD2D7', win:null,      tint:null},
  dusk: {name:'노을', sky:'#F6C9A4', far:'#EFCFB8', bld:'#C9B9B4', win:'#FFD98A', tint:['#F2A65A',.10]},
  night:{name:'밤',   sky:'#2D3A5E', far:'#3A4770', bld:'#46506E', win:'#FFD86B', tint:['#1E2747',.34]},
  dawn: {name:'새벽', sky:'#E6D7E8', far:'#E0D6E4', bld:'#C7C3CF', win:'#F3E2A0', tint:['#8E7FB0',.10]}
};
const SKY_ORDER = ['auto','day','dusk','night','dawn'];
const autoSky = () => { const d = new Date(), h = d.getHours() + d.getMinutes()/60; return (h>=6.5 && h<17) ? 'day' : (h>=17 && h<19.5) ? 'dusk' : (h>=5 && h<6.5) ? 'dawn' : 'night'; };
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed>>>15, 1|seed); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; }; }
/* 받침이 있으면 앞, 없으면 뒤 */
export const josa = (word, a, b) => { const c = String(word).trim().slice(-1).charCodeAt(0) - 0xAC00; return (c >= 0 && c <= 11171 && c % 28) ? a : b; };

/* 직접 그린 집(gyulhouse.js)이 여기에 화가를 맡겨 둬요. */
export const OWN = { make:null };
/* 바깥 모습을 따로 그린 집은 여기에 이름과 그림을 맡겨 둬요 (cyan.js). */
export const OUTSIDE = {};

/* ---------- 도트 화가: 방 그림 한 장을 그려요 (집 화면과 꾸미기 화면이 같이 써요) ---------- */
export function painter(ctx, still){
  let SKY = SKIES.day, mine = null;
  const own = () => (mine = mine || OWN.make(ctx, still, (g,t) => guide(g,t,{kind:'gyul',color:'#F98A1C'}))), sky = () => Object.keys(SKIES).find(k => SKIES[k]===SKY);
  const R = (x,y,w,h,col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
  const P = (x,y,col) => R(x,y,1,1,col);
  function ell(cx,cy,rx,ry,col){
    ctx.fillStyle = col; cx = Math.round(cx); cy = Math.round(cy); rx = Math.round(rx); ry = Math.round(ry);
    for (let y=-ry; y<=ry; y++){ const f = 1 - (y*y)/((ry+.5)*(ry+.5)), hw = Math.floor(rx*Math.sqrt(Math.max(0,f)) + .5); ctx.fillRect(cx-hw, cy+y, hw*2+1, 1); }
  }
  function line(x0,y0,x1,y1,col){ const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1-x0), Math.abs(y1-y0)))); for (let i=0;i<=n;i++) P(x0+(x1-x0)*i/n, y0+(y1-y0)*i/n, col); }
  function poly(v, col, dx){
    const ys = v.filter((_,i) => i%2), y0 = Math.max(0,Math.floor(Math.min(...ys))), y1 = Math.min(H-1,Math.ceil(Math.max(...ys)));
    for (let y=y0; y<=y1; y++){
      const xs = [], n = v.length/2, yy = y+.5;
      for (let i=0;i<n;i++){ const ax=v[i*2],ay=v[i*2+1],j=(i+1)%n,bx=v[j*2],by=v[j*2+1]; if ((ay<=yy)!==(by<=yy)) xs.push(ax+(yy-ay)/(by-ay)*(bx-ax)); }
      xs.sort((a,b) => a-b);
      for (let i=0;i+1<xs.length;i+=2){ const a = Math.round(xs[i]), b = Math.round(xs[i+1]); if (b>a) R(a+dx,y,b-a,1,col); }
    }
  }
  const alpha = (a, fn) => { const p = ctx.globalAlpha; ctx.globalAlpha = p*Math.max(0,Math.min(1,a)); fn(); ctx.globalAlpha = p; };
  function stars(x,y,w,h,seed,t){ if (SKY !== SKIES.night) return; const r = rng(seed); for (let i=0;i<10;i++){ const sx=x+r()*w, sy=y+r()*h, ph=r()*6; P(sx,sy, Math.sin((t||0)*2+ph) > .3 ? '#FFFFFF' : '#8C9BC8'); } }
  function view(x,y,w,h,t){
    ctx.save(); ctx.beginPath(); ctx.rect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); ctx.clip();
    R(x,y,w,h,SKY.sky); stars(x,y,w,h*.5,Math.round(x*7+y),t);
    const r = rng(Math.round(x*3+w)), base = y+h;
    for (let bx=x+w*.35; bx<x+w; bx+=11+r()*6){ const bh = h*(.35+r()*.35), bw = 9+r()*4; R(bx,base-bh,bw,bh, r()<.5?SKY.bld:SKY.far); for (let wy=base-bh+3; wy<base-6; wy+=5) for (let wx=bx+2; wx<bx+bw-2; wx+=4) if (r()<.6) R(wx,wy,2,2, SKY.win && r()<.6 ? SKY.win : SKY===SKIES.night ? '#39425E' : '#B5BDC4'); }
    for (let tx=x; tx<x+w+8; tx+=9) ell(tx, base-1, 7, 3+r()*Math.min(8,h*.18), ['#6E9C5A','#7DAA66','#668F52'][Math.floor(r()*3)]);
    ctx.restore();
  }
  const flecks = (x,y,w,h,n,col) => { const r = rng(Math.round(x*31+y*17+n)); for (let i=0;i<n;i++) P(x+r()*w, y+r()*h, col); };
  const cache = new WeakMap();
  function compile(scene){
    if (cache.has(scene)) return cache.get(scene);
    let out;
    if (scene.type === 'pixels'){ const cv = document.createElement('canvas'); cv.width=W; cv.height=H; cv.getContext('2d').putImageData(new ImageData(decodePixels(scene),W,H),0,0); out = { img:cv }; }
    else out = { ops:parseDraw(scene.draw).ops };
    cache.set(scene, out); return out;
  }
  /* wob(n): n번째 물건이 지금 얼마나 흔들리는지 */
  function scene(sc, t, wob, st){
    if (sc.type==='home') return own().room(sc.id, t, sky(), st);
    const c = compile(sc);
    if (c.img){ ctx.drawImage(c.img,0,0); return; }
    R(0,0,W,H,'#EFECE6');
    for (const op of c.ops){
      const v = op.v, dx = op.k && wob ? wob(op.k) : 0;
      switch (op.t){
        case 'r': R(v[0]+dx,v[1],v[2],v[3],v[4]); break;
        case 'e': ell(v[0]+dx,v[1],v[2],v[3],v[4]); break;
        case 'l': line(v[0]+dx,v[1],v[2]+dx,v[3],v[4]); break;
        case 'p': op.o<1 ? alpha(op.o, () => poly(v,op.c,dx)) : poly(v,op.c,dx); break;
        case 'a': alpha(v[0], () => R(v[1]+dx,v[2],v[3],v[4],v[5])); break;
        case 'g': for (let x=v[0]+v[4]-1; x<v[0]+v[2]; x+=v[4]) R(x+dx,v[1],1,v[3],v[5]); for (let y=v[1]+v[4]-1; y<v[1]+v[3]; y+=v[4]) R(v[0]+dx,y,v[2],1,v[5]); break;
        case 's': if (v[6]==='v') for (let x=v[0]; x<v[0]+v[2]; x+=v[4]) R(x+dx,v[1],1,v[3],v[5]); else for (let y=v[1]; y<v[1]+v[3]; y+=v[4]) R(v[0]+dx,y,v[2],1,v[5]); break;
        case 'f': flecks(v[0]+dx,v[1],v[2],v[3],v[4],v[5]); break;
        case 'v': view(v[0]+dx,v[1],v[2],v[3],t); break;
      }
    }
  }
  const tint = a => { if (SKY.tint) alpha(SKY.tint[1]*(a ?? 1), () => R(0,0,W,H,SKY.tint[0])); };
  const sparkle = (x,y,col) => { P(x,y-1,col); P(x-1,y,col); P(x+1,y,col); P(x,y+1,col); P(x,y,'#FFFFFF'); };

  function guide(g, t, look){
    const base = look?.color || '#F98A1C', kind = BODY[look?.kind] ? look.kind : 'gyul', k = g.scale || 2;
    const C = {k:INK, o:base, l:mix(base,'#FFFFFF',.32), p:'#FF7B7B', g:'#2F6E37', G:'#5AA65A', s:mix(base,INK,.35), w:mix(base,'#FFFFFF',.7), b:'#F07F1F', e:INK, m:INK, M:'#A33A22', x:'#4F7F3C', n:'#8A5A34', N:'#C08A58', c:'#F0D3A4', d:mix(base,INK,.14), y:'#FFD668', Y:'#FFE9A0'};
    const lift = g.lift || 0, ox = Math.round(g.x - 6.5*k), feet = Math.round(g.y - lift);
    const walk = g.moving ? Math.floor(t*8)%2 : 0, breathe = (!g.moving && !lift && !still && !g.sit) ? Math.floor(t*1.5)%2 : 0, up = walk || breathe;
    const oy = feet - (g.sit ? 16 : 17)*k - up*k, S = (cx,cy,col) => R(ox+cx*k, oy+cy*k, k, k, col);
    alpha(lift > 2 ? .1 : .16, () => ell(Math.round(g.x), Math.round(g.y), lift > 2 ? 3*k : 5*k, 1, '#000'));
    const open = g.talk && Math.floor(t*9)%2 === 0;
    const rows = [...(EARS[kind] || []).map((r,i) => [2+i,r]), ...BODY[kind].map((r,i) => [6+i,r])];
    for (const [r,row] of rows) for (let col=0; col<13; col++){
      const ch = row[col]; if (!ch || ch==='.') continue;
      if (ch==='e' && g.sleep){ S(col,r,C.o); R(ox+col*k, oy+r*k+k-1, k, 1, INK); continue; }
      S(col, r, ch==='M' ? (open ? C.M : C.o) : (C[ch] || C.o));
    }
    if (look?.wear) dress(S, kind, look.wear);
    if (!g.sit){ for (const col of [3,4]){ S(col,16+up,INK); if (up) S(col,16,INK); } for (const col of [8,9]){ if (!walk) S(col,16+up,INK); if (up) S(col,16,INK); } }
    if (g.sleep && !still) for (let i=0;i<3;i++){ const p = (t*.45 + i/3)%1; alpha(Math.sin(p*Math.PI), () => { const x=Math.round(ox+13*k+p*8), y=Math.round(oy+7*k-p*16); R(x,y,3,1,INK); P(x+1,y+1,INK); R(x,y+2,3,1,INK); }); }
    if (g.wave){ if (Math.floor(t*4)%4 < 2) sparkle(ox-3, oy+8*k, '#FFD23F'); else sparkle(ox+13*k+2, oy+10*k, '#FFD23F'); }
  }

  /* 문 그림에서 문짝만 떼어 경첩 쪽으로 접으면 어떤 문이든 열려요. */
  let cut = null;
  function door(t, st, spec, look, behind){
    if (spec?.scene?.type==='home') return own().door(t, st, sky(), behind);
    const D = doorOf(spec), [x,y,w,h] = D.leaf, right = D.hinge === 'right', o = st.open, shake = st.shake>0 && !still ? (Math.floor(t*50)%2 ? 1 : -1) : 0;
    scene(D.scene, t); if (spec?.wear) decorate(brush, D.leaf, spec.wear, t, still); tint(.8);
    if (st.sil>.01 && o===0) alpha(st.sil*.9, () => { R(x+1,y+h-1,w-2,1,'#FFE08A'); R(x-2,y+h,w+4,1,'#FFF1C4'); });   // 문틈으로 새는 불빛
    if (o<=0 && !shake) return behind?.();
    cut = cut || document.createElement('canvas'); cut.width = w; cut.height = h; cut.getContext('2d').drawImage(ctx.canvas,x,y,w,h,0,0,w,h);
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (o<=0){ ctx.drawImage(cut,x+shake,y); ctx.restore(); return; }
    ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
    const fl = Math.round(h*.78), cx = x+w/2;
    R(x,y,w,h,'#FFE6B0'); ell(cx,y+h*.42,w*.3,h*.26,'#FFD98E'); R(cx-w*.3,y+h*.42,w*.6+1,fl-h*.42,'#FFD98E'); R(x,y+fl,w,h-fl,'#E2C08F'); R(x,y+fl,w,1,'#CFA877'); R(x,y+fl+7,w,1,'#D4B183');
    alpha(.5+.1*Math.sin(t*2), () => ell(cx+w*.28,y+11,5,4,'#FFF6D6')); ctx.restore();
    behind?.();
    const n = Math.max(5,Math.round(w*(1-.86*o))), lx = right ? x+w-n : x;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(cut,0,0,w,h,lx,y,n,h); ctx.restore();
    alpha(o*.35, () => R(lx,y,n,h,'#000')); R(right ? lx : lx+n-1,y,1,h,INK);
  }

  function outside(t, home, look, spec, lit, party){
    if (home==='gyul') return own().outside(t, sky(), lit, party);
    if (OUTSIDE[home]) return OUTSIDE[home](brush, ctx, t, { sky:SKY===SKIES.day ? '#A9D0EC' : SKY.sky, night:SKY===SKIES.night, lit, still, tint });
    const night = SKY===SKIES.night, col = look.color, wood = doorOf(spec).color || PLAIN_DOOR.color, warm = lit || night, pane = night ? '#3E4A6A' : '#A9CFE6';
    R(0,0,W,H, SKY===SKIES.day ? '#DCEFF3' : SKY.sky); stars(60,0,100,50,12,t);
    if (night){ ell(104,16,4,4,'#FFF4C4'); ell(106,14,3,3,SKY.sky); }
    for (const [cx0,cy,sp] of [[20,12,3],[110,8,2],[150,24,4]]){ const cx = ((cx0+(still?0:t*sp))%190)-15; ell(cx,cy,7,2,'#FFFFFF'); ell(cx-4,cy-2,3,2,'#FFFFFF'); ell(cx+3,cy-2,4,2,'#FFFFFF'); }
    for (let x=0;x<W;x++) R(x,84-26*Math.exp(-(((x-104)/44)**2)),1,60,'#B4D69A');
    const m = x => 88-(30*Math.exp(-(((x-128)/24)**2))+16*Math.exp(-(((x-94)/14)**2)));
    for (let x=64;x<W;x++){ const top = Math.round(m(x)); R(x,top,1,96-top,x<128?'#6DB466':'#5AA65A'); P(x,top,'#2F6E37'); }
    const tr = rng(61); for (let i=0;i<50;i++){ const x=68+tr()*92, top=m(x), y=top+3+tr()*(94-top); if (y<94) R(x,y,2,2,tr()<.5?'#2F6E37':'#88C463'); }
    let ex = 49;
    if (home === 'house'){
      R(17,48,66,48,INK); R(18,49,64,46,'#F8F1E2'); R(76,49,6,46,'#E6DCC8');
      p(INK,10,50,50,16,90,50); p('#C9694A',13,49,50,18,87,49); for (let y=26;y<48;y+=5) alpha(.35, () => { const h=(y-18)*1.19; R(50-h,y,h*2,1,'#7A3A26'); });
      R(66,20,8,16,INK); R(67,21,6,14,'#D98B6A');
      if (warm) alpha(.32+(still?0:.08*Math.sin(t*2)), () => ell(66,68,14,11,'#FFE08A'));
      R(58,60,16,15,INK); R(59,61,14,13,warm?'#FFC870':col); R(65,61,1,13,INK); R(59,67,14,1,INK);
      ell(50,38,5,5,INK); ell(50,38,4,4,night?'#FFE3A0':'#BFD9E6');
      R(27,66,18,30,INK); R(28,67,16,29,wood); R(30,70,12,11,'#DDE5E6'); P(41,85,'#FFE08A'); ex = 36;
    } else {
      R(21,0,56,96,INK); R(22,0,54,96,'#F4EFE6'); R(70,0,6,96,'#E2DACB');
      const r = rng(97); for (let y=2;y<80;y+=7) for (let c=0;c<4;c++){ const x=26+c*12, l=r()<.4; R(x,y,9,4,SKY.win&&l?SKY.win:pane); R(x-1,y+4,11,1,'#D6CCBA'); }
      R(ex-9,81,18,2,'#8E8A84'); R(ex-6,83,12,13,INK); R(ex-5,84,10,12,night?'#FFE3A0':wood); R(ex,84,1,12,INK);
      if (warm) alpha(.32+(still?0:.08*Math.sin(t*2)), () => ell(54,39,9,6,'#FFE08A'));
      R(50,37,9,4,warm?'#FFC870':col); R(54,37,1,4,mix(col,'#FFFFFF',.4));
    }
    R(0,94,W,26,'#A6D681'); R(0,94,W,1,'#88C463');
    const g = rng(31); for (let i=0;i<30;i++){ const x=g()*W, y=97+g()*22; P(x,y,'#88C463'); P(x+1,y-1,'#88C463'); }
    for (let y=96;y<H;y++){ const hw=Math.round(6+(y-96)*.5); R(ex-hw,y,hw*2,1,'#EFD7A2'); P(ex-hw,y,'#DCBC80'); P(ex+hw-1,y,'#DCBC80'); }
    for (const [tx,ty,r] of [[8,86,8],[92,88,7]]){ R(tx,ty+r-2,2,8,'#7A4B25'); ell(tx,ty,r+1,r+1,'#2F6E37'); ell(tx,ty,r,r,'#5AA65A'); ell(tx-2,ty-2,2,2,'#88C463'); }
    for (const [x,y,cl] of [[100,104,'#FF9FB0'],[118,112,'#FFD23F'],[150,116,'#FFFFFF'],[140,101,'#FF9FB0'],[10,110,'#FFFFFF']]) sparkle(x,y,cl);
    tint();
    if (party){ const q = rng(53), cs = [col,'#FFD23F','#5AA65A','#FF9FB0','#FFFFFF']; for (let i=0;i<26;i++){ const sx=q()*W, sy=q()*H, sp=6+q()*10, y=still?sy:(sy+t*sp)%H; if (y<92) R(sx+(still?0:Math.sin(t*2+i)*2),y,i%2?1:2,i%2?2:1,cs[i%5]); } }
  }
  function p(col,...v){ poly(v,col,0); }
  const brush = { R, P, ell, alpha };
  return { R, P, ell, alpha, sparkle, scene, tint, guide, door, outside, sky:s => { SKY = SKIES[s] || SKIES.day; }, get skyNow(){ return SKY; } };
}

/* ---------- 집 한 채를 화면에 올려요 ---------- */
const SHELL = `
<div class="stage"><canvas class="view" width="160" height="120" tabindex="0" role="img"></canvas><div class="fx"></div><div class="roomtag" hidden></div><button type="button" class="sound"></button></div>
<section class="panel" aria-label="안내"><div class="speaker"><canvas class="face" width="15" height="17" hidden></canvas><div class="who-box"><span class="who"></span><span class="where"></span></div></div>
<p class="line" aria-hidden="true"></p><p class="sr" aria-live="polite"></p><ul class="tags" hidden></ul><div class="actions"></div></section>
<nav class="route" aria-label="집 안 동선" hidden><div class="route-head"><div class="modes" role="group" aria-label="둘러보는 방법"><button type="button" class="m-tour">안내 투어</button><button type="button" class="m-free">자유 탐색</button></div><button type="button" class="skybtn"></button></div><ol></ol><p class="hint"></p></nav>`;

export function mountHouse(root, house, opts = {}){
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, stop = new AbortController(), sig = { signal:stop.signal };
  const timers = new Set(), later = (fn,ms) => { const id = setTimeout(() => { timers.delete(id); if (!stop.signal.aborted) fn(); }, ms); timers.add(id); return id; };
  root.innerHTML = SHELL;
  const $ = s => root.querySelector(s);
  const view=$('.view'), fxEl=$('.fx'), lineEl=$('.line'), liveEl=$('.sr'), whoEl=$('.who'), whereEl=$('.where'), faceEl=$('.face'), tagsEl=$('.tags'), actEl=$('.actions'), routeEl=$('.route'), routeList=$('ol'), roomtag=$('.roomtag'), hintEl=$('.hint'), soundBtn=$('.sound'), skyBtn=$('.skybtn');
  const vctx = view.getContext('2d'), off = document.createElement('canvas'); off.width=W; off.height=H;
  const octx = off.getContext('2d'), pen = painter(octx, RM), fctx = faceEl.getContext('2d'), fpen = painter(fctx, RM);
  const fit = () => { const r = view.getBoundingClientRect(), k = Math.max(1, Math.ceil(r.width*(devicePixelRatio||1)/W)); if (view.width !== W*k){ view.width = W*k; view.height = H*k; } };
  const ro = new ResizeObserver(fit); ro.observe(view); fit();

  const look = { kind:house.guide?.kind || 'gyul', color:house.guide?.color || '#F98A1C', wear:house.wear }, gName = house.guide?.name || GUIDES[look.kind]?.name || '귤';
  const END = { id:'end', name:'바깥', where:'집들이 끝', end:true, tags:[house.name], alt:`${house.name}의 바깥 모습`,
    line:house.ending || `${house.name}, 어땠어? 아래 방명록에 한마디 남겨 주면 정말 기쁠 거야!`, hint:'바깥이야. 불빛이 켜진 창이 우리 집이야. 잔디에서 쉬어도 되고, 현관을 누르면 다시 들어가.',
    spots: (house.home === 'house'
      ? [{name:'현관',r:[27,66,18,30],fx:'home'},{name:'창문',r:[57,59,18,17],fx:'light',say:'우리 집 창문이야.'}]
      : [{name:'현관',r:[40,80,18,16],fx:'home'},{name:'창문',r:[46,33,17,12],fx:'light',say:'저 창이 우리 집이야.'}]).concat({name:'잔디',r:[0,96,160,24],fx:'rest',say:'잔디에 앉았어. 구름이 천천히 지나가.'}), ...house.end };
  const STOPS = [...house.rooms, END], N = STOPS.length, state = STOPS.map(s => ({ on:true, dim:false, fx:(s.spots||[]).map(() => ({ wob:0, t:0 })) })); state[N-1].on = false;
  const TOTAL = STOPS.reduce((n,s) => n+(s.spots||[]).length, 0), key = opts.storageKey || null;
  const FLOOR = s => s.end ? 114 : s.floor ?? 117;
  const restSpot = s => (s.spots||[]).findIndex(h => h.fx==='rest');

  const guide = {x:78,y:100,tx:78,ty:100,moving:false,wave:false,talk:false,sit:false,sleep:false,lift:0,hop:0,hopDur:.42,hopWait:0,visible:false};
  const door = {phase:'closed',open:0,sil:0,silTarget:0,shake:0,busy:false};
  let mode='door', idx=0, seen=new Set(), arrive=null, hl=null, skyMode='auto', fade=0, stay=Date.now(), found=new Set();
  const rest = {on:false,start:0,lastAct:0,timer:null,line:0};
  if (key) try { found = new Set(JSON.parse(localStorage.getItem(key)||'[]')); } catch {}
  const refreshSky = () => pen.sky(skyMode==='auto' ? autoSky() : skyMode); refreshSky();

  /* 말풍선 */
  let typing=null, full='';
  function say(text, instant){ if (!text) return; clearInterval(typing); full=text; liveEl.textContent=text; if (RM||instant){ lineEl.textContent=text; typing=null; return; } let i=0; lineEl.textContent=''; typing=setInterval(() => { i++; lineEl.textContent=text.slice(0,i); if (i>=text.length){ clearInterval(typing); typing=null; } }, 34); }
  const finish = () => { if (!typing) return false; clearInterval(typing); typing=null; lineEl.textContent=full; return true; };
  function pop(text,x,y,cls){ const s=document.createElement('span'); s.className='pop'+(cls?' '+cls:''); s.textContent=text; s.style.left=x/W*100+'%'; s.style.top=y/H*100+'%'; fxEl.append(s); later(() => s.remove(), cls?1700:900); }
  function button(label,fn,ghost){ const b=document.createElement('button'); b.type='button'; b.className='btn'+(ghost?' ghost':''); b.textContent=label; b.addEventListener('click',fn); return b; }
  const li = (txt,cls) => { const l=document.createElement('li'); l.textContent=txt; if (cls) l.className=cls; return l; };
  function setTag(small,name){ const s=document.createElement('small'); s.textContent=small; roomtag.replaceChildren(s,name); roomtag.hidden=false; }

  /* 소리 */
  let ac=null, soundOn=true; try { soundOn = localStorage.getItem('jip-sound')!=='off'; } catch {}
  const syncSound = () => { soundBtn.setAttribute('aria-pressed',String(soundOn)); soundBtn.textContent = soundOn?'소리 켜짐':'소리 꺼짐'; }; syncSound();
  soundBtn.addEventListener('click', () => { soundOn=!soundOn; syncSound(); try { localStorage.setItem('jip-sound',soundOn?'on':'off'); } catch {} });
  function tone(f,type,vol,dur,delay=0,glide){ if (!soundOn) return; try { ac=ac||new (window.AudioContext||window.webkitAudioContext)(); if (ac.state==='suspended') ac.resume(); const n=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f,n); if (glide) o.frequency.exponentialRampToValueAtTime(glide,n+Math.min(.12,dur*.6)); g.gain.setValueAtTime(.0001,n); g.gain.exponentialRampToValueAtTime(vol,n+.006); g.gain.exponentialRampToValueAtTime(.0001,n+dur); o.connect(g).connect(ac.destination); o.start(n); o.stop(n+dur+.02); } catch {} }
  const tok=()=>tone(240,'triangle',.55,.15,0,80), boing=()=>tone(420,'sine',.25,.22,0,880), blip=()=>{tone(660,'square',.05,.08);tone(990,'square',.05,.08,.07);}, nom=()=>{tone(520,'square',.05,.06);tone(780,'square',.05,.06,.06);}, click=()=>tone(1800,'square',.04,.03), chime=()=>[1568,2093,1760].forEach((f,i)=>tone(f,'sine',.05,.9,i*.13));
  let amb=null, ambN=0;
  const ambStop = () => { clearInterval(amb); amb=null; };
  const ambStart = () => { ambStop(); ambN=0; amb=setInterval(() => { const f=[392,440,523,587,659,784][Math.floor(Math.random()*6)]; tone(f,'sine',.04,2.4); if (ambN++%4===0) tone(f/2,'triangle',.025,3.2); },1500); };

  const prev = document.createElement('canvas'); prev.width=W; prev.height=H;
  const snapshot = () => { if (RM) return; prev.getContext('2d').drawImage(off,0,0); fade=1; };

  /* 문 앞 */
  function doorIntro(again){
    actEl.classList.remove('explore'); if (again) snapshot(); stopRest(true);
    mode='door'; Object.assign(door,{phase:'closed',open:0,sil:0,silTarget:0,shake:0,busy:false}); guide.visible=false; guide.wave=false;
    faceEl.hidden=true; whoEl.textContent='문 앞'; whereEl.textContent=house.name; tagsEl.hidden=true; routeEl.hidden=true; roomtag.hidden=true;
    view.setAttribute('aria-label',`${house.name}의 닫힌 현관문`);
    say('문 앞에 도착했어요. 문을 두 번 두드려 보세요. 누군가 열어 줄 거예요.', true);
    actEl.replaceChildren(button('똑똑', knockKnock));
  }
  const DOOR = doorOf(house.door), DX = Math.max(20,Math.min(136,DOOR.leaf[0]+DOOR.leaf[2]/2)), DY = DOOR.leaf[1]+DOOR.leaf[3];
  const knock = n => { door.shake=.18; tok(); pop('똑!',DX-24+n*16,34+(n%2)*6); door.silTarget = n===1?.55:1; };
  function knockKnock(){
    if (mode!=='door' || door.phase!=='closed' || door.busy) return; door.busy=true;
    const b=actEl.querySelector('button'); if (b) b.disabled=true;
    const still = fn => () => { if (mode==='door') fn(); };
    knock(1); later(still(() => knock(2)),360); later(still(() => { pop('누구세요?',80,22,'voice'); say('…누구세요?'); }),1000);
    later(still(() => { door.phase='opening'; Object.assign(guide,{visible:true,x:DX,y:DY,tx:DX,ty:DY,lift:0,hop:0,wave:false,sit:false,sleep:false}); }),1900);
  }
  function greet(){
    if (mode!=='door') return;
    door.phase='greet'; guide.wave=true; guide.hopWait=.6; boing(); faceEl.hidden=false; whoEl.textContent=gName; whereEl.textContent='이 집 안내 담당';
    view.setAttribute('aria-label',`문이 열리고 ${gName}${josa(gName,'이','가')} 나와 폴짝폴짝 인사한다`);
    say(house.greeting || `아, 집들이 왔구나! 어서 와. ${house.owner ? `여기는 ${house.owner}네 집이고, 나는` : '나는 이 집'} 안내를 맡은 ${gName}${josa(gName,'이야','야')}. 한 바퀴 구경시켜 줄까, 아니면 편하게 둘러볼래?`);
    actEl.replaceChildren(button('구경 시작',() => go(0,1)), button('혼자 둘러볼게',() => enter(0,1),true));
    if (root.contains(document.activeElement)) actEl.firstChild.focus({preventScroll:true});
  }

  /* 동선 */
  routeList.replaceChildren(...STOPS.map((s,i) => { const l=document.createElement('li'), b=document.createElement('button'), n=document.createElement('span'); b.type='button'; n.className='n'; n.textContent=String(i+1).padStart(2,'0'); b.append(n,s.name); b.addEventListener('click',() => { const f=i>=idx?1:-1; mode==='explore'?enter(i,f):go(i,f); }); l.append(b); return l; }));
  function syncRoute(){
    routeEl.hidden=false; $('.m-tour').setAttribute('aria-pressed',String(mode==='tour')); $('.m-free').setAttribute('aria-pressed',String(mode==='explore'));
    hintEl.textContent = mode==='explore' ? `그림 속 물건을 눌러 보세요. ${gName}${josa(gName,'이','가')} 걸어가서 살펴봐요. 빈 곳을 누르면 그쪽으로 걸어가요. 키보드는 ← →.` : '그림을 눌러도 다음 공간으로 넘어가요. 키보드는 ← → 키.';
    [...routeList.querySelectorAll('button')].forEach((b,k) => { k===idx ? b.setAttribute('aria-current','step') : b.removeAttribute('aria-current'); b.classList.toggle('seen',seen.has(k)); });
    skyBtn.textContent = '하늘: '+(skyMode==='auto' ? `지금 시각 (${SKIES[autoSky()].name})` : SKIES[skyMode].name);
  }
  $('.m-tour').addEventListener('click',() => { if (mode!=='tour') go(idx,1); }); $('.m-free').addEventListener('click',() => { if (mode!=='explore') enter(idx,1); });
  skyBtn.addEventListener('click',() => { skyMode=SKY_ORDER[(SKY_ORDER.indexOf(skyMode)+1)%5]; refreshSky(); syncRoute(); click(); if (mode==='explore' && !rest.on) say(skyMode==='auto' ? `하늘을 지금 시각에 맞췄어. 지금은 ${pen.skyNow.name}이야.`.replace('이야',josa(pen.skyNow.name,'이야','야')) : `창밖을 ${pen.skyNow.name}으로 바꿨어.`); });

  function place(i,from,to){ snapshot(); stopRest(true); idx=i; seen.add(i); hl=null; const s=STOPS[i]; Object.assign(guide,{visible:true,wave:false,talk:false,sit:false,sleep:false,lift:0,hop:0}); guide.y=guide.ty=FLOOR(s); guide.x = RM?to:(from>=0&&!s.min?-14:W+14); guide.tx=to; faceEl.hidden=false; whoEl.textContent=gName; whereEl.textContent=s.where||s.name; view.setAttribute('aria-label',s.alt||s.name); return s; }
  const standAt = s => Math.max(14,Math.min(146,s.stand ?? (s.end?104:130)));
  function go(i,from){
    if (i<0||i>=N) return; actEl.classList.remove('explore'); mode='tour';
    const s=place(i,from,standAt(STOPS[i])); arrive=() => { blip(); if (s.end){ guide.wave=true; guide.hopWait=.2; } };
    setTag(`${String(i+1).padStart(2,'0')} / ${String(N).padStart(2,'0')}`, s.name); say(s.line);
    const tags=(s.tags||[]).filter(Boolean); tagsEl.hidden=!tags.length; tagsEl.replaceChildren(...tags.map(t => li(t)));
    const back=button('이전',() => go(idx-1,-1),true); back.disabled=i===0;
    if (s.end) actEl.replaceChildren(back,button('자유롭게 둘러보기',() => enter(0,1)),button('다시 똑똑',() => doorIntro(true),true)); else actEl.replaceChildren(back,button('다음',() => go(idx+1,1)));
    syncRoute(); if (s.end) opts.onEnd?.();
  }

  /* 자유 탐색 */
  const clampX = x => Math.max(STOPS[idx].min||12,Math.min(150,x));
  function walk(x,cb){ guide.tx=clampX(x); if (Math.abs(guide.x-guide.tx)<.6){ arrive=null; cb?.(); } else arrive=cb||null; }
  function enter(i,from){
    if (i<0||i>=N) return; mode='explore'; const s=place(i,from,standAt(STOPS[i])); arrive=null; setTag('자유 탐색',s.name);
    say(s.hint || `${s.name}${josa(s.name,'이야','야')}. 물건을 눌러서 구경해 봐.`); exploreUI(); syncRoute();
  }
  const mmss = n => String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  function stats(){ if (mode!=='explore') return; const a=[li(`발견 ${found.size} / ${TOTAL}`,'stat'),li('머문 시간 '+mmss(Math.floor((Date.now()-stay)/1000)),'stat')]; if (rest.on) a.push(li('함께 쉰 시간 '+mmss(Math.floor((Date.now()-rest.start)/1000)),'rest')); tagsEl.hidden=false; tagsEl.replaceChildren(...a); }
  const mark = (i,j) => { const id=`${STOPS[i].id}:${j}`; if (found.has(id)) return; found.add(id); if (key) try { localStorage.setItem(key,JSON.stringify([...found])); } catch {} stats(); };
  /* 집이 고쳐져서 사라진 물건은 세지 않아요 */
  { const ok=new Set(STOPS.flatMap(s => (s.spots||[]).map((_,j) => `${s.id}:${j}`))); found=new Set([...found].filter(x => ok.has(x))); }
  function exploreUI(){
    const a=button(idx>0?'← '+STOPS[idx-1].name:'←',() => enter(idx-1,-1),true), b=button(idx<N-1?STOPS[idx+1].name+' →':'→',() => enter(idx+1,1),true); a.disabled=idx===0; b.disabled=idx===N-1;
    const j=restSpot(STOPS[idx]); let mid;
    if (j<0){ mid=document.createElement('span'); mid.className='spacer'; }
    else mid = rest.on ? button('일어나기',() => { stopRest(); say('기지개 쭉. 다시 둘러보자!'); }) : button('쉬기',() => startRest(j));
    actEl.replaceChildren(a,mid,b); actEl.classList.add('explore'); stats();
  }
  function startRest(j){
    if (rest.on) return; const h=STOPS[idx].spots[j]; mark(idx,j);
    walk(h.r[0]+h.r[2]/2, () => {
      const lines=[h.say||'잠깐 앉았다 갈래.',`창밖은 지금 ${pen.skyNow.name}.`,'여기선 시간이 천천히 가.','멍하니 있는 중.'];
      guide.sit=true; guide.sleep=false; guide.ty=Math.max(60,Math.min(STOPS[idx].end ? 114 : 117,h.r[1]+h.r[3]*.72)); rest.on=true; rest.start=rest.lastAct=Date.now(); rest.line=0; say(lines[0]);
      clearInterval(rest.timer); rest.timer=setInterval(() => { rest.line=(rest.line+1)%lines.length; if (!typing) say(lines[rest.line]); },11000); ambStart(); exploreUI();
    });
  }
  function stopRest(silent){ guide.sit=false; guide.sleep=false; if (!rest.on) return; rest.on=false; clearInterval(rest.timer); ambStop(); guide.ty=FLOOR(STOPS[idx]); if (!silent) exploreUI(); }
  const inside = (h,x,y) => x>=h.r[0]&&x<h.r[0]+h.r[2]&&y>=h.r[1]&&y<h.r[1]+h.r[3];
  /* 겹치면 더 작은 물건이 먼저 */
  function hit(x,y){ let best=-1,area=1e9; (STOPS[idx].spots||[]).forEach((h,j) => { const a=h.r[2]*h.r[3]; if (inside(h,x,y)&&a<area){ best=j; area=a; } }); return best; }
  function tap(x,y){
    const j=hit(x,y); if (j<0){ stopRest(); walk(x,null); return; }
    const h=STOPS[idx].spots[j], st=state[idx], fx=st.fx[j], cx=h.r[0]+h.r[2]/2; mark(idx,j);
    if (h.fx==='rest'){ if (!rest.on) startRest(j); return; } stopRest();
    walk(cx, () => {
      if (h.fx==='home'){ enter(0,1); return; }
      fx.wob=1; hl={r:h.r,t:1.4}; let text=h.say||h.name;
      if (h.fx==='light'){ st.on=!st.on; click(); text=(st.on?'딸깍, 불을 켰어. ':'딸깍, 불을 껐어. ')+text; }
      else if (h.fx==='steam'){ fx.t=4; tone(330,'sine',.05,.4); }
      else if (h.fx==='water'){ fx.t=2.4; tone(500,'sine',.03,.3); tone(620,'sine',.03,.3,.12); }
      else if (h.fx==='chime'){ fx.t=1.5; chime(); }
      else if (h.fx==='eat'){ nom(); pop('냠',cx,h.r[1]+2,'voice'); }
      else if (h.fx==='open'){ tok(); later(tok,300); pop('똑똑',cx,h.r[1]+h.r[3]/2,'voice'); }
      else click();
      say(text);
    });
  }
  const point = e => { const r=view.getBoundingClientRect(); return [(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]; };
  view.addEventListener('click',e => { if (mode==='door'){ if (door.phase==='closed') knockKnock(); else if (door.phase==='greet') go(0,1); return; } if (mode==='explore'){ tap(...point(e)); return; } if (finish()) return; if (idx<N-1) go(idx+1,1); });
  view.addEventListener('mousemove',e => { view.style.cursor = mode!=='explore'||hit(...point(e))>=0?'pointer':'crosshair'; });
  view.addEventListener('keydown',e => { if ((e.key==='Enter'||e.key===' ')&&mode!=='explore'){ e.preventDefault(); view.click(); } });
  document.addEventListener('keydown',e => { if (opts.noKeys||e.target.closest?.('input,textarea,select')||(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')) return; const d=e.key==='ArrowRight'?1:-1; if (mode==='tour'){ go(idx+d,d); return; } if (mode!=='explore') return; e.preventDefault(); stopRest(); if (d<0?guide.x<=(STOPS[idx].min||12)+.6:guide.x>=149.4){ enter(idx+d,d); return; } walk(guide.tx+d*26,null); },sig);

  function update(dt){
    const dx=guide.tx-guide.x;
    if (Math.abs(dx)>.6){ guide.x+=Math.sign(dx)*Math.min(Math.abs(dx),(RM?1e4:95)*dt); guide.moving=true; } else { guide.x=guide.tx; if (guide.moving){ guide.moving=false; const f=arrive; arrive=null; f?.(); } }
    const dy=guide.ty-guide.y; guide.y = Math.abs(dy)>.3 ? guide.y+dy*Math.min(1,dt*6) : guide.ty;
    if (guide.hop>0){ guide.hop=Math.max(0,guide.hop-dt); guide.lift=Math.sin(Math.PI*(1-guide.hop/guide.hopDur))*7; } else guide.lift=0;
    if (guide.wave&&!guide.moving&&guide.hop===0&&!RM){ guide.hopWait-=dt; if (guide.hopWait<=0){ guide.hop=guide.hopDur; guide.hopWait=1.4; } }
    if (rest.on&&!guide.sleep&&Date.now()-rest.lastAct>8000) guide.sleep=true;
    fade=Math.max(0,fade-dt/.4); for (const f of state[idx].fx){ f.wob=Math.max(0,f.wob-dt/1.2); f.t=Math.max(0,f.t-dt); } if (hl&&(hl.t-=dt)<=0) hl=null;
    if (mode==='door'){ door.shake=Math.max(0,door.shake-dt); door.sil+=(door.silTarget-door.sil)*Math.min(1,dt*5); if (door.phase==='opening'){ door.open=Math.min(1,door.open+dt/(RM?.01:.9)); if (door.open>=1){ door.phase='out'; boing(); guide.hop=RM?0:guide.hopDur; guide.tx=DX+8; guide.ty=113; arrive=null; later(greet,RM?0:650); } } }
  }
  function render(t){
    if (mode==='door'){ const b=door.phase==='opening'||(door.phase==='out'&&guide.y<104); pen.door(t,door,house.door,look,b&&guide.visible?() => pen.guide(guide,t,look):null); if (!b&&guide.visible) pen.guide(guide,t,look); }
    else {
      const s=STOPS[idx], st=state[idx], spots=s.spots||[];
      if (s.end) pen.outside(t,house.home,look,house.door,st.on,mode==='tour');
      else {
        pen.scene(s.scene,t,n => { const f=st.fx[n-1]; return f&&f.wob>0&&!RM?Math.round(Math.sin(t*28)*1.6*f.wob):0; },st); const own=s.scene.type==='home'; if (!own) pen.tint(.8);
        const L=spots.findIndex(h => h.fx==='light');
        if (L>=0&&!own){ const h=spots[L].r, x=h[0]+h[2]/2, y=h[1]+h[3]/2, n=pen.skyNow.name==='밤'; if (st.on) pen.alpha((n?.3:.16)+(RM?0:.05*Math.sin(t*2)),() => pen.ell(x,y,20,17,'#FFE08A')); else pen.alpha(n?.42:.16,() => pen.R(0,0,W,H,'#14182A')); }
        spots.forEach((h,j) => { const f=st.fx[j]; if (f.t<=0) return; const x=h.r[0]+h.r[2]/2, y=h.r[1], a=Math.min(1,f.t);
          if (h.fx==='steam') for (let i=0;i<4;i++){ const p=(t*.8+i/4)%1; pen.alpha(a*Math.sin(p*Math.PI)*.9,() => pen.R(x-3+Math.sin(t*3+i*1.7)*2+(i%2)*3,y+2-p*16,1,2,'#FFFFFF')); }
          if (h.fx==='water') for (let i=0;i<7;i++){ const p=(t*1.3+i/7)%1; pen.alpha(a,() => pen.R(h.r[0]+h.r[2]*(i+.5)/7,y-10+p*22,1,2,'#7FC4EA')); }
          if (h.fx==='chime') for (let i=0;i<5;i++) if (Math.sin(t*9+i*2)>0) pen.sparkle(h.r[0]+h.r[2]*(i+.5)/5,y+h.r[3]*((i*37%50)/50),'#FFD23F'); });
      }
      if (hl&&Math.floor(t*6)%2===0){ const [x,y,w,h]=hl.r; pen.R(x,y,w,1,'#FFD23F'); pen.R(x,y+h-1,w,1,'#FFD23F'); pen.R(x,y,1,h,'#FFD23F'); pen.R(x+w-1,y,1,h,'#FFD23F'); }
      if (mode==='explore') spots.forEach((h,j) => { if (found.has(`${s.id}:${j}`)) return; const a=Math.sin(t*2.2+j*1.7); if (a>.55) pen.alpha((a-.55)/.45,() => pen.sparkle(h.r[0]+h.r[2]/2,h.r[1]+Math.min(8,h.r[3]/2),'#FFE59A')); });
      pen.guide(guide,t,look);
    }
    if (fade>0){ octx.globalAlpha=fade; octx.drawImage(prev,0,0); octx.globalAlpha=1; }
    guide.talk=!!typing;
    if (!faceEl.hidden){ fctx.clearRect(0,0,15,17); fpen.guide({x:7,y:16,scale:1,talk:guide.talk,sleep:guide.sleep},RM?0:t,look); }
    vctx.imageSmoothingEnabled=false; vctx.drawImage(off,0,0,view.width,view.height);
  }
  let last=performance.now(), raf=0;
  const frame = now => { update(Math.max(0,Math.min(.05,(now-last)/1000))); last=now; render(now/1000); raf=requestAnimationFrame(frame); };
  const tick=setInterval(() => { stats(); if (skyMode==='auto') refreshSky(); },1000);
  doorIntro(); raf=requestAnimationFrame(frame);
  return { go, enter, destroy(){ stop.abort(); cancelAnimationFrame(raf); clearInterval(tick); clearInterval(typing); clearInterval(rest.timer); ambStop(); timers.forEach(clearTimeout); ro.disconnect(); ac?.close(); root.replaceChildren(); } };
}
