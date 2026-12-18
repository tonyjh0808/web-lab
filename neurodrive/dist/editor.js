"use strict";
function editor(){
 openPanel("트랙 만들기",'<p>빈 곳을 눌러 달릴 순서대로 점을 찍으세요. 첫 점이 출발선입니다. 점을 끌어서 조정할 수 있고, 끝점은 자동으로 연결됩니다.</p><div class="inputs"><label>트랙 이름<input id="customName" maxlength="14" value="내 트랙 '+(courses.length-2)+'"></label><label>도로 폭<select id="width"><option value="60">좁게</option><option value="76" selected>보통</option><option value="90">넓게</option></select></label></div><canvas id="draft" aria-label="내 트랙 그리기"></canvas><p class="hint" id="drawInfo" role="status"></p><div class="actions"><div class="editButtons push">'+button("sample","예시 불러오기")+button("undo",ico("back")+"실행 취소")+button("clear","지우기")+'</div>'+button("use","저장 후 주행","primary")+'</div>',true);
 drawState={points:[],undo:[],target:null};
 const el=$("draft"),state=drawState;
 function coords(e){
  const r=el.getBoundingClientRect();return [Math.max(0,Math.min(1000,Math.round(1000*(e.clientX-r.left)/r.width))),Math.max(0,Math.min(650,Math.round(650*(e.clientY-r.top)/r.height)))];
 }
 el.onpointerdown=e=>{
  if(e.button!==0||state.target!==null)return;
  const pos=coords(e),idx=state.points.findIndex(p=>Math.hypot(p[0]-pos[0],p[1]-pos[1])<Math.max(16,12000/el.clientWidth));
  if(idx===-1&&state.points.length>=100)return;
  rememberDraft();el.setPointerCapture(e.pointerId);state.target=idx<0?state.points.push(pos)-1:idx;
  drawDraft();
 };
 el.onpointermove=e=>{if(state.target!==null&&el.hasPointerCapture(e.pointerId)){state.points[state.target]=coords(e);drawDraft()}};
 el.onlostpointercapture=el.onpointerup=el.onpointercancel=()=>{state.target=null};
 $("width").onchange=drawDraft;
 watchChart(drawDraft);
}
function rememberDraft(){drawState.undo.push(drawState.points.slice());if(drawState.undo.length>100)drawState.undo.shift()}
function draftCourse(){return {name:$("customName").value.trim(),width:+$("width").value,points:drawState.points}}
function drawDraft(){
 if(!$("draft"))return;
 const item=draftCourse(),pts=item.points,err=Drive.validate(item);
 const {c,w,h}=setCanvas($("draft"));
 c.scale(w/1000,h/650);
 c.strokeStyle="#283239";c.lineWidth=1;
 for(let i=0;i<=1000;i+=50){c.beginPath();c.moveTo(i,0);c.lineTo(i,650);c.moveTo(0,i);c.lineTo(1000,i);c.stroke()}
 c.lineJoin="round";c.lineCap="round";
 const points=err?pts:new Drive.Track(item).path.map(p=>[p.x,p.y]);
 c.beginPath();for(const p of points)c.lineTo(...p);
 if(pts.length>2)c.closePath();c.lineWidth=item.width;
 c.strokeStyle=err?"#53403b":"#3a474e";c.stroke();c.strokeStyle=err?"#ffa874":"#b9fc50";c.lineWidth=3;c.setLineDash([12,8]);c.stroke();c.setLineDash([]);
 pts.forEach(([x,y],i)=>{
  c.beginPath();c.fillStyle=i?"#f0f4f6":"#bdff4c";c.arc(x,y,Math.max(11,5200/w),0,Math.PI*2);c.fill();
  c.strokeStyle="#121516";c.lineWidth=3;c.stroke();
  if(i<2){c.fillStyle="#fff";c.textAlign="center";c.font="700 23px Pit,sans-serif";c.fillText(i?"2":"출발",x,y-24)}
 });
 $("drawInfo").textContent=err||"점 "+pts.length+"개 · 주행할 수 있는 트랙입니다.";
 $("drawInfo").classList.toggle("error",!!err&&pts.length>3);
 content.querySelector('[data-action="use"]').disabled=!!err;
 content.querySelector('[data-action="undo"]').disabled=!drawState.undo.length;
}
function editAction(a){
 if(a==="use"){
  const item=draftCourse();
  if(Drive.validate(item))return;
  if(!item.name||/^[=+@-]/.test(item.name)||courses.some(c=>c.name===item.name)){
   $("drawInfo").textContent="중복되지 않는 이름을 한글, 영문, 숫자 등으로 입력하세요.";$("customName").focus();return;
  }
  courses.push(item);write(courseKey,courses.slice(3));closePanel();startSession(item,sim.seed,sim.mutation);return;
 }
 if(a==="undo")drawState.points=drawState.undo.pop()||[];
 else{
  rememberDraft();
  drawState.points=a==="clear"?[]:[[256,520],[554,536],[806,497],[880,305],[788,118],[570,153],[382,263],[195,205],[115,369]];
 }
 drawDraft()
}
