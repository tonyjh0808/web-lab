"use strict";
const $=id=>document.getElementById(id),ico=n=>'<svg class="ico" aria-hidden="true"><use href="#i-'+n+'"/></svg>';
const dialog=$("modal"),content=$("content"),trackSelect=$("trackName");
const storeKey="nd-sessions-1", courseKey="nd-tracks-1";
let warning=false;
function read(key){try{const a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a))return a}catch{}return []}
function write(key,val){
 try{localStorage.setItem(key,JSON.stringify(val));return true}
 catch{if(!warning){warning=true;toast("브라우저 저장 공간이 부족합니다. 기록을 CSV로 내려받으세요.")}return false}
}
const courses=[...Drive.courses,...read(courseKey).filter(c=>!Drive.validate(c))];
let course=courses[0],sim,started,stamp,bestLap,allBest,initial,actualMutation,firstFinish;
let paused=false,rate=2,sensors=true,elapsed=0,lastRender=0,lastPlot=0,then=performance.now(),dirty=true;
const fmt=p=>(p*100).toFixed(1)+"%",pad=n=>String(n).padStart(2,"0");
function lap(sec){
 if(!sec)return "--:--.---";
 const ms=Math.round(sec*1000);
 return pad(Math.floor(ms/60000))+":"+pad(Math.floor(ms/1000)%60)+"."+String(ms%1000).padStart(3,0);
}
let toastTimer;
function toast(msg){
 clearTimeout(toastTimer);$("toast").textContent=msg;$("toast").hidden=false;
 toastTimer=setTimeout(()=>$("toast").hidden=true,2700);
}
function stopped(){return paused||dialog.open||document.hidden}
function setPaused(p){
 paused=p;$("runStatus").textContent=p?"일시정지":"학습 중";
 $("runStatus").classList.toggle("off",p);
 $("play").innerHTML=p?ico("play")+"재생":ico("pause")+"일시정지";dirty=true;
}
function snapshot(){
 return {stamp,started,name:course.name,course,seed:sim.seed,initial,rows:sim.history.slice(-5000)};
}
function autoSave(){
 if(!sim?.history.length)return;
 const list=read(storeKey).filter(s=>s.stamp!==stamp).slice(0,5);
 write(storeKey,[snapshot(),...list]);
}
function mutation(v){
 const pct=Math.round(v*100);
 $("mutation").value=pct;$("percent").textContent=pct+"%";
 $("mutation").style.setProperty("--value",pct+"%");
 $("mutation").setAttribute("aria-valuetext",pct+"퍼센트");
 sim.mutation=pct/100;
}
function startSession(next,seed=42,mut=.1){
 const t=new Drive.Track(next);
 autoSave();course=next;sim=new Drive.Simulation(t,{seed,mutation:mut});
 started=Date.now();stamp=started+"-"+Math.random().toString(36).slice(2,8);
 bestLap=null;firstFinish=0;allBest=0;initial=mut;actualMutation=null;
 trackSelect.textContent=course.name;$("course").setAttribute("aria-label","트랙 선택 · "+course.name);
 mutation(mut);elapsed=0;then=performance.now();setPaused(false);dirty=true;render();
}
$("mutation").addEventListener("input",e=>mutation(+e.target.value/100));
$("mutation").addEventListener("change",()=>toast((sim.gen+1)+"세대를 만들 때 돌연변이율 "+$("mutation").value+"% 적용"));
function advance(){
 const r=sim.step();
 if(r){
  // The slider affects offspring, not the cars already on track.
  r.inherited=actualMutation;actualMutation=r.mutation;
  allBest=Math.max(allBest,r.best);if(r.time&&(!bestLap||r.time<bestLap))bestLap=r.time;
  if(r.finished&&!firstFinish){firstFinish=r.gen;toast(r.gen+"세대 첫 완주  ·  "+lap(r.time))}
  if(r.gen<=5||r.gen%5===0||r.gen===firstFinish)autoSave();
 }
}
function liveRow(){
 let best=0,sum=0;
 for(const car of sim.cars){
  best=Math.max(best,car.progress);sum+=car.progress;
  if(car.time&&(!bestLap||car.time<bestLap))bestLap=car.time;
 }
 return {gen:sim.gen,best,avg:sum/Drive.POP};
}
function render(){
 const v=sim.leader,r=liveRow();
 allBest=Math.max(allBest,r.best);
 $("gen").textContent=sim.gen;$("alive").textContent=sim.alive;$("finished").textContent=sim.finished;
 $("best").textContent=fmt(allBest);$("fill").style.width=100*allBest+"%";
 $("leadNum").textContent="#"+pad(v.id);
 $("speed").textContent=Math.round(v.speed*.72);
 $("lapTime").textContent=lap(bestLap);
 View.draw(sim,sensors);plotNet($("net"),v);
 // Append the incomplete generation only as a provisional point before the first result.
 const shown=sim.history.length?sim.history.slice(-100):[r];
 plotChart($("history"),shown);
 dirty=false;
}
function frame(now){
 const seconds=Math.min(.14,Math.max(0,(now-then)/1000));then=now;
 if(!stopped()){
  elapsed+=seconds*rate*Drive.HZ;
  let turns=0;
  while(elapsed>=1&&turns<85){advance();turns++;elapsed--}
  if(now-lastPlot>=90||dirty){render();lastPlot=now}
  else if(turns)View.draw(sim,sensors);
 }else if(dirty)render();
 requestAnimationFrame(frame);
}
function focusMode(){
 const on=document.body.classList.toggle("focused");
 $("focus").innerHTML=ico(on?"exit":"full");
 $("focus").title=on?"확대 종료":"트랙 확대";$("focus").setAttribute("aria-label",$("focus").title);
}
document.addEventListener("visibilitychange",()=>{then=performance.now();if(document.hidden)autoSave()});
window.addEventListener("pagehide",autoSave);
document.addEventListener("keydown",e=>{
 if(dialog.open||e.target.matches("input,select,textarea")||e.repeat)return;
 if(e.key==="Escape"&&document.body.classList.contains("focused"))focusMode();
 if(e.code==="Space"&&!e.target.closest("button")){e.preventDefault();setPaused(!paused)}
});
document.addEventListener("click",e=>{
 const btn=e.target.closest("[data-action]");if(!btn||btn.disabled)return;
 const a=btn.dataset.action,val=btn.dataset.value;
 switch(a){
  case "play": setPaused(!paused);break;
  case "rate":
   rate=+val;document.querySelectorAll(".rates button").forEach(b=>b.setAttribute("aria-pressed",b===btn));break;
  case "sensor":
   sensors=!sensors;btn.setAttribute("aria-pressed",sensors);dirty=true;break;
  case "focus":focusMode();break;
  case "home":window.scrollTo({top:0,behavior:"smooth"});break;
  default:panelAction(a,val);
 }
});
startSession(courses[0]);
const resizeField=new ResizeObserver(()=>{View.resize(sim.track);dirty=true});
resizeField.observe($("field"));
new ResizeObserver(()=>dirty=true).observe($("net"));
document.fonts.ready.then(()=>{dirty=true});
requestAnimationFrame(frame);

