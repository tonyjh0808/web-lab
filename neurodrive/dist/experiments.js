"use strict";
function compare(){
 const recent=batch?.complete&&batch.track===sim.track;
 const info='<p><strong>'+safe(course.name)+'</strong>에서 돌연변이율만 0%, 10%, 30%로 바꿉니다. 조건별로 같은 시드 5개(42~46)를 사용합니다. 실험 한 번에 100대씩 25세대를 주행합니다.</p>';
 openPanel("실험 기록",switches(true)+info+'<div id="compareBox"></div>'+actions(button('batch',ico('lab')+(recent?"다시 실험":"비교 실험 시작"),"primary")),true);
 if(recent)summaryBatch();
 else $("compareBox").innerHTML='<div class="notice"><p>먼저 완주하는 차가 나온 조건에서 25세대의 완주 차량도 가장 많을까요?</p></div><p class="hint">현재 주행 기록과 별도로 이 기기에서 15번 실험합니다. 창을 닫으면 계산이 중단됩니다.</p>';
}
function runBatch(){
 const job={runs:[],track:sim.track,name:course.name,running:true,complete:false};
 batch=job;
 const start=content.querySelector('[data-action="batch"]');
 start.disabled=true;start.textContent="비교 중";
 $("compareBox").innerHTML='<div class="meter" id="batchMeter"><div id="fillBatch"></div></div><p id="counter"></p><p class="hint">진행 중에는 이 창을 열어 두세요.</p>';
 const rates=[0,.1,.3];let trial;
 function part(){
  if(!job.running||job!==batch)return;
  const until=performance.now()+18;
  do{
   const i=job.runs.length;
   if(!trial)trial=new Drive.Simulation(job.track,{seed:42+i%5,mutation:rates[Math.floor(i/5)]});
   for(let j=0;j<24&&trial.gen<=25;j++)trial.step();
   if(trial.gen>25){
    job.runs.push({seed:trial.seed,rate:trial.mutation,rows:trial.history,first:trial.history.find(r=>r.finished)?.gen});
    trial=null;
   }
  }while(job.runs.length<15&&performance.now()<until);
  const n=job.runs.length*25+(trial?.history.length||0);
  $("fillBatch").style.cssText="height:100%;background:var(--accent);width:"+n/375*100+"%";
  $("counter").textContent="세대 계산 중  "+n+" / 375";
  if(job.runs.length===15){
   job.running=false;job.complete=true;start.disabled=false;start.innerHTML=ico("lab")+"다시 실험";
   summaryBatch();
  }else setTimeout(part,0);
 }
 part();
}
function summaryBatch(){
 const avg=arr=>arr.length?arr.reduce((a,b)=>a+b,0)/arr.length:null;
 const values=[0,.1,.3].map(m=>{
  const trials=batch.runs.filter(a=>a.rate===m),won=trials.filter(r=>r.first);
  return [Math.round(100*m)+"%",won.length+"/5",won.length?avg(won.map(a=>a.first)).toFixed(1)+"세대":"—",
    fmt(avg(trials.map(a=>a.rows[24].avg))),avg(trials.map(a=>a.rows[24].finished)).toFixed(1)+"대"];
 });
 $("compareBox").innerHTML='<h3>시드 5개로 반복한 결과</h3>'+table(["변이율","성공","첫 완주","평균 주행률","평균 완주"],values)+'<p class="hint">성공은 25세대 안에 한 대라도 완주한 실험 수입니다. 첫 완주 세대는 성공한 실험끼리만 평균했습니다. 나머지 두 열은 25세대의 평균값입니다.</p><p class="hint">무작위 수를 만드는 시드가 고정되어 있어 같은 트랙에서 반복하면 결과가 재현됩니다.</p>'+actions(button("csvBatch",ico('download')+"전체 375행 CSV 저장"));
}
function batchCsv(){
 if(!batch?.complete)return;
 csv("NeuroDrive-comparison",[["트랙","돌연변이율(%)","시드","세대","최고 주행률(%)","평균 주행률(%)","완주 차량(대)","최단 랩(초)"],...batch.runs.flatMap(r=>r.rows.map(h=>[batch.name,Math.round(r.rate*100),r.seed,h.gen,(100*h.best).toFixed(4),(100*h.avg).toFixed(4),h.finished,h.time?.toFixed(3)]))]);
}
