// Draws the app icon and writes the PNG sizes phones ask for. No dependencies.
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
const C={'.':null,K:'#141414',o:'#f4953b',r:'#d34e4f',g:'#75c25a',b:'#4fafe2',p:'#9a59b5',y:'#f7c531',t:'#17a086',d:'#3a3a3a'};
// a rising staircase of pixels, i.e. a habit filling up
const ART=['ddddy','dddgo','ddtgo','dbtgr','pbtgr'];
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function png(size,{full}){
  const px=Buffer.alloc(size*size*4), R=full?0:size*.22, bg=hex(C.K);
  const pad=size*(full?.24:.17), cell=(size-2*pad)/5, gap=cell*.14, r=cell*.2;
  const inR=(x,y,x0,y0,w,h,r)=>{ if(x<x0||y<y0||x>=x0+w||y>=y0+h) return false; const cx=Math.max(x0+r,Math.min(x,x0+w-r)),cy=Math.max(y0+r,Math.min(y,y0+h-r)); return (x-cx)**2+(y-cy)**2<=r*r+.01; };
  const S=3;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){ let a=0,c=[0,0,0];
    for(let i=0;i<S;i++)for(let j=0;j<S;j++){ const X=x+(i+.5)/S,Y=y+(j+.5)/S; if(!inR(X,Y,0,0,size,size,R)) continue; a++; let col=bg;
      const gx=Math.floor((X-pad)/cell),gy=Math.floor((Y-pad)/cell);
      if(gx>=0&&gy>=0&&gx<5&&gy<5&&inR(X,Y,pad+gx*cell+gap/2,pad+gy*cell+gap/2,cell-gap,cell-gap,r)) col=hex(C[ART[gy][gx]]);
      c=c.map((v,k)=>v+col[k]); }
    const o=(y*size+x)*4; if(a){px[o]=c[0]/a;px[o+1]=c[1]/a;px[o+2]=c[2]/a;px[o+3]=255*a/(S*S);} }
  const raw=Buffer.alloc((size*4+1)*size); for(let y=0;y<size;y++) px.copy(raw,y*(size*4+1)+1,y*size*4,(y+1)*size*4);
  const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),k=Buffer.alloc(4);l.writeUInt32BE(d.length);k.writeUInt32BE(crc32(b)>>>0);return Buffer.concat([l,b,k]);};
  const ih=Buffer.alloc(13);ih.writeUInt32BE(size,0);ih.writeUInt32BE(size,4);ih[8]=8;ih[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',deflateSync(raw,{level:9})),ch('IEND',Buffer.alloc(0))]);
}
const out=(n,s,o={})=>writeFileSync(new URL('../icons/'+n,import.meta.url),png(s,o));
out('icon-192.png',192);out('icon-512.png',512);out('maskable-512.png',512,{full:true});out('apple-touch-icon.png',180,{full:true});out('favicon.png',48);
console.log('icons written');
