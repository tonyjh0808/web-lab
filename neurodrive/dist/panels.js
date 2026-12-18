"use strict";
const safe=t=>String(t).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const button=(act,text,kind="",v="")=>'<button class="btn '+kind+'" data-action="'+act+'" data-value="'+v+'">'+text+'</button>';
const actions=(html)=>'<div class="actions">'+html+'</div>';
const endPanel=()=>actions(button("close","확인","primary"));
let watch,drawState,logList=[],selectedLog=0,batch=null;
function clean(){
 watch?.disconnect();watch=null;if(batch?.running)batch.running=false;
}
function openPanel(title,html,wide=false){
 clean();dialog.classList.toggle("wide",wide);
 $("panelTitle").textContent=title;content.innerHTML=html;
 if(!dialog.open)dialog.showModal();
 content.scrollTop=0;
 dialog.querySelector(".quiet").focus({preventScroll:true});
}
function closePanel(){clean();dialog.close();then=performance.now()}
dialog.addEventListener("cancel",()=>{clean();then=performance.now()});
dialog.addEventListener("click",e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()
});
function watchChart(fn){
 watch?.disconnect();watch=new ResizeObserver(fn);watch.observe(content);fn();
}
function trackList(){
 openPanel("트랙 선택",courses.map((item,i)=>{
  const t=new Drive.Track(item);
  const d=t.path.filter((_,i)=>i%5===0).map(p=>Math.round(p.x)+","+Math.round(p.y)).join(" ");
  return '<button data-action="choose" data-value="'+i+'" class="courseRow '+(item===course?'chosen':'')+'"><svg viewBox="-20 -20 1040 690" aria-hidden="true"><polygon points="'+d+'" fill="none" stroke="currentColor" stroke-width="42" stroke-linejoin="round"/></svg><span>'+safe(item.name)+'<small>'+(['초급','중급','고급'][i]||"직접 만든 트랙")+' · '+Math.round(.2*t.length)+' m</small></span>'+(item===course?ico('tick'):ico("arrow"))+'</button>'
 }).join("")+'<p class="hint">트랙을 바꾸면 같은 시드와 돌연변이율로 새 실험이 시작됩니다. 끝낸 세대의 기록은 이 브라우저에 남습니다.</p>'+actions(button('editor',ico('add')+"트랙 만들기","primary")));
}
function showHelp(){
 openPanel("사용 방법",'<h3>초록색 차를 따라가 보세요</h3><p>자동차 100대가 같은 위치에서 출발합니다. 서로 충돌하지 않아 주행이 겹칠 수 있습니다. 현재 달리는 차 중 가장 멀리 간 차가 연두색입니다. 선두가 바뀌면 센서와 신경망도 따라 바뀝니다.</p><h3>한 세대가 끝나는 순간</h3><p>벽에 닿거나 후진·정체·시간 초과가 발생하면 해당 차의 주행이 끝납니다. 한 바퀴를 돌면 완주입니다. 모든 차량의 주행이 끝나면 다음 세대로 넘어갑니다.</p><h3>직접 조작하기</h3><p>배속을 높이면 같은 계산을 더 빨리 진행합니다. <strong>돌연변이율</strong>은 다음 세대부터 적용됩니다. 초기화 버튼으로 시작 시드와 돌연변이율을 지정할 수 있습니다.</p><div class="notice"><p><strong>실험 기록</strong>에서 CSV를 받거나 돌연변이율 세 가지를 비교해 보세요. 메뉴를 보는 동안 주행은 잠시 멈춥니다.</p></div><p class="hint">설정 창을 닫으려면 Esc, 트랙 확대 중에도 Esc를 누르면 됩니다. 속도와 길이는 화면 좌표 한 단위를 0.2m로 환산한 값입니다.</p>'+endPanel());
}
function learn(){
 openPanel("학습 원리",'<h3>1. 거리를 재고 방향을 정합니다</h3><p>각 자동차가 일곱 방향으로 트랙 가장자리까지의 거리를 잽니다. 각 거리를 최대 감지 거리 34m로, 속도는 최고 속도 154.8km/h로 나눕니다. 이 여덟 값이 신경망의 입력입니다.</p><div class="notice"><p><strong>입력 8개 → 은닉 뉴런 6개 → 출력 2개</strong><br>뉴런은 입력에 가중치를 곱해 더하고 편향을 더한 뒤 tanh 함수로 값을 −1과 1 사이로 변환합니다. 두 출력이 조향과 가속·제동을 정합니다.</p></div><h3>2. 한 바퀴를 얼마나 돌았는지 평가합니다</h3><p>출발점부터 트랙 중심선을 따라 전진한 최대 거리를 전체 길이로 나눈 값이 주행률입니다. 완주하면 시간에 따른 가산점이 붙습니다. 주행률을 0~1로 나타냈을 때 가산점은 0.2 ÷ (1 + 완주 시간(초))입니다.</p><h3>3. 잘 달리는 신경망을 물려줍니다</h3><p>성적이 좋은 5대의 신경망은 그대로 남깁니다. 나머지 95대는 상위 15대에서 뽑은 부모의 신경망을 복제하거나 두 부모의 값을 섞어 만듭니다. 그 뒤 가중치와 편향 68개에 각각 돌연변이 확률을 적용합니다.</p><h3>4. 진화가 일어나는지 비교합니다</h3><p>변이가 적으면 이미 잘하던 주행을 유지하기 쉽고, 크면 다양한 경로를 시도할 수 있습니다. 돌연변이율이 0%여도 부모의 값을 섞는 교차는 일어납니다. 첫 완주와 평균 주행률이 같은 조건에서 가장 좋은지 비교해 보세요.</p><p class="hint">이 실험은 가상의 평면 트랙에 맞춘 신경진화 모형입니다. 실제 도로의 차량 간 상호작용이나 날씨는 다루지 않습니다.</p>'+actions(button("network","신경망 보기")+button("compare","비교 실험","primary")),true)
}
function network(){
 const v=sim.leader;
 openPanel("선두 차량 #"+pad(v.id)+"의 신경망",'<div class="row"><strong>'+sim.gen+'세대 · '+Math.round(v.speed*.72)+' km/h</strong><span class="live off">정지 화면</span></div><div class="diagramBox"><div class="networkKey"><span><i>●</i> 양수</span><span><i>●</i> 음수</span></div><canvas class="networkBig" id="bigNet"></canvas><div class="layerLabels"><span>센서와 속도</span><span>은닉층</span><span>제어 신호</span></div></div><p>원의 밝기는 값의 크기, 선의 밝기는 가중치와 입력값을 곱한 결과의 크기를 나타냅니다. 각도는 정면이 0°이며 음수는 왼쪽입니다.</p><p class="hint">조향은 양수일 때 오른쪽, 음수일 때 왼쪽입니다. 가속은 양수일 때 힘을 더하고 음수일 때 줄입니다. 편향은 그림에서 생략했습니다.</p>'+actions(button("learn","학습 원리")+button("close","주행 화면으로","primary")),true);
 watchChart(()=>plotNet($("bigNet"),v,content.clientWidth>493));
}
function resetForm(){
 openPanel("실험 초기화",'<p><strong>'+safe(course.name)+'</strong>에서 100대가 다시 출발합니다. 완료된 세대의 기록은 실험 기록에서 볼 수 있습니다.</p><div class="inputs"><label>시드<input id="seed" type="number" min="0" max="999999" value="'+sim.seed+'"></label><label>돌연변이율 (%)<input id="newMutation" type="number" min="0" max="100" value="'+Math.round(100*sim.mutation)+'"></label></div><p class="hint">시드가 같으면 같은 초기 신경망 100개로 시작합니다. 같은 트랙에서 다른 조건은 유지하고 돌연변이율만 바꿔 보세요.</p><p class="error" id="err" role="status"></p>'+actions(button("close","취소")+button("restart","새 실험 시작","primary")))
}
function csv(name,rows){
 const encode=x=>'"'+String(x??"").replaceAll('"','""')+'"';
 const lines=rows.map(row=>row.map(encode).join(",")).join("\r\n");
 const url=URL.createObjectURL(new Blob(["\uFEFF",lines],{type:"text/csv;charset=utf-8"}));
 const link=document.createElement("a");link.href=url;link.download=name+".csv";
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function table(head,rows){
 return '<div class="scroll"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>'
}
function switches(comp){return '<div class="switch"><button data-action="logs" aria-pressed="'+!comp+'">세대별 기록</button><button data-action="compare" aria-pressed="'+comp+'">돌연변이율 비교</button></div>'}
function logs(which=0){
 logList=[snapshot(),...read(storeKey).filter(a=>a.stamp!==stamp).slice(0,5)];
 selectedLog=which;const s=logList[which],rows=s.rows;
 const options=logList.map((l,i)=>'<option value="'+i+'" '+(which===i?'selected':'')+'>'+(i?new Date(l.started).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})+" · ":"현재 · ")+safe(l.name)+" · 시드 "+l.seed+'</option>').join("");
 let html=switches(false)+'<div class="filebar"><select id="chooseLog" aria-label="실험 선택">'+options+'</select><button class="btn" data-action="download" '+(!rows.length?'disabled':'')+'>'+ico("download")+'CSV 저장</button></div>';
 if(rows.length){
  const win=rows.find(r=>r.finished),take=rows.slice(-100);
  html+='<p class="hint">완료한 세대 '+rows.length+'개 · '+(win?'첫 완주 '+win.gen+'세대':'완주 기록 없음')+' · 시작 돌연변이율 '+Math.round(s.initial*100)+'%</p><div class="diagramBox"><div class="legend"><span>최고</span><span>평균</span></div><canvas class="graphBig" id="bigGraph"></canvas><p class="hint">가로축은 세대, 세로축은 주행률입니다. 최근 100세대까지 표시합니다.</p></div>';
  html+=table(["세대","돌연변이율","최고","평균","완주","최단 랩"],take.slice().reverse().map(r=>[r.gen,r.inherited==null?"초기":Math.round(r.inherited*100)+"%",fmt(r.best),fmt(r.avg),r.finished+"대",r.time?lap(r.time):"—"]));
 }else html+='<div class="notice"><p>첫 세대가 아직 주행 중입니다. 100대의 주행이 모두 끝나면 기록이 추가됩니다.</p></div>';
 html+='<p class="hint">이 브라우저에 현재 실험과 이전 실험 최대 5개를 저장합니다. CSV에는 실험별 최근 5,000세대까지 담깁니다. 새로고침하면 새 실험이 시작됩니다.</p>';
 openPanel("실험 기록",html+endPanel(),true);
 $("chooseLog").onchange=e=>logs(+e.target.value);
 if(rows.length)watchChart(()=>plotChart($("bigGraph"),rows.slice(-100)));
}
function downloadLog(){
 const s=logList[selectedLog];
 csv("neurodrive-"+s.seed+"-"+s.started,[["트랙","시드","세대","적용 돌연변이율(%)","다음 세대 돌연변이율(%)","최고 주행률(%)","평균 주행률(%)","완주 차량(대)","최단 랩(초)"],...s.rows.map(r=>[s.name,s.seed,r.gen,r.inherited==null?"초기":Math.round(r.inherited*100),Math.round(r.mutation*100),(r.best*100).toFixed(4),(r.avg*100).toFixed(4),r.finished,r.time?.toFixed(3)])])
}
function panelAction(a,val){
 switch(a){
 case "close":closePanel();break;
 case "course":trackList();break;
 case "choose":closePanel();if(course!==courses[+val])startSession(courses[+val],sim.seed,sim.mutation);break;
 case "learn":learn();break;
 case "network":network();break;
 case "help":showHelp();break;
 case "reset":resetForm();break;
 case "restart":{
   if(!["seed","newMutation"].every(k=>$(k).value!==""&&$(k).checkValidity())){$("err").textContent="시드는 0~999999, 돌연변이율은 0~100 사이의 정수로 입력하세요.";break}
   const seed=+$("seed").value,mut=+$("newMutation").value/100;
   closePanel();startSession(course,seed,mut);break;
 }
 case "logs":logs();break;
 case "download":downloadLog();break;
 case "compare":compare();break;
 case "batch":runBatch();break;
 case "csvBatch":batchCsv();break;
 case "editor":editor();break;
 case "clear":case "undo":case "sample":case "use":editAction(a);break;
 }
}
