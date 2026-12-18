"use strict";
function plotSize(el){
 const w=el.clientWidth,h=el.clientHeight,d=Math.min(2,devicePixelRatio||1);
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){
  el.width=Math.round(w*d);el.height=Math.round(h*d);
 }
 const c=el.getContext("2d");c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
 return {w,h,c};
}
function plotNet(el,car,large=false){
 const {c,w,h}=plotSize(el);
 if(h<45||!car)return;
 const inputs=[car.inputs,car.hidden,car.outputs],
  col=large?[104,w*.5,w-114]:[23,w*.5,w-23],
  rad=Math.min(large?8:6.4,(h-6)/21),
  cy=(j,i)=>h*.5+(i-(inputs[j].length-1)/2)*(h-2*rad-8)/[7,6.3,2.55][j];
 for(let j=1;j<=2;j++){
  const matrix=j===1?car.brain.w1:car.brain.w2;
  inputs[j].forEach((v,i)=>{
   const y=cy(j,i);
   inputs[j-1].forEach((u,k)=>{
    const drive=matrix[i][k]*u;
    c.lineWidth=Math.min(2,.8+Math.abs(drive)*.74);
    c.strokeStyle=drive>=0?"#bcf85a":"#64b7fb";
    c.globalAlpha=.17+Math.min(.69,Math.abs(drive)*.72);
    c.beginPath();c.moveTo(col[j-1],cy(j-1,k));c.lineTo(col[j],y);c.stroke();
   })
  })
 }
 c.globalAlpha=1;
 inputs.forEach((layer,j)=>layer.forEach((v,i)=>{
  const x=col[j],y=cy(j,i),r=rad*(j===2?1.32:1);
  const color=v>=0?"#bdff54":"#65beff";
  c.shadowColor=color;c.shadowBlur=Math.abs(v)*8;
  c.fillStyle="#171c1e";c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  c.lineWidth=1.35;c.strokeStyle=color;c.stroke();
  c.shadowBlur=0;c.fillStyle=color;c.globalAlpha=.12+Math.abs(v)*.88;c.fill();c.globalAlpha=1;
  if(large&&j!==1){
   c.fillStyle="#d6dbe2";c.font="500 13px Pit, sans-serif";c.textBaseline="middle";
   c.textAlign=j?"left":"right";
   const label=j?["조향","가속"][i]:i===7?"속도":Drive.RAYS[i]+"°";
   c.fillText(label+"  "+v.toFixed(2),x+(j?17:-17),y)
  }
 }));
}
function plotChart(el,rows,end=0){
 const {c,w,h}=plotSize(el);
 if(h<55||w<100)return;
 const left=40,top=8,bottom=h-23,width=w-left-12,height=bottom-top;
 const span=Math.max(5,rows.length,end),gx=i=>left+i/(span-1)*width,gy=p=>bottom-height*p;
 c.font="450 12px Pit, sans-serif";c.textBaseline="middle";c.textAlign="right";c.lineWidth=1;c.fillStyle="#999fa8";
 for(const tick of (height>=99?[0,.25,.5,.75,1]:[0,.5,1])){
  const y=gy(tick);
  c.fillText(tick*100+"%",left-9,y);c.strokeStyle="#30343a";
  c.beginPath();c.moveTo(left,y);c.lineTo(w-8,y);c.stroke();
 }
 c.textAlign="center";
 for(let n=0;n<5;n++){
  const i=Math.round(n*(span-1)/4);
  c.fillText((rows[0]?.gen||1)+i,gx(i),h-7)
 }
 if(!rows.length)return;
 function series(key,color){
  const path=new Path2D();rows.forEach((row,i)=>path.lineTo(gx(i),gy(row[key])));
  c.lineWidth=2.1;c.strokeStyle=color;c.lineJoin="round";c.stroke(path);
  const x=gx(rows.length-1),y=gy(rows.at(-1)[key]);
  path.lineTo(x,bottom);path.lineTo(left,bottom);path.closePath();
  const fade=c.createLinearGradient(0,top,0,bottom);fade.addColorStop(0,color+"2a");fade.addColorStop(1,color+"03");
  c.fillStyle=fade;c.fill(path);
  c.fillStyle=color;c.beginPath();c.arc(x,y,3.1,0,Math.PI*2);c.fill();
 }
 series("avg","#69bdff");series("best","#bdff4c");
}
