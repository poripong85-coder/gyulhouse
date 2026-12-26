/* 첫 화면의 견본: 귤 하우스를 그대로 옮기고 안내 친구도 그대로 귤이에요. 이 파일을 불러오면 화가(painter)가 'home' 그림을 그릴 수 있어요. */
import { OWN } from './house.js';

OWN.make = (c, RM, drawGuide) => {
const W=160, H=120, sway = a => RM ? 0 : a;
const world = {lampOn:true, eaten:new Set(), steam:0, mirror:0, hug:0, mobA:0, mobB:0, water:0, houseLight:false};
let SKY, mode = '';
const INK='#3B2416', O='#F98A1C', OD='#D9620B', OL='#FFB347', BL='#FF7B7B',
      LEAF='#5AA65A', LD='#2F6E37', STEM='#A86B3C',
      WOOD='#8E4B30', WOODD='#6A3420', WOODL='#A0583A', GRAIN='#98523A',
      GL='#DDE5E6', GLS='#C8D3D6', GLH='#F1F5F5';
const R = (x,y,w,h,col) => { c.fillStyle = col; c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
const P = (x,y,col) => R(x,y,1,1,col);
function ell(cx,cy,rx,ry,col){
  c.fillStyle = col; cx = Math.round(cx); cy = Math.round(cy);
  for (let y=-ry; y<=ry; y++){
    const f = 1 - (y*y)/((ry+.5)*(ry+.5));
    const hw = Math.floor(rx*Math.sqrt(Math.max(0,f)) + .5);
    c.fillRect(cx-hw, cy+y, hw*2+1, 1);
  }
}
function alpha(a, fn){ const p = c.globalAlpha; c.globalAlpha = a; fn(); c.globalAlpha = p; }
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed>>>15, 1|seed); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; }; }
function sparkle(x,y,col){ P(x,y-1,col); P(x-1,y,col); P(x+1,y,col); P(x,y+1,col); P(x,y,'#FFFFFF'); }
const SKIES = {
  day:  {name:'낮',   sky:'#CFE6F2', far:'#D3E4EC', bld:'#CBD2D7', win:null,      tint:null},
  dusk: {name:'노을', sky:'#F6C9A4', far:'#EFCFB8', bld:'#C9B9B4', win:'#FFD98A', tint:['#F2A65A',.10]},
  night:{name:'밤',   sky:'#2D3A5E', far:'#3A4770', bld:'#46506E', win:'#FFD86B', tint:['#1E2747',.34]},
  dawn: {name:'새벽', sky:'#E6D7E8', far:'#E0D6E4', bld:'#C7C3CF', win:'#F3E2A0', tint:['#8E7FB0',.10]}
};
const SKY_ORDER = ['auto','day','dusk','night','dawn'];
function tint(a){ if (SKY.tint) alpha(SKY.tint[1]*(a==null?1:a), () => R(0,0,W,H,SKY.tint[0])); }
function stars(x,y,w,h,seed,t){
  if (SKY !== SKIES.night) return;
  const r = rng(seed);
  for (let i=0;i<10;i++){ const sx=x+r()*w, sy=y+r()*h, ph=r()*6; P(sx,sy, Math.sin((t||0)*2+ph) > .3 ? '#FFFFFF' : '#8C9BC8'); }
}

/* ---------- shared pieces ---------- */
function relief(cx, cy, kind){
  const pts = {
    d1:[[0,0]], d2:[[-2,-2],[2,2]], d3:[[-3,-3],[0,0],[3,3]], d4:[[-2,-2],[2,-2],[-2,2],[2,2]],
    sun:[[-1,-2],[0,-2],[1,-2],[-1,2],[0,2],[1,2],[-2,-1],[-2,0],[-2,1],[2,-1],[2,0],[2,1],[0,-4],[0,4],[-4,0],[4,0],[-3,-3],[3,-3],[-3,3],[3,3]],
    star:[[0,-4],[0,-3],[0,-2],[0,-1],[0,0],[0,1],[0,2],[0,3],[0,4],[-4,0],[-3,0],[-2,0],[-1,0],[1,0],[2,0],[3,0],[4,0],[-2,-2],[2,-2],[-2,2],[2,2]],
    spiral:[[-1,-3],[0,-3],[1,-3],[2,-2],[3,-1],[3,0],[3,1],[2,2],[1,3],[0,3],[-1,3],[-2,2],[-3,1],[-3,0],[-2,-1],[-1,-1],[0,-1],[1,0],[0,1]],
    ooo:[[-4,0],[-3,0],[-4,1],[-3,1],[-1,0],[0,0],[-1,1],[0,1],[2,0],[3,0],[2,1],[3,1]],
    blank:[]
  }[kind];
  for (const [dx,dy] of pts) P(cx+dx+1, cy+dy+1, '#C6BFB2');
  for (const [dx,dy] of pts) P(cx+dx, cy+dy, '#E2DDD3');
}
function pickRelief(r){
  const v = r();
  return v<.25?'blank':v<.40?'d1':v<.55?'d2':v<.65?'d3':v<.75?'d4':v<.82?'sun':v<.89?'star':v<.95?'spiral':'ooo';
}
function tileWall(x0,y0,w,h,s,seed,big){
  const r = rng(seed);
  R(x0,y0,w,h,'#D5D0C6');
  for (let y=y0; y<y0+h; y+=s) for (let x=x0; x<x0+w; x+=s){
    const tx=x+1, ty=y+1, tw=s-1, th=s-1;
    const cw=Math.min(tw, x0+w-tx), ch=Math.min(th, y0+h-ty);
    const kind = pickRelief(r), shade = r();
    if (cw<=0 || ch<=0) continue;
    R(tx,ty,cw,ch, shade<.5 ? '#F8F7F2' : '#F2F0E9');
    R(tx,ty,cw,1,'#FFFFFF');
    if (ch===th) R(tx,ty+th-1,cw,1,'#E2DED4');
    if (cw!==tw || ch!==th) continue;
    if (big) relief(tx+Math.floor(tw/2), ty+Math.floor(th/2), kind);
    else if (kind!=='blank') P(tx+2, ty+2, '#CFC9BE');
  }
}
function frosted(x,y,w,h){
  R(x,y,w,h,GL);
  for (let k=0; k<w; k+=2) R(x+k,y,1,h,GLS);
  R(x,y,w,1,GLH);
}

/* ---------- scene: the middle door (중문) ---------- */
function sceneDoor(t, st, guideBehind){
  // wall + floor
  R(0,0,W,100,'#EFECE6'); R(0,0,W,3,'#E3DFD7');
  R(0,100,W,20,'#D6D1C7'); R(0,100,W,1,'#BDB6A9'); R(0,110,W,1,'#C7C1B5');
  for (let x=10; x<W; x+=20) R(x,101,1,19,'#C7C1B5');
  // handmade tile wainscot, left
  tileWall(0,62,38,38,6,7,false); R(0,61,38,1,'#CFC9BE');
  // oak cabinet with papers, right
  R(126,6,34,94,'#C89A63'); R(126,6,1,94,'#A97E4C');
  R(135,6,1,94,'#BD8E58'); R(150,6,1,94,'#BD8E58');
  R(129,44,2,12,'#A97E4C'); P(131,45,'#A97E4C'); P(131,54,'#A97E4C');
  R(138,16,14,18,'#FBFAF6'); for (const [yy,ww] of [[19,9],[22,7],[25,10],[28,6]]) R(140,yy,ww,1,'#B9B3A9');
  R(143,14,3,3,'#3D7CC9');
  R(140,38,13,9,'#9DC4E4'); R(143,41,6,2,'#FFFFFF'); R(145,40,3,1,'#FFFFFF');
  R(134,52,12,14,'#F7D7DE'); ell(140,58,3,2,'#F2A36B'); P(139,58,INK); P(141,58,INK);
  R(148,60,7,3,'#7A7A7A'); ell(152,74,2,2,'#2F7F86');

  const dx = st.shake>0 ? (Math.floor(t*50)%2 ? 1 : -1) : 0;
  const fx = 42 + dx;
  R(fx,12,77,89,WOODD); R(fx+1,13,75,1,WOODL);
  // what is behind the door: warm light, the arch, the floor
  const ix = fx+3, iy = 15;
  R(ix,iy,71,85,'#FFE6B0');
  R(ix+12,iy+20,32,46,'#FFD98E'); R(ix+14,iy+17,28,3,'#FFD98E'); R(ix+18,iy+15,20,2,'#FFD98E');
  R(ix,iy+66,71,19,'#E2C08F'); R(ix,iy+66,71,1,'#CFA877'); R(ix,iy+73,71,1,'#D4B183');
  alpha(.5 + .1*Math.sin(t*2), () => ell(ix+52,iy+10,5,4,'#FFF6D6'));
  if (guideBehind) guideBehind();

  // fixed narrow leaf (right)
  const rx = ix+49;
  R(rx,iy,22,85,WOOD); R(rx,iy,1,85,WOODD); R(rx+19,iy+2,1,81,GRAIN);
  R(rx+4,iy+5,14,62,WOODD); frosted(rx+5,iy+6,12,60);
  R(rx+4,iy+70,14,12,WOODD); frosted(rx+5,iy+71,12,10);

  // opening leaf (left), hinged on the left
  const open = st.open;
  const w = Math.max(5, Math.round(49*(1-.86*open))), s = w/49;
  R(ix,iy,w,85,WOOD);
  for (const g of [3,17,30,44]) if (g*s < w-2) R(ix+Math.round(g*s), iy+2, 1, 81, GRAIN);
  const gx = ix+Math.round(6*s), gw = Math.max(1, Math.round(37*s));
  R(gx-1,iy+6,gw+2,60,WOODD); frosted(gx,iy+7,gw,58);
  alpha(.18, () => R(gx,iy+7,gw,58,'#FFE6B0'));
  if (st.sil > 0.01 && open < .3){
    alpha(st.sil*.85*(1-open*3), () => { ell(gx+gw/2, iy+57, 8, 6, '#F98A1C'); R(gx+gw/2, iy+49, 2, 2, '#5AA65A'); });
    alpha(st.sil*.5, () => { for (let k=0; k<gw; k+=2) R(gx+k,iy+7,1,58,GLS); });
  }
  R(gx-1,iy+70,gw+2,13,WOODD); R(gx,iy+71,gw,11,WOODL);
  if (open < .5){ const hx = ix+w-6; R(hx,iy+40,2,10,'#CFCAC0'); R(hx-6,iy+43,7,2,'#A9A398'); R(hx-6,iy+42,6,1,'#E2DED6'); }
  R(ix+w-1,iy,1,85,WOODD);
  if (open > 0) alpha(open*.35, () => R(ix,iy,w,85,'#000'));
  R(fx,100,77,2,'#B5AFA4');
}

function archSpan(y){
  const L=48, Rr=124, top=16, rad=20;
  if (y < top) return null;
  if (y < top+rad){ const dy = top+rad-y; const dx = Math.round(rad - Math.sqrt(rad*rad - dy*dy)); return [L+dx, Rr-dx]; }
  return [L, Rr];
}
function sceneArch(t){
  // the living room seen through the arch
  R(48,16,76,104,'#F4F1EA');
  R(48,21,76,1,'#CFCAC0');
  R(48,22,76,62,'#F7F5F0'); for (let x=50; x<124; x+=4) R(x,22,1,62,'#E7E2D9');
  R(76,30,22,54,SKY.sky); stars(76,30,22,10,4,t); R(79,40,7,44,SKY.far); R(90,36,6,48,SKY.far);
  if (SKY.win) for (const [wx,wy] of [[81,46],[83,58],[92,42],[92,62],[81,70],[93,52]]) R(wx,wy,2,2,SKY.win);
  R(86,30,1,54,'#E8EEF0'); R(76,30,22,1,'#E8EEF0');
  alpha(.45, () => { for (let x=76; x<98; x+=3) R(x,30,1,54,'#FFFFFF'); });
  R(54,46,9,38,'#9A9DA2'); ell(58,54,3,3,'#B9BCC0'); ell(58,64,3,3,'#B9BCC0');
  R(48,84,76,36,'#DDBB8E'); R(48,84,76,1,'#C9A272'); R(48,91,76,1,'#CDA676');
  R(52,97,72,23,'#A9CDEB');
  for (let yy=101; yy<120; yy+=8) for (let xx=56 + ((yy/8)%2)*6; xx<122; xx+=12) ell(xx,yy,4,2,'#6DBB72');
  R(104,90,20,5,'#3A3836'); R(108,95,2,10,'#3A3836');
  // wall with the arch carved out
  for (let y=0; y<H; y++){
    const sp = archSpan(y);
    if (!sp){ R(40,y,120,1,'#F2EFE9'); continue; }
    R(40,y,sp[0]-40,1,'#F2EFE9'); R(sp[1],y,160-sp[1],1,'#F2EFE9');
    P(sp[0],y,'#DAD4CA'); P(sp[1]-1,y,'#E6E1D8');
    if (y===16) R(sp[0],y,sp[1]-sp[0],1,'#DAD4CA');
  }
  // kitchen tiles, counter, machine
  R(0,0,40,H,'#F7F6F2');
  for (let x=7; x<40; x+=8) R(x,0,1,78,'#DCD9D2');
  for (let y=7; y<78; y+=8) R(0,y,40,1,'#DCD9D2');
  R(40,0,1,H,'#DCD6CC');
  R(6,60,14,18,'#EEEBE4'); R(8,61,10,3,'#D8D4CC'); R(9,66,8,9,'#3A3633'); R(10,67,2,3,'#5A5450');
  R(0,78,40,3,'#E9E6DF'); R(0,81,40,39,'#F7F7F5'); R(20,82,1,38,'#E2E0DA'); R(17,85,1,6,'#C8C5BE'); R(23,85,1,6,'#C8C5BE');
  tint();
  if (!world.lampOn) alpha(SKY===SKIES.night ? .4 : .14, () => R(0,0,W,H,'#14182A'));
  // ceramic scalloped pendant with a warm glow
  if (world.lampOn) alpha((SKY===SKIES.night ? .32 : .2) + sway(.07*Math.sin(t*2)), () => ell(140,32,17,15,'#FFE08A'));
  R(140,0,1,19,'#8C8780');
  for (let k=0; k<6; k++){ const hw = Math.round(2 + k*1.3); R(140-hw,19+k,hw*2+1,1,'#FBFAF6'); P(140-hw,19+k,'#CFC9BE'); P(140+hw,19+k,'#CFC9BE'); }
  for (let i=-2; i<=2; i++){ ell(140+i*4,25,2,1,'#FBFAF6'); P(140+i*4,27,'#CFC9BE'); }
  ell(140,29,3,2, world.lampOn ? '#FFF3C2' : '#D9D5CB');
}

/* ---------- scene: living room floor, from above ---------- */
const BERRIES = [[47,43],[55,39],[63,37],[72,39],[80,43],[85,51],[47,53],[56,48],[65,46],[74,49],[53,59],[62,56],[71,58],[80,58],[64,64]];
function sceneLiving(t){
  R(0,0,W,H,'#EAD3AC');
  for (let y=0, row=0; y<H; y+=8, row++){
    R(0,y,W,1,'#DABE90');
    for (let x=(row*29)%48; x<W; x+=48) R(x,y+1,1,7,'#DABE90');
  }
  const r = rng(5); for (let i=0;i<60;i++) P(r()*W, r()*H, '#E0C597');
  // tablet
  R(117,0,43,29,'#2B2B2D'); R(120,0,37,26,'#DCE6F1'); R(124,4,20,2,'#FFFFFF');
  // gingham cloth
  R(16,12,94,86,'#F4D7D7');
  alpha(.5, () => { for (let x=16; x<110; x+=6) R(x,12,3,86,'#E2A9AF'); for (let y=12; y<98; y+=6) R(16,y,94,3,'#E2A9AF'); });
  for (let x=16; x<110; x+=2){ P(x,11,'#F4D7D7'); P(x+1,98,'#F4D7D7'); }
  // scalloped oval plate
  ell(64,50,32,22,'#E2DACA'); ell(64,50,31,21,'#FBF8F1'); ell(64,50,25,16,'#F3EEE2'); ell(64,50,24,15,'#FBF8F1');
  for (let a=0; a<Math.PI*2; a+=Math.PI/14) P(64+Math.cos(a)*30, 50+Math.sin(a)*20, '#E2DACA');
  // strawberries
  const berries = BERRIES;
  berries.forEach(([bx,by], bi) => {
    if (world.eaten.has(bi)) return;
    ell(bx,by,4,3,'#C9302A'); ell(bx-1,by-1,3,2,'#E8493A');
    P(bx-2,by,'#F6D97A'); P(bx+1,by+1,'#F6D97A'); P(bx,by-1,'#F6D97A'); P(bx+2,by-1,'#F6D97A');
    R(bx-2,by-4,5,1,'#4E9A3A'); P(bx,by-5,LD);
  });
  // clover-shaped cup of tea
  const lobes = [[37,75],[37,87],[31,81],[43,81]];
  for (const [px,py] of lobes) ell(px,py,6,6,'#D8D0BF');
  for (const [px,py] of lobes) ell(px,py,5,5,'#FBF8F1');
  ell(37,81,6,6,'#FBF8F1');
  for (const [px,py] of lobes) ell(px+(37-px)/3,py+(81-py)/3,3,3,'#4A2318');
  ell(37,81,4,4,'#4A2318'); R(34,76,2,1,'#7A4A36');
  R(20,79,6,4,'#D8D0BF'); R(21,80,4,2,'#FBF8F1');
  // patchwork cushion
  const cols = ['#F2E6C8','#C96A55','#B9A2C8','#8A6B5A','#F0D7A8','#D9C2A6','#E8A09A','#A7C08A'];
  const q = rng(17);
  for (let y=76; y<H; y+=11) for (let x=94; x<W; x+=11){
    R(x,y,10,10, cols[Math.floor(q()*cols.length)]);
    alpha(.25, () => { R(x,y+9,10,1,'#000'); R(x+9,y,1,10,'#000'); });
    alpha(.5, () => R(x,y,9,1,'#FFFFFF'));
    P(x+10,y+10,'#6E5B4E');
  }
  if (world.steam > 0){
    for (let i=0;i<4;i++){
      const p = (t*.8 + i/4) % 1;
      alpha(world.steam*Math.sin(p*Math.PI)*.9, () => R(35 + Math.sin(t*3+i*1.7)*2 + (i%2)*3, 72 - p*16, 1, 2, '#FFFFFF'));
    }
  }
  tint(.5);
}

/* ---------- scene: bathroom ---------- */
function mirrorSpan(y){
  const top=16, bot=90; if (y<top || y>bot) return null;
  const tt = (y-top)/(bot-top);
  const hw = 23*Math.pow(Math.sin(Math.PI*Math.pow(tt,1.25)), .5);
  const cx = 86 - 8*tt;
  return [Math.round(cx-hw), Math.round(cx+hw)];
}
function sceneBath(t){
  R(0,0,W,H,'#E3D293');
  const r = rng(13);
  for (let y=0; y<H; y+=5) for (let x=0; x<W; x+=5){ const v=r(); R(x,y,4,4, v<.45?'#F6E7AE':v<.85?'#F2E0A0':'#F9EEC6'); }
  // door, open toward us
  R(0,0,30,H,'#F3F5F8'); R(29,0,1,H,'#D4D8DE'); alpha(.6, () => R(0,0,8,H,'#E3E7EE'));
  // stainless panel
  R(48,8,66,90,'#9E9D99'); for (let y=9; y<97; y+=2) R(49,y,64,1,'#ABAAA6');
  R(48,8,66,1,'#C4C3BF'); R(113,8,1,90,'#7F7E7A'); R(48,97,66,1,'#7F7E7A');
  // mango mirror
  for (let y=15; y<=91; y++){ const s = mirrorSpan(Math.min(90,Math.max(16,y))); if (s) R(s[0]-1,y,s[1]-s[0]+2,1,'#2A2A2A'); }
  for (let y=16; y<=90; y++){
    const s = mirrorSpan(y); if (!s || s[1]-s[0] < 2) continue;
    R(s[0],y,s[1]-s[0],1,'#F7EFCF');
    if ((y-16)%5===0) R(s[0],y,s[1]-s[0],1,'#E9DCA9');
    for (let x=s[0]; x<s[1]; x++) if (x%5===0) P(x,y,'#E9DCA9');
    const gx = s[0] + 3 + (y-16)*.35;
    if (gx+2 < s[1]) alpha(.8, () => R(gx,y,2,1,'#FFFFFF'));
  }
  // toothbrushes
  R(92,92,17,3,'#C8C7C3');
  R(94,82,1,10,'#E35B5B'); R(97,80,1,12,'#4A90D9'); R(100,83,1,9,'#F0C040');
  R(103,80,3,12,'#FFFFFF'); R(103,79,3,1,'#4A90D9');
  R(126,34,4,3,'#555555'); R(127,37,2,5,'#555555');
  if (world.mirror > 0) alpha(Math.min(1,world.mirror)*.8, () => drawGuide({x:84, y:72, scale:1, talk:false}, t));
  // cosy hug: a warm frame that breathes
  const a = .08 + world.hug*.2 + sway(.05*Math.sin(t*1.4));
  alpha(a, () => { R(0,0,W,4,'#F2A93B'); R(0,H-4,W,4,'#F2A93B'); R(0,4,4,H-8,'#F2A93B'); R(W-4,4,4,H-8,'#F2A93B'); });
  alpha(a*.6, () => { R(4,4,W-8,3,'#F2A93B'); R(4,H-7,W-8,3,'#F2A93B'); R(4,7,3,H-14,'#F2A93B'); R(W-7,7,3,H-14,'#F2A93B'); });
}

/* ---------- scene: veranda ---------- */
function sceneVeranda(t){
  R(0,0,94,H,'#EEF0EE'); for (let x=8; x<94; x+=16) R(x,0,1,H,'#E7E9E7');
  // window view
  R(94,0,66,H,SKY.sky); stars(97,0,13,60,8,t); if (SKY===SKIES.night){ ell(103,16,3,3,'#FFF4C4'); P(104,15,'#2D3A5E'); }
  R(110,8,40,86,SKY.bld);
  { const lr = rng(77); for (let y=12; y<90; y+=6) for (let x=112; x<148; x+=5){ const lit = lr() < .45; R(x,y,3,3, (SKY.win && lit) ? SKY.win : (SKY===SKIES.night ? '#39425E' : '#B5BDC4')); } }
  R(150,22,10,72,SKY.far);
  ell(104,110,15,13,'#6E9C5A'); ell(126,114,15,10,'#7DAA66'); ell(150,106,13,15,'#668F52'); ell(116,102,7,6,'#86B36E');
  R(92,0,5,H,'#3C3E40'); R(136,0,4,H,'#E6E8E7'); R(137,0,1,H,'#C9CDCC'); R(141,44,3,14,'#BFC4C6');
  // drying bar + hooks
  R(0,10,94,2,'#D6D9D8'); for (const hx of [10,20,30,80,88]) R(hx,12,1,4,'#C7CBCA');
  // hanging rhipsalis
  for (let y=12; y<58; y++){ const k=(y-12)/46; P(Math.round(30-k*7),y,'#3A3A3A'); P(Math.round(30+k*7),y,'#3A3A3A'); }
  for (let i=0;i<6;i++){ for (let k=0;k<10;k++) P(24+i*2.4 + (i-2.5)*k*.18, 57-k, k%3?'#4C7D3D':'#6EA15A'); }
  R(22,57,17,10,'#3B3E40'); R(23,57,15,1,'#55595C');
  for (let i=0;i<14;i++){
    const len = 26 + ((i*7)%17)*2;
    for (let k=0;k<len;k++){
      const x = 21 + i*1.3 + (i-6.5)*k*.07 + sway(Math.sin(t*1.1 + i*.7 + k*.06))*k*.035;
      P(x, 66+k, k%3 ? '#4C7D3D' : '#6EA15A');
    }
  }
  // two mobiles: dried persimmons, and ceramic snowflakes
  const sw = (y, ph) => { const e = ph ? world.mobB : world.mobA; return sway(Math.sin(t*(1.1 + e*2.5) + ph))*((y-10)/100)*(2.4 + e*9); };
  for (let y=10; y<116; y++){ P(58 + sw(y,0), y, '#C8D67A'); P(72 + sw(y,1.3), y, '#E6E6E0'); }
  const ps = (y) => 58 + sw(y,0);
  R(ps(24)-1,24,3,5,'#8A6A3A'); P(ps(24),29,'#8A6A3A');
  ell(ps(44),44,3,3,'#E57B2B'); R(ps(44)-2,40,5,1,'#5A3B22'); P(ps(44)-1,43,'#F2A15A');
  R(ps(62)-1,62,3,6,'#7A5A30');
  ell(ps(84),84,3,3,'#E57B2B'); R(ps(84)-2,80,5,1,'#5A3B22'); P(ps(84)-1,83,'#F2A15A');
  for (const y of [30,44,58,72,86,100]){
    const x = 72 + sw(y,1.3);
    ell(x,y,4,3,'#D6D6CF'); ell(x,y,3,2,'#FAFAF6'); P(x-4,y,'#FAFAF6'); P(x+4,y-1,'#FAFAF6'); P(x,y,'#C8C8C2');
  }
  if (world.water > 0){
    for (let i=0;i<6;i++){
      const p = (t*1.3 + i/6) % 1;
      alpha(Math.min(1, world.water), () => R(23 + i*2.6, 34 + p*22, 1, 2, '#7FC4EA'));
    }
  }
  tint(.8);
}

/* ---------- scene: the tangerine house ---------- */
function shadedBall(cx,cy,rx,ry){
  // flat ball with a dark outline, light rim top-right, deep rim bottom-left (the guide's shading)
  for (let y=-ry-1; y<=ry+1; y++) for (let x=-rx-1; x<=rx+1; x++){
    const d = (x*x)/((rx+.5)*(rx+.5)) + (y*y)/((ry+.5)*(ry+.5));
    if (d > 1.0) { const d2 = (x*x)/((rx+1.5)*(rx+1.5)) + (y*y)/((ry+1.5)*(ry+1.5)); if (d2 <= 1) P(cx+x,cy+y,INK); continue; }
    let col = O;
    if (d > .78){ const a = Math.atan2(y,x); if (a < -0.2 && a > -1.9) col = OL; else if (a > 1.6 || a < -2.9) col = OD; }
    P(cx+x,cy+y,col);
  }
}
/* our unit. The block runs past the top of the frame and trees hide the ground floors,
   so the floor can't be counted. */
const HOME_WIN = [50,37,9,4];
function sceneEnd(t){
  const night = SKY===SKIES.night;
  R(0,0,W,H, SKY===SKIES.day ? '#DCEFF3' : SKY.sky); stars(60,0,100,50,12,t);
  if (night){ ell(104,16,4,4,'#FFF4C4'); ell(106,14,3,3,SKY.sky); }
  for (const [cx0,cy,sp] of [[20,12,3],[110,8,2],[150,24,4]]){
    const cx = ((cx0 + (RM?0:t*sp)) % 190) - 15;
    ell(cx,cy,7,2,'#FFFFFF'); ell(cx-4,cy-2,3,2,'#FFFFFF'); ell(cx+3,cy-2,4,2,'#FFFFFF');
  }
  // the hill on the right: a far ridge, then the near mountain with its trees
  for (let x=0; x<W; x++){
    const far = 96 - (26*Math.exp(-(((x-104)/44)**2)) + 12);
    R(x, far, 1, 96-far, '#B4D69A');
  }
  const mtn = x => 96 - (50*Math.exp(-(((x-128)/24)**2)) + 26*Math.exp(-(((x-94)/14)**2)) + 8);
  for (let x=64; x<W; x++){
    const top = Math.round(mtn(x));
    R(x, top, 1, 96-top, x < 128 ? '#6DB466' : '#5AA65A');
    P(x, top, '#2F6E37');
  }
  const tr = rng(61);
  for (let i=0;i<70;i++){
    const x = 68 + tr()*92, top = mtn(x), y = top + 3 + tr()*(94-top-3);
    if (y > 94) continue;
    R(x, y, 2, 2, tr() < .5 ? '#2F6E37' : '#88C463');
  }
  // neighbouring block, left edge
  R(0,22,15,74,INK); R(0,23,14,73,'#E9E3D8');
  { const wr = rng(83); for (let y=27; y<88; y+=7) for (let x=2; x<14; x+=7){ const lit = wr() < .45; R(x,y,5,4, SKY.win && lit ? SKY.win : night ? '#3E4A6A' : '#A9CFE6'); } }
  // the apartment, cut off by the top of the frame
  const bx=22, bw=54, bh=96;
  R(bx-1,0,bw+2,bh,INK); R(bx,0,bw,bh,'#F4EFE6'); R(bx+bw-6,0,6,bh,'#E2DACB');
  const wr = rng(97);
  for (let y=2; y < bh-16; y+=7){
    for (let col=0; col<4; col++){
      const x = bx+4+col*12, lit = wr() < .4;
      R(x,y,9,4, SKY.win && lit ? SKY.win : night ? '#3E4A6A' : '#A9CFE6');
      R(x-1,y+4,11,1,'#D6CCBA');
    }
  }
  // entrance, with a little tangerine over the canopy
  const ex = bx+bw/2;
  R(ex-9,bh-15,18,2,'#8E8A84');
  ell(ex, bh-19, 3, 3, INK); ell(ex, bh-19, 2, 2, O); R(ex, bh-23, 1, 2, STEM); P(ex+1, bh-23, LEAF);
  R(ex-6,bh-13,12,13,INK); R(ex-5,bh-12,10,12, night ? '#FFE3A0' : '#BFD9E6'); R(ex,bh-12,1,12,INK);
  // ground, path, trees, flowers
  R(0,94,W,26,'#A6D681'); R(0,94,W,1,'#88C463');
  const g = rng(31); for (let i=0;i<30;i++){ const x=g()*W, y=97+g()*22; P(x,y,'#88C463'); P(x+1,y-1,'#88C463'); }
  for (let y=96; y<H; y++){ const hw = Math.round(6 + (y-96)*.5); R(ex-hw,y,hw*2,1,'#EFD7A2'); P(ex-hw,y,'#DCBC80'); P(ex+hw-1,y,'#DCBC80'); }
  for (const [tx,ty,r] of [[8,86,8],[28,84,8],[70,84,8],[84,90,5]]){
    R(tx,ty+r-2,2,8,'#7A4B25'); ell(tx,ty,r+1,r+1,'#2F6E37'); ell(tx,ty,r,r,'#5AA65A'); ell(tx-2,ty-2,2,2,'#88C463');
  }
  for (const [fx,fy,col] of [[100,104,'#FF9FB0'],[118,112,'#FFD23F'],[150,116,'#FFFFFF'],[140,101,'#FF9FB0'],[16,110,'#FFFFFF']]){ sparkle(fx,fy,col); P(fx,fy,'#E0A000'); }
  tint();
  // our window: a tangerine-coloured curtain, warmer with the light on
  const [hx,hy,hw2,hh] = HOME_WIN, warm = world.houseLight || night;
  if (warm) alpha(.32 + sway(.08*Math.sin(t*2)), () => ell(hx+4,hy+2,9,6,'#FFE08A'));
  R(hx,hy,hw2,hh, warm ? '#FFC870' : '#F98A1C');
  R(hx+4,hy,1,hh, warm ? '#F98A1C' : '#FFB347');
  if (mode === 'tour'){
    const q = rng(53);
    const cols = [O,'#FFD23F',LEAF,'#FF9FB0','#FFFFFF'];
    for (let i=0;i<26;i++){
      const sx=q()*W, sy=q()*H, sp=6+q()*10, col=cols[i%cols.length];
      const y = RM ? sy : (sy + t*sp) % H, x = sx + sway(Math.sin(t*2+i)*2);
      if (y < 92) R(x,y, i%2?1:2, i%2?2:1, col);
    }
  }
}

const ROOMS = {arch:sceneArch, living:sceneLiving, bath:sceneBath, veranda:sceneVeranda};
return {
  room(id, t, sky, st){
    const f = i => st?.fx[i]?.wob || 0; SKY = SKIES[sky]; world.lampOn = st ? st.on : true;
    world.mirror = id==='bath' ? f(0)*2 : 0; world.hug = id==='bath' ? f(1) : 0; world.mobA = id==='veranda' ? f(1) : 0; world.mobB = id==='veranda' ? f(2) : 0;
    ROOMS[id](t);
  },
  door(t, st, sky, behind){ SKY = SKIES[sky]; sceneDoor(t, st, behind); },
  outside(t, sky, lit, party){ SKY = SKIES[sky]; world.houseLight = lit; mode = party ? 'tour' : ''; sceneEnd(t); }
};
};

const at = id => ({ type:'home', id });
export const GYUL = {
  name:'귤 하우스', sub:'동글동글 알록달록한 첫 집', home:'gyul', guide:{ kind:'gyul', name:'귤', color:'#F98A1C' },
  door:{ scene:at('door'), leaf:[45,15,71,85], hinge:'left', color:'#8E4B30' },
  ending:'동글동글 알록달록한 첫 집, 어땠어? 이제 네 집도 보여 줘!',
  rooms:[
    { id:'g1', name:'부엌', where:'부엌', stand:22, tags:['수제 도자기 조명','아치문'], alt:'부엌 타일 벽 옆으로 둥근 아치문 너머 거실 창이 보이고, 물결 모양 도자기 조명이 켜져 있다', scene:at('arch'),
      line:'직접 빚은 도자기 조명이 있는 부엌이야. 아치문을 지나면 거실이 나와.', hint:'부엌이야. 조명을 눌러서 켜고 끌 수 있어.',
      spots:[{name:'조명',r:[128,0,24,34],fx:'light',say:'물결 갓 사이로 빛이 번지는 조명이야.'},{name:'아치문',r:[48,16,76,104],fx:'look',say:'부엌과 거실을 이어 주는 아치문이야.'},{name:'타일',r:[0,0,40,78],fx:'look',say:'부엌 벽은 하얀 네모 타일이야.'}] },
    { id:'g2', name:'거실', where:'거실', stand:138, floor:68, min:100, tags:['연한 강마루','패브릭 소품'], alt:'연한 강마루 위 깅엄 천, 딸기 접시, 클로버 모양 찻잔, 패치워크 방석', scene:at('living'),
      line:'패브릭 소품이 가득한 거실이야. 딸기 먹고 갈래?', hint:'거실이야. 딸기도 먹고, 차도 마시고, 방석에서 쉬어 가.',
      spots:[{name:'딸기',r:[34,28,62,44],fx:'eat',say:'딸기 냠. 하나 더 먹어도 돼.'},{name:'찻잔',r:[22,70,28,24],fx:'steam',say:'클로버 찻잔으로 차 한 모금. 후.'},{name:'방석',r:[94,76,66,44],fx:'rest',say:'폭신한 패치워크 방석에 앉았어.'}] },
    { id:'g3', name:'화장실', where:'화장실', stand:136, min:40, tags:['연노랑 모자이크 타일','망고 모양 거울'], alt:'연노랑 모자이크 타일 벽에 스테인리스 판과 망고 모양 거울', scene:at('bath'),
      line:'연노랑 타일과 망고 모양 거울이 있는 화장실이야. 문을 닫으면 아늑하게 안아 주는 것 같아.', hint:'화장실이야. 거울을 들여다봐.',
      spots:[{name:'거울',r:[62,14,46,64],fx:'look',say:'망고 모양 거울에 내가 비쳤어.'},{name:'문',r:[0,0,30,120],fx:'look',say:'문을 닫으면 포근해.'},{name:'칫솔',r:[90,78,20,18],fx:'look',say:'칫솔들이 나란히 서 있어.'}] },
    { id:'g4', name:'베란다', where:'베란다', stand:114, tags:['행잉 식물','곶감 모빌','눈송이 도자기 모빌'], alt:'창가에 늘어진 행잉 식물과 흔들리는 곶감 모빌, 하얀 눈송이 도자기 모빌', scene:at('veranda'),
      line:'베란다에는 식물과 직접 만든 모빌들이 있어.', hint:'베란다야. 모빌을 건드리면 딸랑 소리가 나. 창가에서 쉬어도 돼.',
      spots:[{name:'식물',r:[12,30,38,90],fx:'water',say:'늘어진 식물에 물을 줬어.'},{name:'곶감 모빌',r:[52,10,12,104],fx:'chime',say:'직접 만든 곶감 모빌이야. 흔들흔들.'},{name:'눈송이 모빌',r:[66,24,12,90],fx:'chime',say:'눈송이 도자기 모빌이 딸랑딸랑.'},{name:'창가',r:[94,0,66,120],fx:'rest',say:'창가에 앉았어. 모빌이 살랑살랑해.'}] }
  ]
};
