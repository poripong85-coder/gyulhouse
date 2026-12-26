/* 꾸미기 상점의 물건. 문에 다는 것(wreath, top, side)과 안내 친구가 입는 것(hat, neck)이 있어요.
   months는 파는 달이에요. 비어 있으면 언제나 팔고, 산 물건은 철이 지나도 계속 쓸 수 있어요. */
const K = '#3B2416';
export const SLOTS = { wreath:'문 장식', top:'문틀 장식', side:'문 옆 장식', hat:'모자', neck:'목 장식' };

const TAU = Math.PI*2;
const ring = (p, cx, cy, dark, mid) => { p.ell(cx,cy,12,12,K); p.ell(cx,cy,11,11,mid); p.ell(cx,cy,6,6,K); for (let i=0;i<14;i++){ const a = i/14*TAU; p.ell(cx+Math.cos(a)*9, cy+Math.sin(a)*9, 1, 1, dark); } };
const bow = (p, cx, cy, c, d) => { for (let i=0;i<6;i++){ p.R(cx-1-i,cy-(i>>1)-1,1,(i>>1)*2+3,c); p.R(cx+1+i,cy-(i>>1)-1,1,(i>>1)*2+3,c); } p.R(cx-3,cy+2,2,5,c); p.R(cx+2,cy+2,2,5,c); p.R(cx-1,cy-1,3,3,d); };
const pot = (p, x, y, c) => { p.R(x-7,y-10,15,11,K); p.R(x-6,y-9,13,9,c); p.R(x-6,y-9,13,2,'#F2D3B0'); };

/* 문: (p, x, y, t) wreath는 문짝 가운데 위, side는 바닥에 닿는 점, top은 문짝 네모 */
const DOOR = {
  xmasWreath(p,x,y){ ring(p,x,y,'#2F6E37','#4E9A56'); for (const [a,c] of [[.4,'#E5533D'],[1.7,'#E5533D'],[2.9,'#FFD23F'],[4,'#E5533D'],[5.3,'#FFD23F']]) p.ell(x+Math.cos(a)*9,y+Math.sin(a)*9,1,1,c); bow(p,x,y+11,'#E5533D','#A33A22'); },
  springWreath(p,x,y){ ring(p,x,y,'#4E9A56','#88C463'); const c=['#FF9FB0','#FFFFFF','#FFD23F','#F7C6D0']; for (let i=0;i<9;i++){ const a=i/9*TAU, u=x+Math.cos(a)*9, v=y+Math.sin(a)*9; p.ell(u,v,2,2,c[i%4]); p.P(u,v,'#F98A1C'); } },
  luckyBag(p,x,y){ p.R(x,y-14,1,8,'#A33A22'); p.ell(x,y+2,10,9,K); p.ell(x,y+2,9,8,'#D9372C'); p.R(x-6,y-9,13,5,K); p.R(x-5,y-8,11,3,'#E5533D'); p.R(x-6,y-5,13,2,'#FFD23F'); p.ell(x,y+3,4,4,'#FFD23F'); p.ell(x,y+3,2,2,'#D9372C'); for (const [d,c] of [[-3,'#4E9A56'],[0,'#FFD23F'],[3,'#5B8FD0']]) p.R(x+d-1,y+12,2,7,c); },
  lights(p,r,t,still){ const [x,y,w,h]=r, c=['#FFD23F','#E5533D','#6FD0E8','#88C463','#FF9FB0'], put=(u,v,i)=>{ const on=still||Math.floor(t*2+i)%3; if (on) p.alpha(.3,()=>p.ell(u,v+1,3,3,c[i%5])); p.R(u-1,v-1,2,1,K); p.R(u-1,v,2,3,on?c[i%5]:'#C9BFAE'); }; let i=0;
    for (let u=x-4;u<=x+w+3;u++) p.P(u,y-6+Math.round(Math.abs(Math.sin((u-x)/w*Math.PI*4))*3),'#2F6E37'); for (const u of [x-4,x+w+3]) p.R(u,y-6,1,h*.7,'#2F6E37');
    for (let u=0;u<=8;u++) put(x-3+u*(w+6)/8, y-4+(u%2?1:-1), i++); for (let v=10;v<h*.7;v+=11){ put(x-4,y+v,i++); put(x+w+4,y+v,i++); } },
  flags(p,r){ const [x,y,w]=r, c=['#F98A1C','#FFD23F','#88C463','#FF9FB0','#6FB6D9']; const n=8,d=(w+16)/n; for (let u=0;u<=w+16;u++) p.P(x-8+u,y-7+Math.round(Math.sin(u/(w+16)*Math.PI)*4),K); for (let i=0;i<n;i++){ const u=x-8+d*(i+.5), v=y-6+Math.round(Math.sin((i+.5)/n*Math.PI)*4); for (let k=0;k<6;k++) p.R(u-3+k/2,v+k,Math.max(1,6-k),1,c[i%5]); } },
  xmasTree(p,x,y,t,still){ p.R(x-2,y-6,5,6,'#7A4B25'); p.R(x-6,y-3,13,4,K); p.R(x-5,y-2,11,2,'#E5533D'); for (let k=0;k<3;k++){ const b=y-6-k*11, w=13-k*3; for (let i=0;i<14;i++){ const q=Math.round(w*(1-i/14)); p.R(x-q-1,b-i,q*2+3,1,K); p.R(x-q,b-i,q*2+1,1,i<3?'#3C7F45':'#4E9A56'); } }
    const c=['#FFD23F','#E5533D','#6FD0E8','#FFFFFF']; [[-7,-9],[1,-11],[7,-8],[-4,-19],[5,-21],[0,-29],[-2,-14]].forEach(([u,v],i)=>{ p.R(x+u,y+v,2,2,still||Math.floor(t*2+i)%3?c[i%4]:'#C9BFAE'); }); p.R(x-1,y-46,3,5,'#FFD23F'); p.R(x-3,y-44,7,2,'#FFD23F'); },
  snowman(p,x,y){ p.ell(x,y-8,10,9,K); p.ell(x,y-8,9,8,'#FFFFFF'); p.ell(x,y-22,8,7,K); p.ell(x,y-22,7,6,'#FFFFFF'); p.R(x-6,y-16,13,3,'#D9372C'); p.R(x+3,y-14,3,6,'#D9372C'); p.R(x-3,y-24,2,2,K); p.R(x+2,y-24,2,2,K); p.R(x,y-22,5,2,'#F98A1C'); p.R(x-6,y-30,13,2,K); p.R(x-4,y-36,9,6,K); p.R(x-4,y-32,9,1,'#D9372C'); p.R(x,y-10,1,1,K); p.R(x,y-6,1,1,K); p.R(x-15,y-13,6,1,'#7A4B25'); p.R(x+10,y-13,5,1,'#7A4B25'); },
  tulips(p,x,y){ const c=['#E5533D','#FFD23F','#FF9FB0']; for (let i=0;i<5;i++){ const u=x-6+i*3, v=y-24+(i%2)*4; p.R(u,v+4,1,12-(i%2)*2,'#4E9A56'); p.R(u-1,v+9,1,4,'#6DB466'); p.R(u-1,v,3,4,c[i%3]); p.R(u-2,v+1,5,3,c[i%3]); p.P(u,v+2,'#FFFFFF'); } pot(p,x,y,'#7FA7B8'); },
  pumpkin(p,x,y,t,still){ const f=still||Math.sin(t*5)>-.6?'#FFE08A':'#FFC94A'; p.ell(x,y-9,12,9,K); p.ell(x,y-9,11,8,'#E8791C'); p.ell(x,y-9,5,8,'#F98A1C'); p.R(x-1,y-21,3,5,'#4E7A3F'); p.R(x-6,y-13,4,3,f); p.R(x+3,y-13,4,3,f); p.R(x-6,y-7,13,2,f); p.R(x-4,y-5,9,1,f); }
};

/* 친구가 입는 것: 13칸 너비 글자 그림. 모자는 마지막 줄이 머리 꼭대기에 닿아요. */
const WEAR = {
  santa:  { c:{k:K,r:'#D9372C',R:'#F06A55',w:'#FFFFFF'}, m:["........kkk..","....kkkkkwk..","...kRrrrrkk..","..kRrrrrrrk..",".kwwwwwwwwwk.",".kkkkkkkkkkk."] },
  beanie: { c:{k:K,b:'#5B8FD0',B:'#8DB4E6',w:'#FFFFFF'}, m:["......w......",".....www.....","....kkkkk....","..kkBwbwbkk..","..kBbwbwbbk..","..kwwwwwwwk.."] },
  straw:  { c:{k:K,s:'#F0D08A',S:'#FFE9B0',o:'#E5533D'}, m:["....kkkkk....","...kSssssk...","...koooook...","kkkkssssskkkk","kSsssssssssSk"] },
  flowers:{ c:{g:'#4E9A56',p:'#FF9FB0',y:'#FFD23F',w:'#FFFFFF'}, m:["...p...w...p.","..pyp.wyw.pyp","..gpggpwggpg."] },
  cone:   { c:{k:K,p:'#FF9FB0',y:'#FFD23F',b:'#6FB6D9'}, m:["......y......",".....kyk.....",".....kpk.....","....kpppk....","....kbbbk....","...kpppppk...","...kyyyyyk..."] },
  crown:  { c:{k:K,y:'#FFD23F',Y:'#FFE99A',r:'#E5533D',b:'#5B8FD0'}, m:["..k...k...k..","..yk.kyk.ky..","..yyyyyyyyy..","..YybyrybyY..","..kkkkkkkkk.."] }
};
const TOP = { corn:3, sweetpotato:4, chestnut:8, bunny:9, tomato:9, cat:8, dog:8, apple:9 }, NECK = { corn:11, sweetpotato:11, chestnut:13 };
/* S(col,row,색)은 guide가 넘겨주는 한 칸 찍기 */
export function dress(S, kind, wear){
  const neck = NECK[kind] ?? 14, wide = kind==='sweetpotato' || kind==='tomato';
  if (wear?.neck === 'scarf'){ const a = wide ? 1 : 2, b = 12-a; for (let c=a;c<=b;c++) S(c,neck,c%3===2?'#F06A55':'#D9372C'); S(8,neck+1,'#D9372C'); S(9,neck+1,'#F06A55'); S(8,neck+2,'#D9372C'); S(9,neck+2,'#D9372C'); }
  if (wear?.neck === 'bowtie'){ for (const c of [3,4,8,9]) S(c,neck,'#5B8FD0'); for (const c of [3,9]) S(c,neck+1,'#5B8FD0'); for (const c of [5,7]) S(c,neck,'#3F6FAF'); S(6,neck,'#FFD23F'); }
  const h = WEAR[wear?.hat]; if (!h) return;
  const y0 = (TOP[kind] ?? 8) - h.m.length + 1; h.m.forEach((row,r) => [...row].forEach((ch,c) => { if (h.c[ch]) S(c,y0+r,h.c[ch]); }));
}
/* 문 그림 위에 장식을 얹어요. leaf는 문짝 네모 */
export function decorate(p, leaf, wear, t, still){
  const [x,y,w,h] = leaf;
  if (DOOR[wear?.top]) DOOR[wear.top](p,leaf,t,still);
  if (DOOR[wear?.side]){ const right = 160-x-w, u = right >= x ? x+w+right*.45 : x*.55; DOOR[wear.side](p,Math.round(Math.max(16,Math.min(144,u))),Math.min(118,y+h+12),t,still); }
  if (DOOR[wear?.wreath]) DOOR[wear.wreath](p,Math.round(x+w/2),Math.round(y+h*.36),t,still);
}

const it = (name, slot, price, season, months = []) => ({ name, slot, price, season, months });
export const ITEMS = {
  xmasWreath: it('크리스마스 리스','wreath',500,'크리스마스',[11,12]), lights: it('꼬마전구','top',500,'크리스마스',[11,12]), xmasTree: it('크리스마스트리','side',700,'크리스마스',[11,12]), santa: it('산타 모자','hat',300,'크리스마스',[11,12]),
  snowman: it('눈사람','side',500,'겨울',[12,1,2]), beanie: it('털모자','hat',200,'겨울',[11,12,1,2]), scarf: it('빨간 목도리','neck',200,'겨울',[11,12,1,2]), luckyBag: it('복주머니','wreath',500,'설날',[1,2]),
  springWreath: it('봄꽃 리스','wreath',500,'봄',[3,4,5]), tulips: it('튤립 화분','side',300,'봄',[3,4,5]), flowers: it('꽃 머리띠','hat',200,'봄',[3,4,5]),
  straw: it('밀짚모자','hat',200,'여름',[6,7,8]), pumpkin: it('호박 등','side',500,'가을',[9,10,11]),
  flags: it('축하 깃발','top',300,'언제나'), cone: it('생일 고깔','hat',100,'언제나'), crown: it('왕관','hat',300,'언제나'), bowtie: it('나비넥타이','neck',100,'언제나')
};
export const inSeason = (item, month) => !item.months.length || item.months.includes(month);
/* 한국 시각으로 지금 몇 월인지 */
export const monthNow = (now = Date.now()) => new Date(now + 9*36e5).getUTCMonth() + 1;
