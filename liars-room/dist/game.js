"use strict";
const $=id=>document.getElementById(id);
const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const esc=text=>String(text??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const pad=(n,len=2)=>String(n).padStart(len,"0");
const avatar=(i,kind="neutral")=>'<span aria-hidden="true" class="face avatar" data-expression="'+kind+'" style="--p:'+i*25+'%"></span>';
const button=(doit,txt,css="secondary",value="")=>'<button data-do="'+doit+'" data-val="'+value+'" class="'+css+'">'+txt+'</button>';
const key="interview-room-v2";
function load(){
 try{
  const data=JSON.parse(localStorage.getItem(key));
  if(data?.schema===2 && CASES[data.scene] && IDS.includes(data.active) && data.logs?.length===5 && data.logs.every(Array.isArray))return data;
 }catch{}
 return round();
}
let state=load(),drafts=IDS.map(()=>""),noticeTimeout,saveFail=false,thinking=null,choices=[],accused=null,motive=null,lastFocus=null;
// A pre-update game with questions on record has already begun.
state.briefed??=!!(state.step||state.ended);
const active=()=>state.active,current=()=>CASES[state.scene],person=()=>PEOPLE[state.active],evidence=()=>proofs(state);
const dialog=$("modal"),box=$("modalContent"),entry=$("input"),log=$("dialogue");
function save(){
 try{localStorage.setItem(key,JSON.stringify(state))}
 catch{if(!saveFail){saveFail=true;toast("브라우저 저장 공간이 부족합니다. 이 탭에서만 진행됩니다.")}}
}
function toast(txt){
 clearTimeout(noticeTimeout);$("toast").textContent=txt;$("toast").hidden=false;
 noticeTimeout=setTimeout(()=>$("toast").hidden=true,2800);
}
function clock(elapsed){return [Math.floor(elapsed/3600),Math.floor(elapsed/60)%60,elapsed%60].map(n=>pad(n)).join(":")}
function status(){
 const n=state.logs.filter(a=>a.length).length;
 $("visited").textContent=n+" / 5명 심문";
 $("turns").textContent="질문 "+state.logs[active()].length+"회";
 $("count").textContent=state.unlocked.length;
 $("timer").textContent=clock(state.elapsed);
}
function roster(){
 const c=current();
 $("location").innerHTML='<span class="scene" style="--scene:'+state.scene*50+'%"></span><span class="case-no mono">CASE '+pad(state.series,3)+'</span><strong>'+c.title+'</strong><span class="case-line">'+icon("clock")+c.date+'  ·  22:15</span>'+icon("chev");
 $("people").innerHTML=PEOPLE.map((p,i)=>'<button class="person" data-do="select" data-val="'+i+'" aria-pressed="'+(i===active())+'" aria-label="'+p.name+' '+p.job+'">'+avatar(i,expressionFor(state.logs[i]))+'<span class="personText"><strong>'+p.name+'</strong><small>'+p.job+'</small></span>'+(i===active()?'<span class="levels"><i></i><i></i><i></i><i></i></span>':state.logs[i].length?icon("check"):icon("chev"))+'</button>').join("");
 status();
}
const portraitLoads=new Map();
function loadExpression(kind){
 if(kind==="neutral")return Promise.resolve(true);
 if(!portraitLoads.has(kind)){
  const img=new Image();
  img.decoding="async";
  img.src="face-"+kind+".jpg";
  const ready=img.decode().then(()=>{
   document.documentElement.style.setProperty("--"+kind,'url("'+img.getAttribute("src")+'")');
   return true;
  }).catch(()=>{portraitLoads.delete(kind);return false});
  portraitLoads.set(kind,ready);
 }
 return portraitLoads.get(kind);
}
let poseRequest=0;
function reactToQuestion(switched=false){
 const picture=$("photo"), request=++poseRequest, name=person().name;
 const kind=expressionFor(state.logs[active()]);
 if(switched){
  picture.replaceChildren();
  picture.dataset.expression="neutral";
  picture.setAttribute("aria-label",name+" · "+expressionText.neutral);
 }
 loadExpression(kind).then(loaded=>{
  if(!loaded||request!==poseRequest||picture.dataset.expression===kind)return;
  const old=picture.dataset.expression;
  picture.replaceChildren();
  if(!switched&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
   const layer=document.createElement("span");
   layer.className="face previous";
   layer.dataset.expression=old;
   layer.addEventListener("animationend",()=>layer.remove(),{once:true});
   picture.append(layer);
  }
  picture.dataset.expression=kind;
  picture.setAttribute("aria-label",name+" · "+expressionText[kind]);
 });
}
function prepareFaces(){
 const needed=new Set(state.logs.flatMap(messages=>messages.map((_,i)=>expressionFor(messages,i))));
 needed.forEach(loadExpression);
 if(!navigator.connection?.saveData){
  for(const kind of ["wary","sad","angry","shocked","relieved"])loadExpression(kind);
 }
}

function portrait(){
 reactToQuestion(true);
 const p=person();
 $("photo").style.setProperty("--p",active()*25+"%");
 $("photo").classList.remove("cut");void $("photo").offsetWidth;$("photo").classList.add("cut");
 $("index").textContent="SUSPECT "+pad(active()+1);$("name").textContent=p.name;
 $("meta").textContent=p.age+"세  ·  "+p.job;
 $("camera").setAttribute("aria-label","심문 대상 "+p.name);
 updateBeat(p.rate);
}
const ecg=$("ecg");
function useGif(){
 ecg.hidden=true;$("ecgFallback").hidden=false;
}
ecg.addEventListener("error",useGif);
if(ecg.error)useGif();
function updateBeat(rate){
 $("bpm").textContent=rate;
 // One silent loop contains exactly one cardiac cycle.
 ecg.defaultPlaybackRate=rate/60;
 ecg.playbackRate=rate/60;
}
function pulse(){
 const event=state.logs[active()].at(-1);
 const face=expressionFor(state.logs[active()]);
 const stress=event?.break?25:({shocked:19,angry:16,wary:8,sad:6,relieved:-3,neutral:0})[face];
 updateBeat(person().rate+stress+Math.round(Math.random()*4-2));
}
function line(mine,text,seq,at,m=null,intro=false,kind="neutral"){
 const who=mine?"나":person().name;
 const clip=mine&&m?.ev!=null?'<small>'+icon("clip")+evidence()[m.ev].name+'</small>':"";
 const pin=!mine&&!intro&&m?'<button data-do="pin" data-val="'+seq+'" class="pin '+(state.pinned.includes(seq)?"saved":"")+'" title="수사 노트에 고정" aria-label="진술 고정" aria-pressed="'+state.pinned.includes(seq)+'">'+icon("pin")+'</button>':"";
 const reaction=(!mine&&m?.reaction)?'<p class="action">'+esc(m.reaction)+'</p>':"";
 const body=text===null?'<div class="bubble thinking" aria-label="답변 중"><i></i><i></i><i></i></div>':'<div class="bubble">'+clip+esc(text)+pin+'</div>';
 return '<div class="turn '+(mine?"mine":"")+'">'+(mine?"":avatar(active(),kind))+'<div class="utterance"><div class="sender">'+who+'<time class="mono">'+clock(at)+'</time></div>'+body+reaction+'</div></div>';
}
function transcript(scroll=true){
 const c=current(),first="오늘 밤 10시 15분, "+c.site+" "+c.room+"에서 한태석 대표가 숨졌습니다. 몇 가지 묻겠습니다.";
 const at=state.logs[active()][0]?.start??state.elapsed;
 const old=log.scrollTop;
 log.innerHTML='<div class="rule">심문 시작</div>'+line(true,first,0,at,null,true)+line(false,VOICES[active()].intro,0,at,null,true)+
 state.logs[active()].map((m,i)=>line(true,m.q,m.seq,m.at,m)+line(false,thinking?.seq===m.seq?null:m.a,m.seq,m.at,m,false,expressionFor(state.logs[active()],i))+
  (thinking?.seq===m.seq?"":m.found.map(j=>button("proof",icon("case")+"새 증거 · "+evidence()[j].name+icon("chev"),"unlocked",j)).join(""))).join("");
 log.scrollTop=scroll?log.scrollHeight:old;
}
function suggest(){
 choices=prompts(state,active());
 $("prompts").innerHTML=choices.map((p,i)=>button("prompt",(p.ev!==null?icon("clip"):"")+p.title,"",i)).join("");
 $("prompts").scrollLeft=0;
 const ended=!!state.ended;
 $("guide").hidden=ended;$("compose").hidden=ended;$("review").hidden=!ended;
 $("charge").querySelector("span").textContent=ended?"수사 결과":"범인 지목";
 $("submit").disabled=!!thinking;
 document.querySelectorAll("#prompts button").forEach(b=>b.disabled=!!thinking);
}
let starts=IDS.map(()=>null);
function render(){
 starts[active()]??=state.elapsed;
 roster();portrait();suggest();transcript();entry.value=drafts[active()];
}
function finish(){
 if(!thinking)return;
 const m=thinking;clearTimeout(thinkTimer);thinking=null;
 suggest();transcript();pulse();status();

 if(m.found.length)Sound.play("clue");else Sound.play("answer");
}
let thinkTimer;
function send(q,ev=null,forced=null){
 if(thinking||state.ended)return;
 if(!q.trim()){entry.focus();return}
 const m=ask(state,active(),q,ev,forced);if(!m)return;
 m.at=state.elapsed;m.start=starts[active()]??state.elapsed;
 if(matchMedia("(max-width:740px) and (pointer:coarse)").matches)entry.blur();
 thinking=m;entry.value="";drafts[active()]="";Sound.play("send");
 reactToQuestion();save();roster();suggest();transcript();
 thinkTimer=setTimeout(finish,Math.min(980,350+6*m.a.length));
}
function pick(i){
 finish();drafts[active()]=entry.value;state.active=i;render();Sound.play("pick");save();
}
function openPanel(title,html,file=false){
 if(!dialog.open)lastFocus=document.activeElement;
 const close=dialog.querySelector(".modal-head button");
 close.hidden=file;
 $("caseActions").hidden=!file;
 dialog.classList.toggle("brief",file);
 $("modal-title").textContent=title;box.innerHTML=html;
 if(!dialog.open)dialog.showModal();
 box.scrollTop=0;
 (file?$("caseActions").querySelector("button"):close).focus({preventScroll:true});
}
function closePanel(){dialog.close();if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})}
function scene(i){return '<span class="scene" style="--scene:'+i*50+'%"></span>'}
function hero(){return '<div class="panorama">'+scene(state.scene)+'<span class="case-no mono">CASE '+pad(state.series,3)+'</span><strong>'+current().title+'</strong></div>'}
function caseFile(){
 const c=current();
 openPanel("사건 파일",hero()+'<dl><dt>피해자</dt><dd>한태석 · 56세 · 문화재단 대표</dd><dt>사건 시각</dt><dd>'+c.date+' 밤 10시 15분</dd><dt>현장</dt><dd>'+c.site+' '+c.room+'</dd><dt>행사</dt><dd>'+c.event+'</dd></dl><h3>최초 보고</h3><p>'+c.discover+' 행사장에 남은 관계자는 다섯 명. 이 중 한 사람이 한 대표를 살해했다.</p><div class="card amber"><h3>수사 목표</h3><p>다섯 명을 심문해 범인과 범행 동기를 알아내세요. 먼저 두 사람에게 같은 시각의 행적을 물어보세요.</p></div>'+(state.briefed?'<div class="caseLinks">'+button("proofs",icon("case")+"증거함 열기")+button("new","새 사건 선택")+'</div>':""),true);
}
function collection(){
 const prog=progress(state);
 openPanel("증거함 · "+state.unlocked.length+" / 6",'<p class="small">'+(state.ended?"수사를 마쳤습니다. 수집한 증거를 다시 살펴볼 수 있습니다.":"증거를 선택해 "+person().name+"에게 제시하세요. 심문을 이어가면 새로운 자료가 도착합니다.")+'</p>'+
 evidence().map((ev,i)=>{
 const have=state.unlocked.includes(i),fresh=!state.seen.includes(i)&&i>1;
 const content='<span class="boxIcon">'+icon(have?ev.type:"lock")+'</span><div><strong>'+(have?ev.name:"미확보 자료")+'</strong><small>'+(have?ev.line:ev.need)+'</small></div>'+(have?icon("chev"):'<span class="progress">'+prog[i]+' / 2</span>');
 return have?button("proof",content,"item"+(fresh?" fresh":""),i):'<div class="item locked">'+content+'</div>';
 }).join("")+button("file",icon("folder")+"사건 파일"));
}
function proof(i){
 if(!state.unlocked.includes(i))return;
 const ev=evidence()[i];
 if(!state.seen.includes(i)){state.seen.push(i);save()}
 openPanel(ev.name,'<div class="group"><span class="boxIcon">'+icon(ev.type)+'</span><div><div class="mono case-no">EVIDENCE '+pad(i+1)+'</div><small class="small">'+ev.label+' · '+current().site+'</small></div></div><div class="card"><p>'+esc(ev.body)+'</p></div>'+
 (state.ended?"":'<h3>제시할 질문</h3><p>“'+ev.question+'”</p>'+button("present",icon("clip")+person().name+"에게 제시","primary",i))+button("proofs","증거 목록"));
}
function notes(){
 const pinned=state.logs.flatMap((l,i)=>l.filter(m=>state.pinned.includes(m.seq)).map(m=>({m,i}))).sort((a,b)=>b.m.seq-a.m.seq);
 const cards=IDS.map(i=>{
   const f=summarize(state,i);
   const info=f.length?'<dl>'+f.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join("")+'</dl>':'<div class="small">'+(state.logs[i].length?"알리바이와 갈등을 더 확인하세요.":"아직 질문하지 않았습니다.")+'</div>';
   return '<div class="facts">'+button("return",nameOf(i)+" · "+PEOPLE[i].job+icon("chev"),"",i)+info+'</div>';
 }).join("");
 openPanel("수사 노트",'<p class="small">이 브라우저에 자동 저장됩니다. 개인 정보는 입력하지 마세요.</p><h3>내 메모</h3><textarea aria-label="내 메모" id="memo" maxlength="1800" placeholder="서로 다른 진술이나 의심스러운 점을 적어 두세요."></textarea><h3>고정한 진술 · '+pinned.length+'</h3>'+
 (pinned.map(({m,i})=>'<div class="card"><div class="group">'+avatar(i,expressionFor(state.logs[i],state.logs[i].indexOf(m)))+'<strong>'+nameOf(i)+'</strong>'+button("unpin","고정 해제","remove plain",m.seq)+'</div><small>'+esc(m.q)+'</small><p>'+esc(m.a)+'</p></div>').join("")||'<p class="small">대답 옆의 핀을 누르면 여기에 모입니다.</p>')+
 '<h3>진술 대조</h3><p class="small">용의자의 주장을 자동 정리한 내용입니다. 사실 여부는 직접 판단하세요.</p>'+cards);
 $("memo").value=state.memo;$("memo").oninput=()=>{state.memo=$("memo").value;save()};
}
function help(){
 openPanel("게임 방법",'<h3>누가, 왜 죽였을까?</h3><p>관계자 다섯 명 중 한 명이 범인입니다. 단서를 모아 범인과 동기를 모두 맞혀야 사건이 해결됩니다.</p>'+
 '<div class="card"><h3>1. 대화하기</h3><p>용의자를 골라 질문을 입력하거나 추천 질문을 누르세요. 앞선 답에 “그래서요?”라고 되묻거나 다른 용의자의 이름을 짚어도 됩니다. 질문 수에 제한은 없습니다.</p></div>'+
 '<div class="card"><h3>2. 증거 대조하기</h3><p>알리바이, 목격자, 갈등을 여러 사람에게 물으세요. 증거함에서 해제 조건을 확인하고 같은 사람에게 물증을 차례로 제시하세요. 수사 노트에는 진술이 자동 정리됩니다.</p></div>'+
 '<div class="card"><h3>3. 범인 지목하기</h3><p>한 번만 지목할 수 있습니다. 질문과 증거에 따라 표정이 바뀝니다. 불안한 표정이나 높은 심박수만으로 범인을 단정하진 마세요. 무고한 사람에게도 감추고 싶은 일이 있습니다.</p></div>'+
 '<h3>대화와 저장 방식</h3><p class="small">기기에서 작동하는 한국어 질문 분류 AI가 사건 설정과 대화 기록에 맞는 대사를 선택·조합합니다. 한 번에 한 가지씩 물어보세요. 질문을 이해하지 못할 수도 있습니다. 게임 진행은 이 브라우저에만 저장되며 새 사건을 시작하면 초기화됩니다. 등장인물과 사건은 모두 허구입니다. <a href="font-license.txt" target="_blank" rel="noopener">글꼴 이용 조건</a></p>'+button("close","심문실로","primary"));
}
function charge(reset=false){
 if(state.ended){result();return}
 if(reset){accused=null;motive=null}
 openPanel("범인 지목",'<p class="small">범인과 동기를 모두 맞혀야 해결됩니다. 최종 지목은 한 번뿐입니다.</p><h3>누가 한태석을 살해했습니까?</h3><div class="options">'+PEOPLE.map((p,i)=>button("who",avatar(i)+p.name,"pick",i)).join("")+'</div><h3>범행 동기는 무엇입니까?</h3>'+state.order.map(j=>button("why",current().disputes[j][0],"choice",j)).join("")+'<button class="primary" id="finishChoice" data-do="confirm">선택 확인</button>');
 updateCharge();
}
function updateCharge(){
 for(const btn of box.querySelectorAll("[data-do=who],[data-do=why]")){
  const on=(btn.dataset.do==="who"?accused:motive)===Number(btn.dataset.val);
  btn.classList.toggle("chosen",on);btn.setAttribute("aria-pressed",on);
 }
 $("finishChoice").disabled=accused===null||motive===null;
}
function confirmCharge(){
 if(accused===null||motive===null)return;
 openPanel("최종 확인",'<div class="group">'+avatar(accused)+'<strong>'+nameOf(accused)+'</strong></div><p>범행 동기 · '+current().disputes[motive][0]+'</p><div class="card amber"><p>이대로 지목하면 수사가 종료됩니다. 결과는 되돌릴 수 없습니다.</p></div>'+button("finish",icon("target")+"최종 지목","primary")+button("back","선택 수정"));
}
function result(){
 const end=state.ended;if(!end)return;
 const k=state.killer,c=current();
 openPanel("수사 결과",'<h3 class="result '+(end.win?"solved":"")+'">'+(end.win?"사건 해결":end.correct?"동기 추리 실패":"범인 지목 실패")+'</h3><p class="small">질문 '+numberLogs(state)+'회 · 증거 '+state.unlocked.length+'/6 · 수사 시간 '+clock(state.elapsed)+'</p><div class="card"><div class="group">'+avatar(k)+'<div><strong>범인 · '+nameOf(k)+'</strong><small>'+c.disputes[k][0]+'</small></div></div><p class="small">내 지목 · '+nameOf(end.who)+' / '+c.disputes[end.why][0]+'</p></div>'+reasoning(state).map(([t,x])=>'<h3>'+t+'</h3><p>'+x+'</p>').join("")+button("next","다음 사건 시작","primary")+button("close","심문 기록 다시 보기"));
}
function chooseNew(){
 openPanel("새 사건 시작",'<p>다음 수사 현장을 선택하세요. 새 사건을 시작하면 지금까지의 대화와 노트가 지워집니다.</p>'+CASES.map((c,i)=>button("stage",'<span class="miniScene">'+scene(i)+'</span><div><strong>'+c.title+'</strong><small>'+(i===state.scene?"다른 범인으로 다시 수사":c.event)+'</small></div>'+icon("chev"),"item",i)).join("")+button("close","돌아가기"));
}
function restart(scene){
 state=round(state.series+1,state,scene);
 starts=IDS.map(()=>null);drafts=IDS.map(()=>"");thinking=null;accused=motive=null;save();
 render();caseFile();Sound.play("paper");
}
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-do]");if(!b||b.disabled)return;
 const n=Number(b.dataset.val),cmd=b.dataset.do;
 if(cmd!=="sound"&&cmd!=="pin"&&cmd!=="prompt"&&thinking)finish();
 if(["file","proofs","proof","notes","help","charge","new"].includes(cmd))Sound.play("paper");
 switch(cmd){
  case "room":if(dialog.open)closePanel();if(!state.ended)entry.focus();break;
  case "file":caseFile();break;
  case "proceed":
    state.briefed=true;save();closePanel();Sound.play("pick");
    if(!ecg.hidden&&ecg.paused)ecg.play().catch(useGif);
    break;
  case "proofs":collection();break;
  case "proof":proof(n);break;
  case "help":help();break;
  case "notes":notes();break;
  case "close":closePanel();break;
  case "sound":{
   const on=Sound.toggle();b.innerHTML=icon(on?"audio":"mute");b.setAttribute("aria-pressed",on);
   b.title=on?"소리 끄기":"소리 켜기";b.setAttribute("aria-label",b.title);
   toast(on?"배경음과 효과음 켜짐":"소리 꺼짐");break;
  }
  case "select":pick(n);break;
  case "return":closePanel();pick(n);break;
  case "prompt":{const p=choices[n];send(p.title,p.ev,p.tag);break}
  case "present":closePanel();send(evidence()[n].question,n);break;
  case "pin":
  case "unpin":{
   const seen=state.pinned.includes(n);
   state.pinned=seen?state.pinned.filter(j=>j!==n):[...state.pinned,n];save();Sound.play("paper");
   if(cmd==="pin"){b.classList.toggle("saved",!seen);b.setAttribute("aria-pressed",!seen);toast(seen?"고정 해제됨":"수사 노트에 진술을 고정했습니다.")}
   else{const pos=box.scrollTop;notes();box.scrollTop=pos;transcript(false)}
   break;
  }
  case "charge":charge(true);break;
  case "who":accused=n;updateCharge();break;
  case "why":motive=n;updateCharge();break;
  case "confirm":confirmCharge();break;
  case "back":charge();break;
  case "finish":
   if(state.ended||accused===null||motive===null)return;
   state.ended=grade(state,accused,motive);save();render();Sound.play(state.ended.win?"success":"failure");result();break;
  case "new":chooseNew();break;
  case "stage":
   openPanel("새 사건 확인",'<p><strong>'+CASES[n].title+'</strong> 수사를 시작하면 현재 진행 기록이 초기화됩니다.</p>'+button("reset","새 사건 시작","primary",n)+button("new","취소"));break;
  case "next":restart(null);break;
  case "reset":restart(n);break;
 }
});
dialog.addEventListener("cancel",e=>{if(!state.briefed)e.preventDefault()});
dialog.addEventListener("click",e=>{
 if(!state.briefed||e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();
});
$("compose").addEventListener("submit",e=>{e.preventDefault();send(entry.value)});
setInterval(()=>{
 if(document.hidden||state.ended||!state.briefed)return;
 state.elapsed++;$("timer").textContent=clock(state.elapsed);
 if(state.elapsed%3===0)pulse();
 if(state.elapsed%20===0&&state.step)save();
},1000);
window.addEventListener("pagehide",save);
document.addEventListener("visibilitychange",()=>{if(document.hidden)save()});
render();save();
if(!state.briefed)caseFile();
if(!ecg.hidden)ecg.play().catch(useGif);
prepareFaces();
document.fonts.ready.then(()=>{log.scrollTop=log.scrollHeight});
