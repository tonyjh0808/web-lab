"use strict";
function setCanvas(canvas,cap=2){
 const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,cap);
 canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));
 const c=canvas.getContext("2d");c.setTransform(d,0,0,d,0,0);
 return {c,w:r.width,h:r.height,d};
}
function asphalt(c,t){
 const path=t.path,n=path.length,w=t.width;
 const line=new Path2D();
 path.forEach(({x,y},i)=>i?line.lineTo(x,y):line.moveTo(x,y));line.closePath();
 function strip(color,width,dash=[],p=line){
  c.setLineDash(dash);c.lineWidth=width;c.strokeStyle=color;c.stroke(p);c.setLineDash([]);
 }
 let seed=234;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const tile=document.createElement("canvas");
 tile.width=tile.height=240;
 const tex=tile.getContext("2d"),pixels=tex.createImageData(240,240);
 for(let i=0;i<pixels.data.length;i+=4){
  const v=55+(rand()+rand()-1)*13;pixels.data.set([v,v+3,v+8,255],i)
 }
 tex.putImageData(pixels,0,0);
 const texture=c.createPattern(tile,"repeat");
 c.save();c.lineJoin="round";
 c.shadowColor="#000a";c.shadowBlur=12;
 strip("#070c10",w+24);c.shadowBlur=0;
 strip("#666e70",w+22);strip("#283235",w+19);
 strip("#929d9b",w+16,[1.7,12]);strip("#14191c",w+14);
 strip("#212a2c",w+11);strip("#c1c6c6",w+2.4);strip("#14171c",w);
 strip(texture,w-1.6);
 strip("#10141a33",w-3);strip(texture,w-10);
 strip("#10131d1c",w*.69);strip(texture,w*.39);
 strip("#13161c23",w*.34);strip(texture,w*.22);
 function edge(i,dist){
  const p=path[(i+n)%n];return [p.x-Math.sin(p.angle)*dist,p.y+Math.cos(p.angle)*dist];
 }
 // Striping lives on the apex of each corner, outside the collision line.
 let len=Math.round(9*n/t.length);
 for(let i=0;i<n;i+=len){
  const diff=Math.sin(path[(i+20)%n].angle-path[(i+n-20)%n].angle);
  if(Math.abs(diff)<.18)continue;
  const side=Math.sign(diff);
  c.beginPath();
  for(let k=0;k<=len;k++)c.lineTo(...edge(i+k,side*(w*.5-.6)));
  for(let k=len;k>=0;k--)c.lineTo(...edge(i+k,side*(w*.5+6.5)));
  c.closePath();
  c.fillStyle=(i/len)%2?"#e7e9e4":"#db4146";c.fill();
  c.strokeStyle="#15182165";c.lineWidth=.65;c.stroke();
 }
 for(let j=0;j<45;j++){
  const i=Math.floor(rand()*n),l=15+rand()*40;
  const shift=(rand()-.5)*w*.65;
  if(Math.abs(Math.sin(path[(i+25)%n].angle-path[i].angle))<.065)continue;
  for(const off of [0,7]){
   const p=new Path2D();for(let m=0;m<l;m+=2)p.lineTo(...edge(i+m,off+shift+Math.sin(m/l*3)*4));
   strip("#15171d3d",1+rand(),[],p);
  }
 }
 strip("#f8f9fc40",1.45,[12,15]);
 for(let i=80;i<n-30;i+=125){
  const a=path[i];c.save();c.translate(a.x,a.y);c.rotate(a.angle);
  for(let k=-1;k<=1;k+=2){
   c.beginPath();c.moveTo(k*4-4,-7);c.lineTo(k*4+1,0);c.lineTo(k*4-4,7);
   c.strokeStyle="#d6dce15e";c.lineWidth=3;c.stroke();
  }c.restore()
 }
 const first=path[0];
 c.save();c.translate(first.x,first.y);c.rotate(first.angle);
 const size=(w-2)/14;
 for(let i=0;i<14;i++)for(let j=0;j<3;j++){
  c.fillStyle=(i+j)%2?"#e7e9ea":"#11171d";c.fillRect((j-1.5)*size,(i-7)*size,size+.3,size+.3);
 }
 c.fillStyle="#edf1edb0";c.fillRect(-1.5*size-3,-w/2,1.5,w);
 c.font="800 9px Arial";c.textAlign="center";c.rotate(-Math.PI/2);c.fillText("S T A R T",0,-15);
 c.restore();
 for(let i=0;i<6;i++){
  const a=path[(n-17-i*9+n)%n];
  c.save();c.translate(a.x,a.y);c.rotate(a.angle);
  c.translate(0,i%2?18:-18);c.beginPath();c.moveTo(-9,-8);c.lineTo(9,-8);c.lineTo(9,8);c.lineTo(-9,8);
  c.lineWidth=1.15;c.strokeStyle="#d1d6dc6d";c.stroke();c.restore();
 }
 // Paint the infield only when the full logotype clears the road.
 let spot=null,best=-1;
 for(let y=245;y<465;y+=20)for(let x=350;x<=650;x+=25){
   const gap=Math.min(...path.filter((_,i)=>i%10===0).map(p=>Math.hypot(Math.max(0,Math.abs(x-p.x)-107),Math.max(0,Math.abs(y-p.y)-23))))-w/2;
   const score=gap-.28*Math.hypot(x-500,y-325);
   if(gap>29&&score>best){spot={x,y};best=score}
 }
 if(spot&&best>10){
  c.save();c.translate(spot.x,spot.y);c.rotate(-.10);
  c.transform(1,0,-.16,1,0,0);c.fillStyle="#ccd5cc3e";c.font="italic 900 32px Arial";c.textAlign="center";
  c.fillText("NeuroDrive",12,9);
  for(let j=0;j<3;j++){c.fillRect(-104+j*8,-13,5,22)}
  c.restore();
 }
 c.restore();
}
const View=(()=>{
 const base=document.getElementById("track"),dynamic=document.getElementById("cars");
 let c,scale,ox,oy,trail=[],lastGen=-1,lastTrack,smoke=new Map(),positions=new Map();
 function resize(track){
  lastTrack=track;
  const {c:b,w,h,d}=setCanvas(base);c=setCanvas(dynamic).c;
  const small=w<600,top=small?43:53,bottom=small?51:60;
  scale=Math.min((w-(small?0:12))/1000,(h-top-bottom)/636);
  scale=Math.max(.02,scale);ox=(w-1000*scale)/2;oy=top+(h-top-bottom-650*scale)/2;
  b.fillStyle="#111a1b";b.fillRect(0,0,w,h);
  b.translate(ox,oy);b.scale(scale,scale);c.translate(ox,oy);c.scale(scale,scale);
  drawLandscape(b,track);asphalt(b,track);
  const shade=b.createLinearGradient(-285,0,1285,0);
  shade.addColorStop(0,"#10181a");shade.addColorStop(.16,"#10181a00");shade.addColorStop(.84,"#10181a00");shade.addColorStop(1,"#10181a");
  b.fillStyle=shade;b.fillRect(-300,-250,1600,1150);
 }
 const makeSprite=(paint,hero=false)=>{
  const can=document.createElement("canvas");can.width=160;can.height=100;
  const x=can.getContext("2d");x.setTransform(4,0,0,4,80,50);
  function box(a,b,w,h,r,color){x.fillStyle=color;x.beginPath();x.roundRect(a,b,w,h,r);x.fill()}
  x.shadowColor="#000";x.shadowBlur=8;x.shadowOffsetY=5;
  box(-10,-5.2,20,10.4,3,"#080e13");x.shadowBlur=x.shadowOffsetY=0;
  for(let s of [1,-1]){
   x.save();x.scale(1,s);
   box(-8.5,4,5.3,2.1,.6,"#090d12");box(5,4,4,2.1,.6,"#090d12");
   x.restore()
  }
  box(-10.2,-5.4,20.8,10.8,2.8,paint);box(-10.6,-4,1.3,8,.3,"#090d11");
  box(-7.5,-4.5,13,9,2.2,"#0a1016");
  box(-3.9,-3.4,4.5,6.8,1,paint);box(1,-3.6,3.4,7.2,1,"#243746");
  box(-6.8,-3.4,2,6.8,.5,"#354355");box(-9.6,-5,1.5,10,.2,"#16191c");
  for(let s of [1,-1]){
    x.save();x.scale(1,s);
    box(-10,2.7,1.4,2.8,.4,"#ff4341");box(8.2,2.5,2.15,2,.4,"#fffdeb");
    box(-7,4.3,13,.46,.2,"#f5ffffaa");box(6,.65,4,.5,.1,hero?"#1c2b17":"#ffffff77");x.restore()
  }
  box(-11.1,-5.8,.9,11.6,.25,"#080a0f");return can;
 };
 const cars=["#d5e1f2","#788cfa","#49a7ff","#f4f5f6","#84cbfb","#b2aec8"].map(s=>makeSprite(s));
 const hero=makeSprite("#c2ff35",true);
 function car(v,leader,alpha){
  c.save();c.translate(v.x,v.y);c.rotate(v.angle);c.globalAlpha=alpha;
  const k=leader?1.36:1.13;
  c.scale(k,k);
  if(leader){c.shadowColor="#c2ff39";c.shadowBlur=13}
  c.drawImage(leader?hero:cars[v.id%cars.length],-20,-12.5,40,25);c.restore();
 }
 function draw(sim,show){
  if(!c || lastTrack!==sim.track)resize(sim.track);
  c.clearRect(-ox/scale-1,-oy/scale-1,dynamic.clientWidth/scale+2,dynamic.clientHeight/scale+2);
  const v=sim.leader;
  if(lastGen!==sim.gen||sim.time===0){trail=[];lastGen=sim.gen;smoke.clear();positions.clear()}
  const prev=trail.at(-1);
  if(prev&&Math.hypot(prev.x-v.x,prev.y-v.y)>70)trail=[];
  if(!prev||prev.x!==v.x||prev.y!==v.y)trail.push({x:v.x,y:v.y,t:sim.time});
  while(trail.length&&trail[0].t<sim.time-.96)trail.shift();
  c.lineCap="round";
  for(let i=1;i<trail.length;i++){
   c.strokeStyle="rgba(192,255,58,"+(.65*i/trail.length)+")";c.lineWidth=3*i/trail.length+.3;
   c.beginPath();c.moveTo(trail[i-1].x,trail[i-1].y);c.lineTo(trail[i].x,trail[i].y);c.stroke();
  }
  for(const m of sim.cars){
   if(m.finished)continue;
   if(!m.alive){
    if(!smoke.has(m.id))smoke.set(m.id,sim.time);
    const age=sim.time-smoke.get(m.id);
    if(age<2.4)car(m,false,.28*(1-age/2.4));
    continue;
   }
   const p=positions.get(m.id);
   if(p&&p.t!==sim.time&&Math.hypot(m.x-p.x,m.y-p.y)<65){
     c.strokeStyle="#a8ceff40";c.lineWidth=3;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(m.x,m.y);c.stroke();
   }
   positions.set(m.id,{x:m.x,y:m.y,t:sim.time});
   if(m!==v)car(m,false,.8);
  }
  if(show){
   c.save();c.strokeStyle="#c1ff4abc";c.fillStyle="#cbff60";c.lineWidth=1.45;
   for(const ray of v.rays){
    c.beginPath();c.moveTo(v.x,v.y);c.lineTo(ray.x,ray.y);c.stroke();
    c.beginPath();c.arc(ray.x,ray.y,2.5,0,Math.PI*2);c.fill();
   }
   c.restore()
  }
  car(v,true,1);
  c.fillStyle="#c6ff50";c.beginPath();c.moveTo(v.x-5,v.y-24);c.lineTo(v.x+5,v.y-24);c.lineTo(v.x,v.y-17);c.fill();
 }
 return {draw,resize};
})();

