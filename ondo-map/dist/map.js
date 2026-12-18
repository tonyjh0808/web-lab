"use strict";
const plane=$("map"), cv=$("surface"), ctx=cv.getContext("2d"), markers=$("markers");
const base=(lat)=>-Math.asinh(Math.tan(lat*Math.PI/180))*180/Math.PI;
const project=(p)=>{p.x=(p.lon-128)*100;p.y=(base(p.lat)-base(36))*100;return p};
const clamp=(x,lower,upper)=>Math.max(lower,Math.min(upper,x));
const districts=ATLAS.districts.map(([region,name,lat,lon,d,bounds],i)=>project({region,name:name.replace(/시(?=.+구$)/,"시 "),lat,lon,i:1000+i,path:new Path2D(d),bounds}));
cities.forEach(project);
// Place names and coordinates are fixed. Do not compare every district with
// every station again on each frame of a gesture.
const labelDistricts=districts.filter(d=>{
  const name=d.name.replace(/[시군]$/,"");
  return !cities.some(c=>c.name===name && Math.hypot(c.x-d.x,c.y-d.y)<33);
});
const islands=new Set(["울릉도","백령도","독도","흑산도"]);
for(const d of districts){
  const [west,south,east,north]=d.bounds;
  d.box=[(west-128)*100,(base(north)-base(36))*100,(east-128)*100,(base(south)-base(36))*100];
}
const country=new Path2D(ATLAS.country), states=new Path2D(ATLAS.provinces), nearby=new Path2D(ATLAS.near), edges=new Path2D(ATLAS.lines);
const texture=new Image();texture.src="relief.webp";texture.onload=()=>scheduleDraw();
const seaNames=[["서  해",124.89,36.21],["동  해",130.99,36.42],["남  해",128.03,33.92]].map(([name,lon,lat])=>project({name,lon,lat}));
const minZoom=.72,maxZoom=14;
const view={x:-28,y:10,z:1};
let w,h,px,anchorX,anchorY,phone,compact,frame,motion;
let padX,padY,layerW,layerH,layer,settle,originLeft,originTop;
cv.style.transformOrigin="0 0";
let selected=cities[0],metric=TEMP,ready=false,field=null,domain=null;
const theme=['#8245e8','#525cee','#2685ff','#10b8fe','#00d4d2','#29d893','#9ce059','#f5dd49','#ff9e38','#fb5051'];
const rgb=theme.map(s=>s.slice(1).match(/../g).map(x=>parseInt(x,16)));
const colors=Array.from({length:1024},(_,j)=>{
  const t=j/1023*(rgb.length-1),i=Math.min(Math.floor(t),rgb.length-2);
  return rgb[i].map((a,k)=>Math.round(a+(rgb[i+1][k]-a)*(t-i)));
});
$("gradient").style.background="linear-gradient(90deg,"+theme.join(",")+")";
function limits(){
  const values=cities.filter(c=>c.data).map(c=>c.data.current[metric]);
  if(selected?.i>=1000 && selected.data)values.push(selected.data.current[metric]);
  if(!values.length)return;
  const lo=Math.min(...values), hi=Math.max(...values);
  let step=Math.max(1,Math.ceil((hi-lo)/6)),start;
  for(;;step++) {
    start=Math.round((lo+hi)/2-step*3);
    if(start<=lo && start+6*step>=hi)break;
  }
  const ticks=Array.from({length:7},(_,i)=>start+i*step);
  domain=[start,step*6];
  $("ticks").innerHTML=ticks.map(t=>'<span>'+t+'</span>').join("");
  $("range").textContent=lo.toFixed(1)+"° ~ "+hi.toFixed(1)+"°";
  return [start,step*6];
}
// A compact inverse-distance field covering the Korean peninsula in projected coordinates.
const fx=-350,fy=-340,fw=750,fh=710;
function generateField(){
  if(!ready)return;
  const [start,span]=limits(),pic=document.createElement("canvas");
  pic.width=500;pic.height=474;
  const g=pic.getContext("2d"),src=g.createImageData(pic.width,pic.height),buf=src.data;
  const points=cities.filter(c=>c.data);
  if(selected?.i>=1000 && selected.data && !points.some(c=>Math.hypot(c.x-selected.x,c.y-selected.y)<.8))points.push(selected);
  const count=points.length,xx=new Float64Array(count),yy=new Float64Array(count),tt=new Float64Array(count);
  points.forEach((p,i)=>{xx[i]=p.x;yy[i]=p.y;tt[i]=p.data.current[metric]});
  const dy=new Float64Array(count);
  for(let j=0,k=0;j<pic.height;j++){
    const y=fy+(j+.5)*fh/pic.height;
    for(let l=0;l<count;l++)dy[l]=(y-yy[l])**2+8;
    for(let i=0;i<pic.width;i++,k+=4){
      const x=fx+(i+.5)*fw/pic.width;
      let sum=0,weight=0;
      for(let l=0;l<count;l++){
        const dx=x-xx[l],r=dx*dx+dy[l],v=1/(r*(1+.0005*r));
        weight+=v;sum+=tt[l]*v;
      }
      const t=clamp((sum/weight-start)/span,0,1),color=colors[Math.round(t*1023)];
      buf[k]=color[0];buf[k+1]=color[1];buf[k+2]=color[2];buf[k+3]=255;
    }
  }
  g.putImageData(src,0,0);field=pic;
}
const scale=()=>px*view.z;
const sx=x=>anchorX+(x-view.x)*scale(),sy=y=>anchorY+(y-view.y)*scale();
const world=(x,y)=>({x:view.x+(x-anchorX)/scale(),y:view.y+(y-anchorY)/scale()});
function resizeMap(){
  const rect=plane.getBoundingClientRect();
  originLeft=rect.left;originTop=rect.top;
  w=plane.clientWidth;h=plane.clientHeight;
  // Overscan the map rather than allocating a world-size canvas at high zoom.
  padX=Math.min(320,Math.ceil(w*.22));padY=Math.min(240,Math.ceil(h*.24));
  layerW=w+2*padX;layerH=h+2*padY;
  cv.style.width=layerW+"px";cv.style.height=layerH+"px";
  plane.style.background="radial-gradient(circle "+Math.max(w*.67,h*.82)+"px at 54% 50%,#122e46,#0a1e32 70%,#081728)";
  layer=null;
  phone=w<=690;compact=phone||w<=850||innerHeight<=570;
  const landscape=h<445 && w>550;
  const left=compact?0:parseFloat(getComputedStyle($("detail")).width)+40;
  const narrow=compact && !phone && (w<820 && h>475 || h>w);
  const top=phone?67:compact?32:26,bot=phone?(landscape?84:148):narrow?166:compact?36:26;
  anchorY=(h+top-bot)/2;
  anchorX=phone?w*.489:compact?(landscape?w*.58:w*.51):Math.max(w*.543,(w+left-122)/2);
  px=Math.max(.24,Math.min((h-top-bot)/680,(w-(compact?30: left+50))/418));
  if(phone)px=Math.min(px,(w-35)/392);
  if(!phone && (!compact || w>=700)){
    const whole=(w-left-74)/716;
    if(whole>px*.8){
      px=Math.min(px,whole);
      anchorX=clamp(anchorX,left+34+301*px,w-40-415*px);
    }
    const margin=left+24+px*300;
    if(margin<w-px*415-40)anchorX=Math.max(anchorX,margin);
  }
  scheduleDraw();
}
function scheduleDraw(moving=false){
  if(moving){
    clearTimeout(settle);
    // Restore pixel-accurate outlines once wheel/pinch/drag/flight has settled.
    settle=setTimeout(()=>{settle=0;scheduleDraw()},125);
  }
  if(!frame)frame=requestAnimationFrame(draw);
}
function shade(alpha){
  if(!texture.naturalWidth)return;
  ctx.save();ctx.globalCompositeOperation="overlay";ctx.globalAlpha=alpha;
  ctx.drawImage(texture,-565.625,-496.06109,1125,984.375);ctx.restore();
}
function paintLayer(s,detailWidth,preview){
  // A long fling can exhaust the overscan. Limit only the intermediate
  // raster, keeping labels at native resolution and the projection exact.
  const budget=preview?1600000:12000000;
  const ratio=Math.min(devicePixelRatio||1,preview?1:2,Math.sqrt(budget/(layerW*layerH)),8192/Math.max(layerW,layerH));
  const rw=Math.max(1,Math.round(layerW*ratio)),rh=Math.max(1,Math.round(layerH*ratio));
  if(cv.width!==rw)cv.width=rw;
  if(cv.height!==rh)cv.height=rh;
  const rx=cv.width/layerW,ry=cv.height/layerH;
  ctx.resetTransform();ctx.clearRect(0,0,cv.width,cv.height);
  ctx.setTransform(rx,0,0,ry,rx*padX,ry*padY);
  ctx.save();ctx.translate(sx(0),sy(0));ctx.scale(s,s);
  ctx.fillStyle="#203349";ctx.fill(nearby);
  ctx.save();ctx.clip(nearby);shade(.32);ctx.restore();
  ctx.lineWidth=1/s;ctx.strokeStyle="#6c8aab30";ctx.stroke(nearby);ctx.strokeStyle="#8ba7c028";ctx.stroke(edges);
  const steps=s>5?.25:s>2?.5:1;
  ctx.strokeStyle="#95c5ed10";ctx.lineWidth=.85/s;ctx.beginPath();
  for(let lon=115;lon<142;lon+=steps){ctx.moveTo((lon-128)*100,-1700);ctx.lineTo((lon-128)*100,1700)}
  for(let lat=24;lat<48;lat+=steps){const y=(base(lat)-base(36))*100;ctx.moveTo(-1900,y);ctx.lineTo(1900,y)}
  ctx.stroke();
  ctx.lineWidth=1.3/s;ctx.strokeStyle="#001e36";ctx.stroke(country);
  ctx.save();ctx.clip(country);
  if(field){ctx.drawImage(field,fx,fy,fw,fh);shade(.38)}
  else{ctx.fillStyle="#385a78";ctx.fillRect(fx,fy,fw,fh);shade(.64)}
  ctx.lineJoin="round";
  if(s>1.15){
    ctx.lineWidth=.78/s;ctx.strokeStyle="rgba(252,255,255,"+Math.min(.33,.12*(s-1.15))+")";
    for(const d of districts){
      const [x1,y1,x2,y2]=d.box;
      if(sx(x1)>w+padX||sx(x2)<-padX||sy(y1)>h+padY||sy(y2)<-padY)continue;
      ctx.stroke(d.path);
    }
  }
  ctx.lineWidth=(s>2?1.6:1.12)/s;ctx.strokeStyle="#ffffff7c";ctx.stroke(states);
  if(selected?.path){ctx.fillStyle="#fff2";ctx.fill(selected.path);ctx.strokeStyle="#fff";ctx.lineWidth=2.05/s;ctx.stroke(selected.path)}
  ctx.restore();
  ctx.strokeStyle="#dbffff90";ctx.lineWidth=.8/s;ctx.stroke(country);
  ctx.restore();
  if(field && domain){
    for(const p of cities){
      if(!islands.has(p.name)||p===selected||!p.data||s>3)continue;
      const col=colors[clamp(Math.round(1023*(p.data.current[metric]-domain[0])/domain[1]),0,1023)];
      ctx.beginPath();ctx.arc(sx(p.x),sy(p.y),4.4,0,Math.PI*2);
      ctx.fillStyle="rgb("+col.join(",")+")";ctx.fill();ctx.lineWidth=1.3;ctx.strokeStyle="#ffffffdd";ctx.stroke();
    }
  }
  ctx.fillStyle="#88afcf8a";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="520 "+(phone?13:16)+"px Ondo, sans-serif";
  if("letterSpacing" in ctx)ctx.letterSpacing=phone?"3px":"6px";
  for(const p of seaNames)if(sx(p.x)>(!compact&&p.name==="서  해"?detailWidth+75:35) && sx(p.x)<w-35 && !(s<.63 && p.name==="남  해"))ctx.fillText(p.name,sx(p.x),sy(p.y));
}
function draw(){
  frame=0;
  if(!w||!h)return;
  const detail=$("detail"),width=detail.offsetWidth;
  const right=detail.offsetLeft+width,bottom=detail.offsetTop+detail.offsetHeight;
  const s=scale(),x=sx(0),y=sy(0);
  // The cached origin and the marker coordinates share the same projection.
  // Rebuild immediately for new data or when a transformed edge would show.
  let k=layer?s/layer.s:1;
  let tx=layer?x-k*(layer.x+padX):0,ty=layer?y-k*(layer.y+padY):0;
  if(!layer || layer.field!==field || layer.selected!==selected || layer.texture!==texture.naturalWidth ||
     layer.width!==width || k>1.65 || tx>0 || ty>0 || tx+k*layerW<w || ty+k*layerH<h ||
     (!settle && (layer.preview || layer.s!==s || layer.x!==x || layer.y!==y))){
    const preview=!!settle;
    paintLayer(s,width,preview);
    layer={x,y,s,width,field,selected,texture:texture.naturalWidth,preview};
    k=1;tx=-padX;ty=-padY;
  }
  cv.style.transform="translate3d("+tx+"px,"+ty+"px,0) scale("+k+")";
  drawMarkers(right,bottom);
  const out=$("zoomOut"),into=$("zoomIn");
  const atMin=view.z<=minZoom+.001,atMax=view.z>=maxZoom-.001;
  if(out.disabled!==atMin)out.disabled=atMin;
  if(into.disabled!==atMax)into.disabled=atMax;
}
function reading(p){
  const t=p.data?.current[metric];
  return Number.isFinite(t)?(+t.toFixed(0))+"°":"";
}
function setMarker(p,active,small,x,y){
  if(!p.el){
    const el=document.createElement("button");p.el=el;
    el.type="button";el.className="marker";el.dataset.id=p.i;el.tabIndex=-1;
    el.innerHTML="<span></span><b></b>";el.firstChild.textContent=p.name;
    markers.append(el);
  }
  const el=p.el, val=reading(p);
  const cls="marker"+(active?" selected":small?" small":"");
  if(el.className!==cls)el.className=cls;
  if(p.readout!==val){
    p.readout=val;el.lastChild.textContent=val;
    el.setAttribute("aria-label",p.name+" "+val);
  }
  el.style.transform="translate3d("+Math.round(x)+"px,"+Math.round(y)+"px,0) translate(-50%,"+(active?"calc(-100% - 16px)":"-50%")+")";
  if(el.hidden)el.hidden=false;
}
let placed=[],nearTimer,nearBusy=false,nearLast=0;
function queueDistricts(points){
  clearTimeout(nearTimer);
  if(!points.length || nearBusy || document.hidden || !ready || age(cities[0].data)>=PERIOD)return;
  nearTimer=setTimeout(async()=>{
    if(document.hidden || pointers.size || !ready || age(cities[0].data)>=PERIOD)return;
    nearBusy=true;nearLast=Date.now();
    let success=false;
    try{
      const data=await timedLoad(points);
      if(cities[0].data?.current.time===data[0].current.time){
        points.forEach((d,i)=>{d.data=data[i]});
        success=true;
      }
    }catch{
      // Keep nationwide readings on screen if a supplemental request fails.
    }finally{
      nearBusy=false;
      if(success)scheduleDraw();
    }
  },Math.max(550,nearLast+5500-Date.now()));
}
function drawMarkers(infoRight,infoBottom){
  const old=placed;placed=[];
  const info=$("detail");
  const taken=[];
  const s=scale();
  const pending=[];let detailsCount=0;
  const add=(p,active)=>{
    const small=!active && p.i>=9;
    const shift=!active && p.name==="인천" && s<2.3 ? -clamp((phone?71:82)-34*s,2,phone?42:51):0;
    const island=!active && islands.has(p.name) && s<=3;
    const x=sx(p.x)+shift+(!active && p.name==="목포" && s<1.15 ? -17:0),y=sy(p.y)-(island?27:0);
    const width=active?Math.max(88,p.name.length*16+51):Math.max(phone?36:42,p.name.length*(phone?13:15)+3);
    const box=[x-width/2,y-(active?55:phone?17:20),x+width/2,y+(active?10:phone?17:20)];
    if(x<-45||x>w+45||y<-30||y>h+50)return;
    if(!active && (x<width/2+3||x>w-width/2-3||y<18||y>h-15))return;
    if(!active && !compact && !info.hidden && x-width/2<infoRight+3 && y<infoBottom+15)return;
    if(!active && taken.some(([l,t,r,b])=>box[0]<r+(phone?7:12) && box[1]<b+(phone?5:10) && box[2]>l-(phone?7:12) && box[3]>t-(phone?5:10)))return;
    if(!active && p.i>=1000 && ++detailsCount>20)return;
    if(!active && p.i>=1000 && !cacheIsFresh([p.data])){
      if(pending.length<20){pending.push(p);taken.push(box)}
      return;
    }
    taken.push(box);placed.push(p);setMarker(p,active,small,x,y);
  };
  if(selected)add(selected,true);
  const max=s<.94?24:s<1.18?36:s<1.49?49:cities.length;
  for(const p of cities.slice(0,max))if(p!==selected)add(p,false);
  if(s>1.8 && ready){
    const extra=s>2.3 && view.z>=2.2;
    const candidates=labelDistricts.filter(d=>d!==selected &&
      Math.abs(sx(d.x)-w/2)<w/2-25 && Math.abs(sy(d.y)-h/2)<h/2-25 &&
      (extra || (d.data && age(d.data)<PERIOD)));
    candidates.sort((a,b)=>(a.x-view.x)**2+(a.y-view.y)**2-(b.x-view.x)**2-(b.y-view.y)**2);
    for(const d of candidates)add(d,false);
  }
  if(settle)clearTimeout(nearTimer);
  else queueDistricts(pending);
  for(const p of old)if(!placed.includes(p))p.el.hidden=true;
}
function hit(x,y){
  const p=world(x,y);
  ctx.save();ctx.resetTransform();
  const found=ctx.isPointInPath(country,p.x,p.y)&&districts.find(d=>ctx.isPointInPath(d.path,p.x,p.y));
  ctx.restore();return found;
}
function constrain(v){
  v.z=clamp(v.z,minZoom,maxZoom);
  v.x=clamp(v.x,-345,394);v.y=clamp(v.y,-339,359);
  return v;
}
function change(v){Object.assign(view,constrain(v));scheduleDraw(true)}
function fly(to){
  cancelAnimationFrame(motion);constrain(to);
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){change(to);return}
  const from={...view},start=performance.now();
  const next=now=>{
    const t=clamp((now-start)/300,0,1),q=1-(1-t)**3;
    change({x:from.x+(to.x-from.x)*q,y:from.y+(to.y-from.y)*q,z:from.z+(to.z-from.z)*q});
    if(t<1)motion=requestAnimationFrame(next);
  };
  motion=requestAnimationFrame(next);
}
function zoomAt(x,y,factor,animate=false){
  cancelAnimationFrame(motion);
  const p=world(x,y),z=clamp(view.z*factor,minZoom,maxZoom);
  const to={x:p.x-(x-anchorX)/(z*px),y:p.y-(y-anchorY)/(z*px),z};
  if(Math.abs(z-1)<.001 && Math.abs(to.x+28)<.05 && Math.abs(to.y-10)<.05){to.x=-28;to.y=10;to.z=1}
  if(animate)fly(to);else change(to);
}
const home=()=>fly({x:-28,y:10,z:1});
$("home").onclick=home;
$("zoomIn").onclick=()=>zoomAt(anchorX,anchorY,1.52,true);
$("zoomOut").onclick=()=>zoomAt(anchorX,anchorY,1/1.52,true);
const pointers=new Map();
let origin,moved=false;
function local(e){return{x:e.clientX-originLeft,y:e.clientY-originTop}}
function pair(){
  const [a,b]=Array.from(pointers.values());
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,d:1};
}
function resetDrag(){
  const p=pair();origin={...p,point:world(p.x,p.y),zoom:view.z};
}
plane.addEventListener("wheel",e=>{
  e.preventDefault();const p=local(e);zoomAt(p.x,p.y,Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-260,260)*.0021));
},{passive:false});
let downID;
plane.addEventListener("pointerdown",e=>{
  if(e.button!==0)return;
  cancelAnimationFrame(motion);plane.setPointerCapture(e.pointerId);
  if(!pointers.size){moved=false;downID=e.target.closest(".marker")?.dataset.id}
  else moved=true;
  pointers.set(e.pointerId,local(e));resetDrag();
});
plane.addEventListener("pointermove",e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,local(e));
  const p=pair();
  if(!moved && Math.hypot(p.x-origin.x,p.y-origin.y)<4)return;
  moved=true;
  plane.classList.add("drag");
  const z=clamp(origin.zoom*p.d/origin.d,minZoom,maxZoom);
  change({x:origin.point.x-(p.x-anchorX)/(px*z),y:origin.point.y-(p.y-anchorY)/(px*z),z});
});
function endPointer(e){
  if(!pointers.delete(e.pointerId))return;
  if(pointers.size){resetDrag();return}
  plane.classList.remove("drag");
  if(moved)scheduleDraw();
  if(!moved && e.type==="pointerup"){
    const p=local(e),i=Number(downID);
    const picked=downID===undefined?hit(p.x,p.y):i<1000?cities[i]:districts[i-1000];
    if(picked)selectPlace(picked,false);
    else expand(false);
  }
}
for(const type of ["pointerup","pointercancel","lostpointercapture"])plane.addEventListener(type,endPointer);
plane.addEventListener("click",e=>{
  if(e.detail!==0)return;
  const id=e.target.closest(".marker")?.dataset.id;
  if(id!=null)selectPlace(+id<1000?cities[id]:districts[id-1000],false);
});
plane.addEventListener("dblclick",e=>{const p=local(e);zoomAt(p.x,p.y,1.65,true)});
plane.addEventListener("keydown",e=>{
  if(e.key==="Home")home();
  else if(["+","=","-"].includes(e.key))zoomAt(anchorX,anchorY,e.key==="-"?1/1.5:1.5,true);
  else if(/^Arrow(Up|Down|Left|Right)$/.test(e.key)){
    const d=70/scale();
    fly({x:view.x+(e.key==="ArrowRight"?d:e.key==="ArrowLeft"?-d:0),y:view.y+(e.key==="ArrowDown"?d:e.key==="ArrowUp"?-d:0),z:view.z});
  }else return;
  e.preventDefault();
});
new ResizeObserver(resizeMap).observe(plane);
resizeMap();
