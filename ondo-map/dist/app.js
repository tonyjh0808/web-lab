"use strict";
let waiting=true,lastTry=0,singleRequest,noticeTimer,updateTimer;
const panel=$("detail"),query=$("query"),results=$("results");
const metropolitan=["서울","인천","대구","대전","부산","울산","세종"];
const label=p=>p.i<1000&&metropolitan.includes(p.name)?p.region:p.name;
const metricName=()=>metric===TEMP?"기온":"체감온도";
function notice(message,ms=3300){
  clearTimeout(noticeTimer);
  $("notice").textContent=message;$("notice").hidden=false;
  if(ms)noticeTimer=setTimeout(()=>$("notice").hidden=true,ms);
}
function forecast(row){
  const series=[0,2,4,6,8,10].map(k=>({
    t:k?row.hourly[metric][k]:row.current[metric],
    hour:k?parseInt(row.hourly.time[k].slice(11,13),10)+"시":"지금"
  }));
  if(!series.every(p=>Number.isFinite(p.t)))return "예보 자료 없음";
  const nums=series.map(p=>p.t),min=Math.min(...nums),max=Math.max(...nums);
  const line=series.map((p,i)=>({x:18+i*46,y:28+38*(max-p.t)/Math.max(2,max-min),...p}));
  let d="M"+line[0].x+" "+line[0].y;
  for(const [i,p] of line.entries()){
    if(!i)continue;
    const prev=line[i-1],m=(p.x+prev.x)/2;
    d+=" C"+m+" "+prev.y+" "+m+" "+p.y+" "+p.x+" "+p.y;
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+line.map(p=>p.hour+" "+p.t.toFixed(1)+"도").join(", ")+'" viewBox="0 0 266 108">'+
  '<defs><linearGradient id="under" x2="0" y2="1"><stop stop-color="#3abaff" stop-opacity=".32"/><stop offset="1" stop-color="#3abaff" stop-opacity="0"/></linearGradient></defs>'+
  '<path d="'+d+' V87H18Z" fill="url(#under)"/><path fill="none" d="'+d+'" stroke="#55ccff" stroke-width="2.3" stroke-linecap="round"/>'+
  line.map(({x,y,t,hour},i)=>'<g text-anchor="middle"><text x="'+x+'" y="'+(y-12)+'">'+(+t.toFixed(0))+'°</text>'+
    '<circle cx="'+x+'" cy="'+y+'" r="'+(i?3:4)+'" fill="'+(i?'#162939':'#61d8ff')+'" stroke="#68daff" stroke-width="2"/>'+
    '<text class="t '+(i?'':'now')+'" x="'+x+'" y="101">'+hour+'</text></g>').join("")+"</svg>";
}
function detail(place,error=false){
  if(!place)return;
  const row=place.data,c=row?.current,other=metric===TEMP?FEEL:TEMP;
  const [name,img]=c?symbol(c.weather_code,c.is_day):[error?"자료 없음":"불러오는 중",""];
  $("city").textContent=label(place);
  $("value").textContent=c?c[metric].toFixed(1):"–";
  $("sky").textContent=name;
  $("weatherIcon").innerHTML=img;
  $("otherLabel").textContent=other===TEMP?"기온":"체감";
  $("other").textContent=c?c[other].toFixed(1)+"°":"–";
  $("humidityVal").textContent=Number.isFinite(c?.relative_humidity_2m)?c.relative_humidity_2m+"%":"–";
  $("windVal").innerHTML=Number.isFinite(c?.wind_speed_10m)?c.wind_speed_10m.toFixed(1)+"<small> m/s</small>":"–";
  $("chartTitle").textContent="시간별 "+metricName();
  $("chart").innerHTML=c?forecast(row):"";
}
function stamp(){
  const row=cities[0].data;
  if(!row&&!waiting)$("stamp").textContent="연결 실패";
  else if(row){
    const t=row.current.time,stale=age(row)>PERIOD+120000;
    $("stamp").textContent=(stale?"이전 자료 · ":t.slice(5,7)+"월 "+t.slice(8,10)+"일 ")+t.slice(11,16)+" 기준";
  }
  document.querySelector(".status").classList.toggle("stale",!row||age(row)>PERIOD+120000);
}
function useRows(data){
  cities.forEach((p,i)=>p.data=data[i]);
  ready=true;
  for(const p of districts)if(p.data && p.data.current.time!==data[0].current.time)p.data=null;
  generateField();scheduleDraw();stamp();detail(selected);
}
async function districtWeather(p){
  if(p.data && age(p.data)<PERIOD)return;
  singleRequest?.abort();
  const ctl=singleRequest=new AbortController();
  try{
    const [row]=await timedLoad([p],ctl);
    if(selected!==p)return;
    p.data=row;detail(p);generateField();scheduleDraw();
  }catch{
    if(selected===p && ctl===singleRequest){
      detail(p,true);notice("이 지역 기온을 불러오지 못했습니다. 다시 선택해 주세요.");
    }
  }
}
function queueRefresh(delay){
  clearTimeout(updateTimer);
  updateTimer=setTimeout(()=>{if(!document.hidden)refresh()},delay??(PERIOD-Date.now()%PERIOD+12000));
}
async function refresh(manual=false,first=false){
  if(!first && waiting)return;
  if(manual && ready && age(cities[0].data)<PERIOD && (!selected || selected.data)){
    notice("최신 자료입니다. 15분마다 갱신됩니다.");return;
  }
  if(!first && Date.now()-lastTry<12000){notice("잠시 후 다시 시도해 주세요.");return}
  waiting=true;lastTry=Date.now();
  $("update").classList.add("spin");$("update").disabled=true;
  if(!ready)$("stamp").textContent="불러오는 중";
  try{
    const data=first?await firstRead:await timedLoad(cities);
    if(!data)throw Error("unavailable");
    $("notice").hidden=true;
    writeLocal(data);useRows(data);
    if(selected?.i>=1000)districtWeather(selected);
    if(manual)notice("기온 정보를 새로 불러왔습니다.");
    queueRefresh();
  }catch{
    if(ready && age(cities[0].data)>=3600000){
      cities.forEach(p=>p.data=null);districts.forEach(p=>p.data=null);
      ready=false;field=null;$("ticks").innerHTML="";$("range").textContent="";
      scheduleDraw();
    }
    detail(selected,true);
    notice(ready?"갱신 실패 · 마지막 자료를 표시합니다.":"기상 자료 연결 실패 · 새로고침으로 다시 시도하세요.",ready?6000:0);
    queueRefresh(120000);
  }finally{
    waiting=false;$("update").disabled=false;$("update").classList.remove("spin");stamp();
  }
}
function setMetric(m){
  if(metric===m)return;
  metric=m;
  $("actual").setAttribute("aria-pressed",m===TEMP);
  $("apparent").setAttribute("aria-pressed",m===FEEL);
  $("unit").textContent=metricName()+" (°C)";
  detail(selected);generateField();scheduleDraw();
}
function expand(isOpen){
  panel.classList.toggle("expanded",isOpen);
  $("expandCard").setAttribute("aria-expanded",isOpen);
  $("expandCard").setAttribute("aria-label",isOpen?"상세 날씨 접기":"상세 날씨 펼치기");
}
function selectPlace(place,focus){
  const previous=selected;
  if(singleRequest)singleRequest.abort();
  selected=place;
  if(place.i>=1000 && age(place.data)>=PERIOD)place.data=null;
  panel.hidden=false;detail(place);
  if(place.i>=1000)districtWeather(place);
  if(place.i>=1000 || previous?.i>=1000)generateField();
  if(focus){expand(false);fly({x:place.x,y:place.y,z:Math.max(2.3,view.z,place.i>=1000?4.4:1)})}
  else if(compact)expand(false);
  const nearPanel=!compact && sx(place.x)<panel.offsetLeft+panel.offsetWidth+60 && sy(place.y)<panel.offsetTop+panel.offsetHeight+60;
  if(!focus && (nearPanel||sy(place.y)<(phone?115:60)||sx(place.x)<65||sx(place.x)>w-65||sy(place.y)>h-(phone?145:30)))fly({x:place.x,y:place.y,z:view.z});
  scheduleDraw();
}
$("actual").onclick=()=>setMetric(TEMP);
$("apparent").onclick=()=>setMetric(FEEL);
$("update").onclick=()=>refresh(true);
$("about").onclick=$("sources").onclick=()=>$("infoBox").showModal();
$("infoBox").onclick=e=>{
  if(e.target===$("infoBox")){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}};
$("expandCard").onclick=()=>expand(!panel.classList.contains("expanded"));
$("closeCard").onclick=()=>{const extra=selected?.i>=1000;selected=null;panel.hidden=true;if(extra)generateField();scheduleDraw()};
panel.addEventListener("click",e=>{if(compact && !e.target.closest("button") && !e.target.closest("#more"))expand(!panel.classList.contains("expanded"))});
$("locate").onclick=()=>{
  if(!navigator.geolocation){notice("이 브라우저에서는 위치를 확인할 수 없습니다.");return}
  $("locate").disabled=true;
  navigator.geolocation.getCurrentPosition(({coords:{latitude:lat,longitude:lon}})=>{
    $("locate").disabled=false;
    const p=project({lat,lon});
    const region=hit(sx(p.x),sy(p.y));
    if(region){selectPlace(region,true);notice(region.name+" 대표 지점의 날씨입니다.");return}
    const dist=c=>Math.hypot(c.x-p.x,c.y-p.y);
    const near=cities.reduce((a,b)=>dist(a)<dist(b)?a:b);
    if(dist(near)>50)notice("대한민국 내 위치만 지원합니다.");
    else{selectPlace(near,true);notice("가까운 "+near.name+" 지점의 날씨입니다.")}
  },()=>{$("locate").disabled=false;notice("위치를 확인할 수 없습니다. 지역을 검색해 주세요.")},{timeout:8500,maximumAge:120000});
};
const clean=str=>str.replace(/\s/g,"");
const simple=s=>s.replace(/특별자치도|특별자치시|광역시|특별시/g,"").replace(/시$|군$/,"");
const aliases={"전남광주통합특별시":"전남","전라남도":"전남","경상북도":"경북","경상남도":"경남","충청북도":"충북","충청남도":"충남","제주특별자치도":"제주","전북특별자치도":"전북","강원특별자치도":"강원","경기도":"경기"};
const findList=[...cities,...districts];
function match(p,q){
  const n=clean(p.name),full=clean(label(p)),r=p.region,short=aliases[r]||simple(r);
  if(n===q || full===q || simple(n)===q)return 0;
  if(n.includes("시") && (n.split("시")[0]===q || n.split("시")[0]+"시"===q))return 1;
  if(short+n===q||r+n===q)return 1;
  if(n.startsWith(q))return 2;
  if(n.includes(q))return 3;
  if((r+n).includes(q)||(short+n).includes(q)||full.includes(q))return 4;
  return 5;
}
let found=[],focusIndex=0;
function showResults(){
  const q=clean(query.value);
  found=q?findList.map(p=>({p,k:match(p,q)})).filter(f=>f.k<5).sort((a,b)=>a.k-b.k).map(f=>f.p).filter((p,i,a)=>a.findIndex(o=>o.region===p.region&&simple(o.name)===simple(p.name))===i):cities.slice(0,8);
  focusIndex=0;
  results.innerHTML=found.length?found.map((p,i)=>'<button tabindex="-1" role="option" id="item'+i+'" aria-selected="'+(i===0)+'" data-index="'+i+'"><svg class="icon"><use href="#pin"/></svg>'+p.name+'<small>'+p.region+'</small></button>').join(""):'<p>일치하는 지역이 없습니다.</p>';
  results.hidden=false;results.scrollTop=0;query.setAttribute("aria-expanded",true);
  if(found.length)query.setAttribute("aria-activedescendant","item0");
  else query.removeAttribute("aria-activedescendant");
}
function hideResults(){
  results.hidden=true;query.setAttribute("aria-expanded",false);query.removeAttribute("aria-activedescendant");
}
function pickResult(idx){
  if(!found[idx])return;
  query.value="";query.blur();hideResults();selectPlace(found[idx],true);
}
query.addEventListener("focus",showResults);
query.addEventListener("input",showResults);
query.addEventListener("blur",()=>setTimeout(()=>{if(!document.activeElement.closest(".searchbox"))hideResults()},120));
results.onmousedown=e=>e.preventDefault();
results.onclick=e=>{const a=e.target.closest("[data-index]");if(a)pickResult(+a.dataset.index)};
query.addEventListener("keydown",e=>{
  if(e.isComposing)return;
  if(e.key==="Enter"){e.preventDefault();pickResult(focusIndex)}
  if(e.key==="Escape"){query.value="";query.blur();hideResults()}
  if(["ArrowDown","ArrowUp"].includes(e.key) && found.length){
    e.preventDefault();$("item"+focusIndex).setAttribute("aria-selected","false");
    focusIndex=(focusIndex+(e.key==="ArrowDown"?1:-1)+found.length)%found.length;
    const el=$("item"+focusIndex);
    el.setAttribute("aria-selected","true");el.scrollIntoView({block:"nearest"});
    query.setAttribute("aria-activedescendant",el.id);
  }
});
document.addEventListener("pointerdown",e=>{if(!e.target.closest(".searchbox"))hideResults()});
document.addEventListener("keydown",e=>{
  if(e.key==="/" && !e.ctrlKey && !e.metaKey && document.activeElement!==query && !$("infoBox").open){e.preventDefault();query.focus()}
  if(e.key==="Escape" && !results.hidden)hideResults();
});
document.addEventListener("visibilitychange",()=>{
  if(!document.hidden && !waiting){
    if(!ready || age(cities[0].data)>=PERIOD)refresh();
    else queueRefresh();
  }
});
window.addEventListener("online",()=>{if(!waiting&&!ready)refresh()});
if(cached)useRows(cached);
refresh(false,true);
