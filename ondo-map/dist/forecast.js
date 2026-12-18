"use strict";
const $ = id => document.getElementById(id);
const cities = CITIES.map(([name,lat,lon,region],i)=>({name,lat,lon,region,i}));
const TEMP = "temperature_2m", FEEL = "apparent_temperature", PERIOD = 900000;
const timeslot = () => Math.floor(Date.now()/PERIOD);
function age(row) {return Date.now() - Date.parse(row?.current?.time+"+09:00")}
function valid(row) {
  return [TEMP, FEEL].every(k=>Number.isFinite(row?.current?.[k])) &&
    Number.isFinite(age(row)) && age(row)>-120000 && row?.hourly?.time?.length>=11;
}
const key="ondokr-v1-95";
function readLocal(){
  try{
    const data=JSON.parse(localStorage.getItem(key));
    if(data?.length===cities.length && data.every(valid) && age(data[0])<3600000) return data;
  }catch{}
}
function writeLocal(rows){try{localStorage.setItem(key,JSON.stringify(rows))}catch{}}
async function loadWeather(places,signal) {
  const query="latitude="+places.map(p=>p.lat).join(",")+"&longitude="+places.map(p=>p.lon).join(",")+
    "&current=temperature_2m,apparent_temperature,wind_speed_10m,relative_humidity_2m,weather_code,is_day"+
    "&hourly=temperature_2m,apparent_temperature,weather_code,is_day&forecast_hours=12&timezone=Asia%2FSeoul&wind_speed_unit=ms";
  const res=await fetch("https://api.open-meteo.com/v1/forecast?"+query,{signal,referrerPolicy:"no-referrer",cache:"no-store"});
  if(!res.ok) throw Error(String(res.status));
  const raw=await res.json(), rows=Array.isArray(raw)?raw:[raw];
  if(rows.length!==places.length || !rows.every(valid) || rows.some(r=>r.current.time!==rows[0].current.time) || age(rows[0])>3600000) throw Error("bad reading");
  return rows;
}
async function timedLoad(places,ctl=new AbortController()){
  const timer=setTimeout(()=>ctl.abort(),12500);
  try{return await loadWeather(places,ctl.signal)}finally{clearTimeout(timer)}
}
let cached=readLocal();
let firstRead=cacheIsFresh(cached)?Promise.resolve(cached):timedLoad(cities).catch(()=>null);
function cacheIsFresh(data){return data && age(data[0])<PERIOD}
function symbol(code,day){
  const snow=(code>=71 && code<=77)||code===85||code===86;
  const storm=code>=95, fog=code===45||code===48, wet=code>=51 && !snow;
  const name=storm?"뇌우":snow?"눈":fog?"안개":wet?(code<=57?"이슬비":code>=80?"소나기":"비"):
    ["맑음","대체로 맑음","구름 조금","흐림"][code]||"";
  const cloud=code!==0, mostly=code===1;
  const sun=day?
    '<g stroke="#ffbe39" stroke-width="4.8" stroke-linecap="round">'+
    Array.from({length:10},(_,n)=>'<path transform="rotate('+n*36+')" d="M0 -32v-7.5"/>').join("")+
    '</g><circle r="25" fill="url(#sunGrad)" stroke="#ffd25c" stroke-width=".8"/>':
    '<path d="M9 -31A33 33 0 1 0 33 13A30 30 0 0 1 9 -31" fill="url(#moonGrad)"/><path fill="#a5cfff" d="M25-24l3 7 7 3-7 3-3 7-3-7-7-3 7-3ZM43-6l1.5 4.5L49 0l-4.5 1.5L43 6l-1.5-4.5L37 0l4.5-1.5Z"/>';
  const defs='<defs>'+
    '<radialGradient id="sunGrad" cx=".32" cy=".22" r=".78"><stop stop-color="#fff89c"/><stop offset=".47" stop-color="#ffda45"/><stop offset="1" stop-color="#ff9718"/></radialGradient>'+
    '<linearGradient id="moonGrad" x2=".9" y2="1"><stop stop-color="#ffefae"/><stop offset="1" stop-color="#ffbe5c"/></linearGradient>'+
    '<linearGradient id="cloudGrad" x2=".2" y2="1"><stop stop-color="#fff"/><stop offset=".47" stop-color="#e4f3ff"/><stop offset="1" stop-color="#91bde8"/></linearGradient>'+
    '<linearGradient id="darkGrad" x2=".2" y2="1"><stop stop-color="#c1d6f3"/><stop offset="1" stop-color="#6887b7"/></linearGradient></defs>';
  const mass='<path d="M-32 19a16.2 16.2 0 0 1 1-32.4 24.5 24.5 0 0 1 46-3.9A19 19 0 1 1 27 19Z"/>';
  let body="";
  if(code<3) body+='<g transform="translate('+(cloud?(mostly?'48 43) scale(.91)':'45 40) scale(.8)'):'60 52) scale(1.15)')+'" style="filter:drop-shadow(0 2px 11px #ffc12f46)">'+sun+'</g>';
  else body+='<g fill="url(#darkGrad)" transform="translate(70 39) scale(.8)">'+mass+'</g>';
  if(cloud)body+='<g style="filter:drop-shadow(0 5px 5px #0d2e5f40)" transform="translate('+(mostly?'78 73) scale(.70)':(code===2?'67 67) scale(.97)':(code===3?'55 60)':'55 50)')))+'" fill="url(#cloudGrad)">'+mass+'</g>';
  if(storm)body+='<path fill="#ffd351" d="M58 61 43 84h12l-2 17 21-27H61l6-13Z"/>';
  else if(wet)body+='<path d="M38 78l-4 10M56 81l-5 13M74 78l-4 10" stroke="#62caff" stroke-width="5" stroke-linecap="round"/>';
  else if(snow)body+='<g fill="#bce7ff"><circle cx="34" cy="82" r="4"/><circle cx="55" cy="90" r="4"/><circle cx="76" cy="82" r="4"/></g>';
  else if(fog)body+='<path d="M19 80h63m-44 10h55" stroke="#98b4d3" stroke-width="5" stroke-linecap="round"/>';
  return [name,'<svg viewBox="0 0 120 106" xmlns="http://www.w3.org/2000/svg">'+defs+body+'</svg>'];
}
