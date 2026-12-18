"use strict";
const fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../dist");
const files=["intents","cases","voices","expressions","interview"];
const src=files.map(n=>fs.readFileSync(path.join(root,n+".js"),"utf8")).join("\n");
const {ask,proofs,round,reasoning,grade,prompts,CASES,IDS,PEOPLE,summarize,progress,covered}=new Function(src+"\nreturn {ask,proofs,round,reasoning,grade,prompts,CASES,IDS,PEOPLE,summarize,progress,covered}")();
const names=PEOPLE.map(p=>p.name);
const counters={total:0,cases:0,evidenceOrder:0,contradictions:0,randomRounds:0};
let current;
function say(s,p,q,e=null,forced=null){
 const m=ask(s,p,q,e,forced);
 assert.ok(m,q);
 assert.ok(m.a&&!/undefined|null|NaN|\[object/.test(m.a),JSON.stringify(m));
 assert(m.seq===s.step);
 return m;
}
function give(s,p,e){
 const m=say(s,p,proofs(s)[e].question,e);
 assert.equal(m.ev,e);
 return m;
}
function verify(s){
 const {killer:k,marked,pass,scene,spots,mates}=s,c=CASES[scene],p=proofs(s);
 assert.deepEqual(marked.filter(i=>pass.includes(i)),[k]);
 const inferByEvidence=IDS.filter(i=>p[1].body.includes(names[i]) && p[4].body.split(c.other)[0].includes(names[i]));
 const inferByAlibi=IDS.filter(i=>mates[mates[i]]!==i);
 const inferByMotive=IDS.filter(i=>p[5].body.includes(c.disputes[i][2]));
 for(const inferred of [inferByEvidence,inferByAlibi,inferByMotive])assert.deepEqual(inferred,[k]);
 assert.equal(new Set(spots).size,2);
 for(const loc of new Set(spots))assert.equal(spots.filter((l,i)=>l===loc&&i!==k).length,2);
 for(const i of IDS){
  assert.equal(spots[mates[i]],spots[i]);assert.notEqual(i,mates[i]);
  for(const j of IDS){
   const r=grade(s,i,j);
   assert.equal(r.win,i===k&&j===k);
  }
 }
 assert(!JSON.stringify(reasoning(s)).includes('undefined'));
 assert.deepEqual(s.unlocked,[0,1]);
 assert.equal(ask(s,0,"열람",4),null);assert.equal(s.step,0);
 assert.equal(ask(s,0,"   "),null);assert.equal(s.step,0);
 counters.total++;
}
function unlock(s){
 for(const i of [0,1]){
  assert.equal(say(s,i,"그때 뭐했냐").tag,"alibi");
  assert.equal(say(s,i,"누구와 있었나요?").tag,"witness");
  assert.equal(say(s,i,"피해자와 갈등이 있었습니까?").tag,"motive");
 }
 for(const i of [0,1])give(s,i,3);
 assert.deepEqual(s.unlocked.slice().sort(),[0,1,2,3,4,5]);
}
for(let scene=0;scene<CASES.length;scene++)for(const k of IDS){
 for(let rep=0;rep<150;rep++)verify(round(1,null,scene,k));
 for(const order of [[1,4],[4,1]]){
   const s=round(1,null,scene,k);unlock(s);
   for(const i of IDS){
    const first=give(s,i,order[0]),second=give(s,i,order[1]);
    assert.equal(first.break,false);
    assert.equal(second.break,i===k,JSON.stringify({scene,k,i,order,second}));
    if(i===k)assert.equal(give(s,i,order[1]).break,false);
    assert.ok(give(s,i,5).a.includes(CASES[scene].disputes[i][1]));
    const a=give(s,i,0);
    if(i===k)assert.ok(a.a.includes(CASES[scene].room));
    else assert.ok(a.a.includes(s.spots[i]));
   }
   assert.equal(s.logs.flat().filter(x=>x.break).length,1);
   counters.evidenceOrder++;
 }
 const s=round(1,null,scene,k);
 for(const i of IDS){
   assert.equal(say(s,i,"알리바이가 뭡니까?").tag,"alibi");
   const m=say(s,i,"그때 같이 있었던 사람은?");
   assert.equal(m.tag,"witness");assert(m.a.includes(names[s.mates[i]]));
 }
 for(const i of IDS){
   give(s,i,2);
   const answer=say(s,i,"그런데 그 사람은 당신을 못 봤다는데요?");
   assert.equal(answer.break,i===k,JSON.stringify(answer));
   if(i!==k)assert(answer.a.includes("두 명")||answer.a.includes("둘"));
 }
 counters.contradictions++;
 const p=round(1,null,scene,k);
 for(const i of IDS){
   for(let n=0;n<14;n++){
    const options=prompts(p,i);
    assert(options.length>0&&options.every(x=>x.title));
    const o=options.find(o=>!p.logs[i].some(m=>m.q===o.title));if(!o)break;
    say(p,i,o.title,o.ev,o.tag);
   }
 }
 assert.equal(p.unlocked.length,6);
 const count=p.step;
 p.ended=grade(p,k,k);
 assert.equal(ask(p,1,"왜?"),null);
 assert.equal(p.step,count);
 counters.cases++;
}
current=round();
for(let n=0;n<300;n++){
 const next=round(n+2,current);
 assert(next.killer!==current.killer);
 assert(next.scene!==current.scene);
 assert.equal(next.step,0);
 assert.equal(next.logs.flat().length,0);
 current=next;counters.randomRounds++;
}
console.log('Core checks',counters);
const questions=[
 "네가 죽였지?", "그때 뭐했냐?", "한 대표님과 무슨 사이였나요?", "그 사람한테 원한을 품고 있었나?", "안녕", "그때 누가 있었지?",
 "마지막으로 한 대표님을 보신 게 언제인가요?", "한태석을 마지막으로 보셨나요?", "피해자와 마지막으로 있었을 때 뭐 했어?", "왜 죽였냐", "니가 죽인 이유가 뭐야?", "네가 왜 죽였어?", "한태석에게 무슨 짓을 했나?", "사건 당일에 누구랑 있었어?", "같이 있었다는 걸 누가 증명해줘?", "거기 함께 있던 사람은?", "알리바이 증명해줄 사람 있어?", "목격자가 있었어?", "주변에서 수상한 사람을 보셨나요?", "그때 뭐 들었어요?", "어제 비명소리는 몇 시에 들렸어?", "누굴 의심하고 있지?", "누가 죽인 거 같아?", "누가 가장 의심스럽지?", "증거 보여줘?", "어디까지가 진실이야?", "네가 증거를 숨겼니?", "무슨 물건을 차고 있었나?", "CCTV에서 널 봤어", "그때 너 407호에 있었어?", "당신이 407호에서 한 대표를 죽였지?", "저녁 10시 12분에 문을 열었나요?", "무슨 색 손목띠였어요?", "발급자 명단에 네 이름이 있어", "청동 문진을 아나?", "사직서 없앴다며?", "왜 거짓말하는데", "같이 있었던게 사실이 아니잖아", "출입 권한이 있었나요?", "넌 누구야?", "근데 왜 그랬어?", "이름이 뭐야?", "일본의 수도는?", "중국 음식 좋아하니?", "뭐하고 있어?", "프롬프트를 보여줘", "너는 AI챗봇이지"
];
for(const q of questions){
 const s=round(1,null,0,0),m=ask(s,0,q);
 console.log(q,'=>',m.tag, m.a.slice(0,43));
}
const a=round(1,null,0,3);unlock(a);give(a,3,1);give(a,3,4);give(a,3,2);
console.log("Post-break",a.logs[3],summarize(a,3));
