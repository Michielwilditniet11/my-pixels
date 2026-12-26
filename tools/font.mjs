// Draws the app's own 5x7 pixel font and writes it as a TrueType file. No dependencies.
import { writeFileSync } from 'node:fs';

const G = {
A:'..#.. ..#.. .#.#. .#.#. .###. #...# #...#',
B:'####. #...# #...# ####. #...# #...# ####.',
C:'.###. #...# #.... #.... #.... #...# .###.',
D:'####. #...# #...# #...# #...# #...# ####.',
E:'##### #.... #.... ####. #.... #.... #####',
F:'##### #.... #.... ####. #.... #.... #....',
G:'.###. #...# #.... #.### #...# #...# .###.',
H:'#...# #...# #...# ##### #...# #...# #...#',
I:'.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.',
J:'...## ....# ....# ....# #...# #...# .###.',
K:'#...# #..#. #.#.. ##... #.#.. #..#. #...#',
L:'#.... #.... #.... #.... #.... #.... #####',
M:'#...# ##.## ##.## #.#.# #.#.# #...# #...#',
N:'#...# ##..# ##..# #.#.# #..## #..## #...#',
O:'.###. #...# #...# #...# #...# #...# .###.',
P:'####. #...# #...# ####. #.... #.... #....',
Q:'.###. #...# #...# #...# #.#.# #..#. .##.#',
R:'####. #...# #...# ####. #.#.. #..#. #...#',
S:'.###. #...# #.... .###. ....# #...# .###.',
T:'##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
U:'#...# #...# #...# #...# #...# #...# .###.',
V:'#...# #...# #...# .#.#. .#.#. ..#.. ..#..',
W:'#...# #...# #...# #.#.# #.#.# .#.#. .#.#.',
X:'#...# #...# .#.#. ..#.. .#.#. #...# #...#',
Y:'#...# #...# .#.#. .#.#. ..#.. ..#.. ..#..',
Z:'##### ....# ...#. ..#.. .#... #.... #####',
0:'.###. #...# #..## #.#.# ##..# #...# .###.',
1:'..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
2:'.###. #...# ....# ..##. .#... #.... #####',
3:'.###. #...# ....# ..##. ....# #...# .###.',
4:'...#. ..##. .#.#. #..#. ##### ...#. ...#.',
5:'##### #.... ####. ....# ....# #...# .###.',
6:'.###. #.... #.... ####. #...# #...# .###.',
7:'##### ....# ...#. ...#. ..#.. ..#.. ..#..',
8:'.###. #...# #...# .###. #...# #...# .###.',
9:'.###. #...# #...# .#### ....# ....# .###.',
'.':'..... ..... ..... ..... ..... ..... ..#..',
',':'..... ..... ..... ..... ..... ..#.. ..#.. .#...',
':':'..... ..... ..#.. ..... ..... ..#.. .....',
';':'..... ..... ..#.. ..... ..... ..#.. ..#.. .#...',
'!':'..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..',
'?':'.###. #...# ....# ...#. ..#.. ..... ..#..',
"'":'..#.. ..#.. ..... ..... ..... ..... .....',
'"':'.#.#. .#.#. ..... ..... ..... ..... .....',
'-':'..... ..... ..... .###. ..... ..... .....',
'\u2013':'..... ..... ..... ##### ..... ..... .....',
'_':'..... ..... ..... ..... ..... ..... #####',
'/':'....# ....# ...#. ..#.. .#... #.... #....',
'\\':'#.... #.... .#... ..#.. ...#. ....# ....#',
'(':'...#. ..#.. .#... .#... .#... ..#.. ...#.',
')':'.#... ..#.. ...#. ...#. ...#. ..#.. .#...',
'[':'.###. .#... .#... .#... .#... .#... .###.',
']':'.###. ...#. ...#. ...#. ...#. ...#. .###.',
'{':'..##. ..#.. ..#.. .#... ..#.. ..#.. ..##.',
'}':'.##.. ..#.. ..#.. ...#. ..#.. ..#.. .##..',
'<':'...#. ..#.. .#... #.... .#... ..#.. ...#.',
'>':'.#... ..#.. ...#. ....# ...#. ..#.. .#...',
'+':'..... ..#.. ..#.. ##### ..#.. ..#.. .....',
'=':'..... ..... ##### ..... ##### ..... .....',
'*':'..... #.#.# .###. ##### .###. #.#.# .....',
'&':'.##.. #..#. #.#.. .#... #.#.# #..#. .##.#',
'%':'##..# ##..# ...#. ..#.. .#... #..## #..##',
'#':'.#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.',
'@':'.###. #...# #.### #.#.# #.##. #.... .###.',
'^':'..#.. .#.#. #...# ..... ..... ..... .....',
'~':'..... ..... .#... #.#.# ...#. ..... .....',
'`':'.#... ..#.. ..... ..... ..... ..... .....',
'|':'..#.. ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
'$':'..#.. .#### #.#.. .###. ..#.# ####. ..#..',
'\u20ac':'..##. .#..# ####. .#... ####. .#..# ..##.',
'\u00a3':'..##. .#..# .#... ####. .#... .#... #####',
'\u00b7':'..... ..... ..... ..#.. ..... ..... .....',
'\u2022':'..... ..... .###. .###. .###. ..... .....',
'\u2026':'..... ..... ..... ..... ..... ..... #.#.#',
'\u00d7':'..... #...# .#.#. ..#.. .#.#. #...# .....',
'\u00b0':'.###. .#.#. .###. ..... ..... ..... .....',
'\u2192':'..... ..#.. ...#. ##### ...#. ..#.. .....',
'\u2190':'..... ..#.. .#... ##### .#... ..#.. .....',
'\u2191':'..#.. .###. #.#.# ..#.. ..#.. ..#.. ..#..',
'\u2193':'..#.. ..#.. ..#.. ..#.. #.#.# .###. ..#..',
'\u2713':'..... ....# ....# ...#. #..#. .##.. ..#..',
'\u00c6':'.#### #.#.. #.#.. ##### #.#.. #.#.. #.###',
'\u00d8':'.###. #..## #.#.# #.#.# #.#.# ##..# .###.',
'\u00df':'.##.. #..#. #..#. #.##. #...# #...# #.##.',
'\u00bf':'..#.. ..... ..#.. .#... #.... #...# .###.',
'\u00a1':'..#.. ..... ..#.. ..#.. ..#.. ..#.. ..#..',
};
const NOTDEF = '##### #...# #...# #...# #...# #...# #####';
const alias = { '\u2014':'\u2013','\u2018':"'",'\u2019':"'",'\u201c':'"','\u201d':'"','\u2212':'-','\u00e6':'\u00c6','\u00f8':'\u00d8','\u00a0':' ' };
// accents sit above the cap line (rows count upwards from y=8)
const MARKS = { '\u0300':[[1,9],[2,8]], '\u0301':[[3,9],[2,8]], '\u0302':[[2,9],[1,8],[3,8]], '\u0303':[[1,8],[2,9],[3,8],[4,9]],
  '\u0308':[[1,8],[3,8]], '\u030a':[[2,9],[1,8],[3,8],[2,7]], '\u030c':[[1,9],[3,9],[2,8]], '\u0304':[[1,8],[2,8],[3,8]], '\u0306':[[1,9],[3,9],[2,8]],
  '\u0307':[[2,8]], '\u030b':[[2,8],[3,9],[4,8]], '\u0327':[[2,-1],[1,-2]], '\u0328':[[3,-1],[4,-2]] };

const cells = s => { const o = new Set(); s.split(' ').forEach((r,i)=>[...r].forEach((c,x)=>{ if(c==='#') o.add(x+','+(6-i)); })); return o; };
const chars = new Map([[' ', new Set()]]);
for (const [k,v] of Object.entries(G)) { chars.set(k, cells(v)); if (/[A-Z]/.test(k)) chars.set(k.toLowerCase(), cells(v)); }
for (const [k,v] of Object.entries(alias)) chars.set(k, chars.get(v));
for (let cp=0xc0; cp<0x250; cp++) {
  const ch = String.fromCharCode(cp); if (chars.has(ch)) continue;
  const d = ch.normalize('NFD'); if (d.length!==2 || !MARKS[d[1]] || !chars.has(d[0])) continue;
  const s = new Set(chars.get(d[0])); MARKS[d[1]].forEach(p=>s.add(p.join(','))); chars.set(ch, s);
}

const U = 100, ADV = 600, EM = 1000;
// Walk pixel edges into closed outlines, so neighbouring pixels never show a seam.
function outline(set) {
  const has=(x,y)=>set.has(x+','+y), out=new Map(), add=(a,b)=>{const k=a.join();(out.get(k)||out.set(k,[]).get(k)).push(b);};
  for (const p of set) { const [x,y]=p.split(',').map(Number);
    if(!has(x-1,y)) add([x,y],[x,y+1]); if(!has(x,y+1)) add([x,y+1],[x+1,y+1]);
    if(!has(x+1,y)) add([x+1,y+1],[x+1,y]); if(!has(x,y-1)) add([x+1,y],[x,y]); }
  const loops=[];
  for (;;) { const s=[...out.keys()].find(k=>out.get(k).length); if(!s) break;
    let cur=s.split(',').map(Number), dir=null; const pts=[];
    do { const opts=out.get(cur.join()); let i=0;
      if(dir&&opts.length>1) i=Math.max(0,opts.findIndex(n=>dir[0]*(n[1]-cur[1])-dir[1]*(n[0]-cur[0])<0)); // right turn keeps corners apart
      const n=opts.splice(i,1)[0], nd=[n[0]-cur[0],n[1]-cur[1]];
      if(!dir||nd[0]!==dir[0]||nd[1]!==dir[1]) pts.push(cur);
      dir=nd; cur=n; } while(cur.join()!==s);
    loops.push(pts); }
  return loops;
}
const i16=n=>{const b=Buffer.alloc(2);b.writeInt16BE(n);return b;}, u16=n=>{const b=Buffer.alloc(2);b.writeUInt16BE(n&0xffff);return b;}, u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b;};
let maxPts=0,maxCon=0;
function glyf(set) {
  if(!set.size) return Buffer.alloc(0);
  const L=outline(set).map(l=>l.map(([x,y])=>[x*U+50,y*U])), all=L.flat(), xs=all.map(p=>p[0]), ys=all.map(p=>p[1]);
  maxPts=Math.max(maxPts,all.length); maxCon=Math.max(maxCon,L.length);
  let e=-1; const ends=L.map(l=>u16(e+=l.length)); let px=0,py=0; const dx=[],dy=[];
  for(const [x,y] of all){dx.push(i16(x-px));dy.push(i16(y-py));px=x;py=y;}
  const b=Buffer.concat([i16(L.length),i16(Math.min(...xs)),i16(Math.min(...ys)),i16(Math.max(...xs)),i16(Math.max(...ys)),...ends,u16(0),Buffer.alloc(all.length,1),...dx,...dy]);
  return Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]);
}
const list=[...chars.entries()].sort((a,b)=>a[0].codePointAt(0)-b[0].codePointAt(0));
const glyphs=[glyf(cells(NOTDEF)),...list.map(e=>glyf(e[1]))], n=glyphs.length;
const loca=[u32(0)]; let off=0; for(const g of glyphs) loca.push(u32(off+=g.length));
const segs=[]; list.forEach(([c],i)=>{const cp=c.codePointAt(0),l=segs.at(-1); if(l&&l.end===cp-1) l.end=cp; else segs.push({start:cp,end:cp,d:i+1-cp});}); segs.push({start:0xffff,end:0xffff,d:1});
const sc=segs.length, es=Math.floor(Math.log2(sc)), sr=2*2**es;
const c4=Buffer.concat([u16(4),u16(16+8*sc),u16(0),u16(sc*2),u16(sr),u16(es),u16(sc*2-sr),...segs.map(s=>u16(s.end)),u16(0),...segs.map(s=>u16(s.start)),...segs.map(s=>u16(s.d)),...segs.map(()=>u16(0))]);
const cmap=Buffer.concat([u16(0),u16(1),u16(3),u16(1),u32(12),c4]);
const ASC=1000,DESC=-250;
const NAME='My Pixel Mono', names=[[1,NAME],[2,'Regular'],[3,NAME+' 1.0'],[4,NAME],[5,'Version 1.0'],[6,NAME.replace(/ /g,'')]].map(([id,s])=>[id,Buffer.from(s,'utf16le').swap16()]);
let no=0; const name=Buffer.concat([u16(0),u16(names.length),u16(6+12*names.length),...names.map(([id,s])=>{const r=Buffer.concat([u16(3),u16(1),u16(0x409),u16(id),u16(s.length),u16(no)]);no+=s.length;return r;}),...names.map(x=>x[1])]);
const head=Buffer.concat([u32(0x10000),u32(0x10000),u32(0),u32(0x5f0f3cf5),u16(3),u16(EM),Buffer.alloc(16),i16(0),i16(-200),i16(650),i16(1000),u16(0),u16(8),i16(2),i16(1),i16(0)]);
const hhea=Buffer.concat([u32(0x10000),i16(ASC),i16(DESC),i16(0),u16(ADV),i16(0),i16(0),i16(650),i16(1),i16(0),i16(0),Buffer.alloc(8),i16(0),u16(n)]);
const lsb=[NOTDEF&&cells(NOTDEF),...list.map(e=>e[1])].map(s=>s.size?Math.min(...[...s].map(p=>+p.split(',')[0]))*U+50:0);
const hmtx=Buffer.concat(lsb.flatMap(l=>[u16(ADV),i16(l)]));
const maxp=Buffer.concat([u32(0x10000),u16(n),u16(maxPts),u16(maxCon),u16(0),u16(0),u16(2),...Array(8).fill(u16(0))]);
const os2=Buffer.concat([u16(4),i16(ADV),u16(400),u16(5),u16(0),...[650,600,0,75,650,600,0,350,50,300].map(i16),i16(0),Buffer.from([2,0,5,9,0,0,0,0,0,0]),u32(1),u32(0),u32(0),u32(0),Buffer.from('SELF'),u16(0x40),u16(32),u16(0x2713),i16(ASC),i16(DESC),i16(0),u16(ASC),u16(-DESC),u32(1),u32(0),i16(700),i16(700),u16(0),u16(32),u16(1)]);
const post=Buffer.concat([u32(0x30000),u32(0),i16(-100),i16(50),u32(1),Buffer.alloc(16)]);
const T={'OS/2':os2,cmap,glyf:Buffer.concat(glyphs),head,hhea,hmtx,loca:Buffer.concat(loca),maxp,name,post};
const sum=b=>{let s=0;const p=Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]);for(let i=0;i<p.length;i+=4)s=(s+p.readUInt32BE(i))>>>0;return s;};
const tags=Object.keys(T).sort(), nt=tags.length, e2=Math.floor(Math.log2(nt));
let o=12+16*nt; const dir=[],body=[]; let headAt=0;
for(const t of tags){const b=T[t]; if(t==='head')headAt=o; dir.push(Buffer.from(t.padEnd(4)),u32(sum(b)),u32(o),u32(b.length)); const p=Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]); body.push(p); o+=p.length;}
const font=Buffer.concat([u32(0x10000),u16(nt),u16(16*2**e2),u16(e2),u16(16*nt-16*2**e2),...dir,...body]);
font.writeUInt32BE((0xb1b0afba-sum(font))>>>0,headAt+8);
writeFileSync(new URL('../fonts/pixel.ttf',import.meta.url),font);
console.log('font:',n,'glyphs,',font.length,'bytes');
