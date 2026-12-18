"use strict";
// Run with node test.cjs. Pass a different engine.js path as the first argument.
const assert=require("node:assert/strict");
const path=require("node:path");
require(process.argv[2] ? path.resolve(process.argv[2]) : "./engine.js");
const {Track,Simulation,courses,validate,POP,RANGE,HZ,MAX_SPEED}=globalThis.Drive;
assert.equal(POP,100);assert.equal(HZ,30);
for(const points of [
  [],[[300,200],[400,200],[400,300]],[[80,100],[80,100],[500,490],[400,540]],
  [[100,100],[850,500],[800,100],[100,500]],[[249,120],[500,290],[999,500],[300,580]],
  [[100,200],[200,300],[400,300],[NaN,450]]
]){
  assert.ok(validate({points}));
  assert.throws(()=>new Track({points}));
}
const custom={points:[[266,182],[500,110],[735,182],[735,467],[500,540],[266,467]]};
assert.equal(validate(custom),"");
const sample=new Track(custom);
assert.ok(sample.length>1000);

function checkCar(c,t){
  assert.ok(c.id>=1 && c.id<=POP);
  assert.ok(c.speed>=0 && c.speed<=MAX_SPEED);
  assert.ok(c.progress>=0 && c.progress<=1);
  assert.equal(c.finished,c.progress===1);
  assert.ok(c.x>0 && c.x<1000 && c.y>0 && c.y<650);
  assert.ok(Number.isFinite(c.angle));
  assert.equal(c.rays.length,7);
  assert.equal(c.inputs.length,8);assert.equal(c.hidden.length,6);assert.equal(c.outputs.length,2);
  assert.ok(c.inputs.every(v=>v>=0&&v<=1));
  assert.ok(c.hidden.concat(c.outputs).every(v=>v>=-1&&v<=1));
  for(const [input,key,output] of [[c.inputs,"w1",c.hidden],[c.hidden,"w2",c.outputs]]){
    const matrix=c.brain[key];
    assert.equal(matrix.length,output.length);
    matrix.forEach((w,j)=>{
      assert.equal(w.length,input.length+1);
      assert.equal(output[j],Math.tanh(input.reduce((sum,x,k)=>sum+w[k]*x,w.at(-1))));
    });
  }
  if(c.alive){
    c.rays.forEach((r,k)=>{
      assert.ok(Math.abs(Math.hypot(c.x-r.x,c.y-r.y)-RANGE*c.inputs[k])<1e-6);
    });
    assert.equal(c.inputs[7],c.speed/MAX_SPEED);
  }
}
const roundPercent=x=>+(100*x).toFixed(1);
function evaluate(track,gens,seed=42,mutation=.1){
  const s=new Simulation(track,{seed,mutation});
  let steps=0;
  while(s.gen<=gens){
    const rank=s.gen,prev=s.cars;
    if(s.ticks===0){
      assert.equal(s.alive,POP);assert.equal(prev.length,POP);
      for(const c of prev)checkCar(c,track);
    }
    const result=s.step();steps++;
    assert.ok(steps<=gens*s.limit);
    if(result){
      assert.equal(s.gen,rank+1);
      assert.equal(result,s.history.at(-1));
      assert.equal(result.gen,rank);
      assert.equal(result.mutation,mutation);
      assert.ok(prev.every(c=>!c.alive));
      const arrivals=prev.filter(c=>c.finished);
      assert.equal(result.finished,arrivals.length);
      assert.equal(result.time,arrivals.length?Math.min(...arrivals.map(c=>c.time)):null);
      assert.equal(result.best,Math.max(...prev.map(c=>c.progress)));
      assert.ok(Math.abs(result.avg-prev.reduce((x,c)=>x+c.progress,0)/POP)<1e-12);
      if(rank>1)assert.ok(result.best>=s.history[rank-2].best,"elitism must preserve the top distance");
      for(let j=0;j<5;j++)assert.ok(prev.some(c=>c.brain===s.cars[j].brain));
    }else if(steps%23===0){
      const active=s.cars.filter(c=>c.alive);
      assert.equal(s.gen,rank);assert.equal(s.alive,active.length);
      assert.equal(s.finished,s.cars.filter(c=>c.finished).length);
      assert.ok(s.leader.alive);
      assert.equal(s.leader.progress,Math.max(...active.map(c=>c.progress)));
      checkCar(s.leader,track);
    }
  }
  return s.history;
}
const records=[];
for(const [i,c] of courses.entries()){
  assert.equal(validate(c),"");
  const t=new Track(c);
  let distance=0;
  for(let j=0;j<t.path.length;j++){
    const a=t.path[j],b=t.path[(j+1)%t.path.length];
    const d=Math.hypot(a.x-b.x,a.y-b.y);
    assert.ok(Number.isFinite(a.angle));assert.ok(d>1.9&&d<=2.001);
    distance+=d;
  }
  assert.ok(Math.abs(t.length-distance)<2);
  const time=Date.now();
  const h=evaluate(t,[12,18,30][i]);
  console.log(c.name,"ms",Date.now()-time,"first finish",h.find(x=>x.finished)?.gen,
    "best%",h.map(x=>roundPercent(x.best)).join(" "),"avg%", roundPercent(h[0].avg),"->",roundPercent(h.at(-1).avg));
  assert.ok(h[0].best<1 && h.at(-1).best===1);
  assert.ok(h.at(-1).avg>h[0].avg);
  records.push(h);
}
const first=new Track(courses[0]);
assert.deepEqual(records[0],evaluate(first,12));
assert.equal(records[0][0].best,evaluate(first,1,42,0)[0].best);
assert.notEqual(records[0][0].best,evaluate(first,1,43)[0].best);
const s=new Simulation(first,{mutation:0});
s.mutation=.31;while(!s.step()){}
assert.equal(s.history[0].mutation,.31);
console.log("OK · seeded replay, tracks, sensors, network, selection, collision termination, history and generation statistics");
