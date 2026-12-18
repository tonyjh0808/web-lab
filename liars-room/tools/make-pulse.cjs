// One second per cycle, opaque black backing for screen blend.
const fs = require('node:fs');
const path = require('node:path');
const width = 312, height = 96, frames = 25;
const bytes = [];
const word = n => bytes.push(n & 255, n >> 8);
const ascii = s => bytes.push(...Buffer.from(s, 'ascii'));
const colors = [
  [0, 0, 0, 0], [9, 46, 1, 5], [18, 110, 8, 13], [36, 226, 35, 48],
  [45, 255, 67, 83], [51, 255, 105, 109], [60, 255, 199, 172], [63, 255, 234, 211]
];
ascii('GIF89a');word(width);word(height);bytes.push(0xf5,0,0);
for(let n=0; n<64; n++){
  const j=colors.findIndex((p,i)=>i>0 && p[0]>=n);
  const u=colors[j-1], v=colors[j];
  for(let k=1;k<=3;k++)bytes.push(Math.round(u[k]+(v[k]-u[k])*(n-u[0])/(v[0]-u[0])));
}
bytes.push(33,255,11);ascii('NETSCAPE2.0');bytes.push(3,1,0,0,0);
function encode(bitmap){
  const clear=64, end=65, compressed=[];
  let size=7, next=66, dict=new Map(), code=bitmap[0], bits=0, buf=0;
  const write=n=>{
    buf |= n<<bits;
    bits+=size;
    while(bits>=8){compressed.push(buf&255);bits-=8;buf>>>=8;}
    if(next===1<<size && size<12)size++;
  };
  write(clear);
  for(let i=1;i<bitmap.length;i++){
    const ch=bitmap[i], key=code*64+ch, longer=dict.get(key);
    if(longer!==undefined){code=longer;continue;}
    write(code);
    if(next<4096)dict.set(key,next++);
    else{write(clear);size=7;next=66;dict.clear();}
    code=ch;
  }
  write(code);write(end);
  if(bits)compressed.push(buf);
  bytes.push(6);
  for(let a=0;a<compressed.length;a+=255){
    const sub=compressed.slice(a,a+255);
    bytes.push(sub.length,...sub);
  }
  bytes.push(0);
}
const line=[[-156,54],[-114,54],[-102,53],[-89,44],[-84,44],[-71,56],[-62,54],[-35,54],[-30,51],[-21,56],[-14,67],[0,10],[13,85],[23,49],[29,54],[50,54],[59,51],[72,40],[78,38],[84,39],[102,53],[112,54],[156,54]];
function frame(n){
  const offset=width*(.5-n/frames);
  const field = new Float32Array(width*height);
  for(let j=1;j<line.length;j++){
    const [ax,ay]=line[j-1],[bx,by]=line[j];
    const dx=bx-ax,dy=by-ay;
    for(let X=Math.floor(ax+offset)-17;X<=bx+offset+17;X++){
      const x=X-offset;
      const gain=.81+.19*Math.exp(-Math.pow(x/67,2));
      const xpix=(X+width*2)%width;
      for(let y=Math.max(0,Math.min(ay,by)-17);y<=Math.min(height-1,Math.max(ay,by)+17);y++){
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
        const d2=(x-ax-t*dx)**2+(y-ay-t*dy)**2;
        const a=31*Math.min(1,Math.max(0,3.25-Math.sqrt(d2)))+13*Math.exp(-d2/31)+7*Math.exp(-d2/97);
        const dot=x*x+(y-10)**2;
        const color=Math.min(63,gain*a+17*Math.exp(-dot/88)+38*Math.exp(-dot/26));
        const at=xpix+y*width;
        field[at]=Math.max(field[at],color);
      }
    }
  }
  return Uint8Array.from(field,(value,i)=>{
    const x=i%width;
    return Math.round(value*Math.min(1,.18+Math.min(x,width-1-x)/20));
  });
}
for(let n=0;n<frames;n++){
  bytes.push(33,249,4,4,4,0,0,0,44);
  word(0);word(0);word(width);word(height);bytes.push(0);
  encode(frame(n));
}
bytes.push(59);
fs.writeFileSync(path.join(__dirname,'pulse.gif'),Buffer.from(bytes));
console.log(width,height,frames,bytes.length);
