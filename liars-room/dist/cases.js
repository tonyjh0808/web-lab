"use strict";
const PEOPLE=[
 {name:"윤서진",job:"비서실장",age:32,rate:78,action:"행사 일정을 정리"},
 {name:"강도현",job:"경호팀장",age:38,rate:72,action:"안전 점검표를 작성"},
 {name:"이하린",job:"피아니스트",age:29,rate:86,action:"공연 악보를 정리"},
 {name:"최무진",job:"공동대표",age:52,rate:76,action:"사업 보고서를 확인"},
 {name:"박준우",job:"사진작가",age:34,rate:81,action:"촬영한 사진을 확인"}
];
const CASES=[
 {title:"백야호텔 살인사건",site:"백야호텔",room:"407호",date:"11월 14일",event:"재단 창립 기념식",discover:"객실 담당자가 407호에서 한태석 대표를 발견했다. 문은 닫혀 있었고 탁자 위에는 찢긴 만찬 순서지가 남아 있었다.",
  locations:["로비","연회장","비즈니스 센터","라운지"],entry:"객실 키카드",group:"4층 A그룹",record:"도어록 기록",mark:"푸른색 손목띠",other:"흰색 손목띠",object:"손목띠",source:"행사 등록대",camera:"엘리베이터 거울",when:"만찬이 끝난 뒤",prop:"찢긴 만찬 순서지",cause:"청동 문진",
  disputes:[
   ["동생의 누명 벗기기","대표님은 사라진 후원금을 제 동생이 가져갔다고 발표하려 했습니다. 동생은 통장에 손도 대지 않았어요.","내 동생 이름부터 명단에서 빼요."],
   ["부당 해고에 대한 보복","한 대표가 오늘 저한테 해고 통지서를 내밀었습니다. 사고 한 번 없이 십 년을 지켰는데, 이유도 없었습니다.","십 년의 대가가 이 종이 한 장입니까?"],
   ["빼앗긴 곡의 저작권 회수","제가 쓴 곡을 자기 아들 이름으로 발표한대요. 악보 맨 위에 제 이름만 지워져 있었어요.","첫 음부터 마지막 음까지 전부 내 거예요."],
   ["경영권 박탈 저지","오늘 이사회에서 나를 쫓아낼 생각이었소. 우리 둘이 시작한 재단인데 그 친구 혼자 다 갖겠다잖소.","내 이사 자리는 못 내줘."],
   ["사진 원본 유출 막기","의뢰인이 공개를 거부한 사진이 있어요. 한 대표가 그걸 기자한테 넘기겠다고 했어요. 제 경력도 끝이죠.","그 원본이 기사에 실리면 난 끝이에요."]]},
 {title:"청묵 갤러리의 밤",site:"청묵 갤러리",room:"제2수장고",date:"2월 27일",event:"자선 전시 개막식",discover:"야간 관리인이 수장고 안에서 한태석 대표를 발견했다. 옮기기로 한 그림은 걸린 채였지만, 액자 옆에는 낙찰 목록이 구겨져 있었다.",
  locations:["안내 데스크","기획 전시실","아트숍","유리 정원"],entry:"수장고 출입증",group:"보존실 S등급",record:"보안 단말 기록",mark:"붉은색 배지",other:"검은색 배지",object:"배지",source:"개막식 접수처",camera:"유리 액자의 반사면",when:"전시 관람이 끝난 뒤",prop:"구겨진 낙찰 목록",cause:"대리석 조각상",
  disputes:[
   ["내부 제보자 신원 보호","익명 제보자의 이름을 넘기라고 했습니다. 거절했더니 인사 기록을 뒤지겠다고 하더군요.","절대 그 사람 이름은 못 알려 줘요."],
   ["작품 분실 책임 전가 저지","개막 전부터 없던 그림입니다. 저더러 분실 확인서에 서명하고 전액을 물어내라더군요.","처음부터 없던 걸 왜 제가 변상합니까?"],
   ["어머니의 유작 되찾기","어머니가 남긴 마지막 그림을 기증했어요. 팔지 않겠다는 약속 하나 믿고요. 그런데 경매에 나왔어요.","엄마가 남긴 마지막 작품을 팔지 말아요."],
   ["위작 거래 은폐","내가 산 그림이 가짜란 게 들통났소. 그 친구는 내일 기자들 앞에서 매입 경위를 다 밝힌다고 했고.","진품이 아니라는 얘긴 우리 둘만 아는 거야."],
   ["표절 전시 중단","전시장에 걸린 사진들이 제 졸업 작품이었어요. 작가 이름은 처음 보는 사람이었고요. 대표는 그냥 참으래요.","남의 이름으로 걸린 내 사진부터 내려요."]]},
 {title:"마지막 커튼콜",site:"서월극장",room:"대표 전용 대기실",date:"8월 9일",event:"극장 재개관 공연",discover:"공연이 끝나고 무대 감독이 대기실에서 한태석 대표를 발견했다. 객석의 조명이 꺼진 뒤였다. 바닥에는 반으로 접힌 공연 포스터가 있었다.",
  locations:["매표소","악보실","분장실","리허설 홀"],entry:"백스테이지 패스",group:"무대 뒤 B구역",record:"무대 출입 기록",mark:"은색 명찰",other:"금색 명찰",object:"명찰",source:"스태프 등록대",camera:"복도 끝 분장 거울",when:"마지막 박수가 멎은 뒤",prop:"반으로 접힌 공연 포스터",cause:"황동 트로피",
  disputes:[
   ["미지급 임금 회수","공연팀 임금이 반년째 밀렸습니다. 제가 다들 조금만 더 기다려 달라고 했는데, 대표님이 지급 약속을 깨셨죠.","여섯 달 치 급여를 오늘 준다고 했잖아요."],
   ["산재 은폐에 대한 보복","작년 무대 사고로 제 동료가 일을 그만뒀습니다. 한 대표가 사고 기록을 없앤 걸 오늘 알았습니다.","내 동료가 다친 날의 기록을 돌려놔요."],
   ["독주 계약 파기 보복","첫 단독 공연을 사흘 앞두고 취소당했어요. 후원자 조카한테 제 무대를 줬더군요.","사흘 뒤 그 무대에 서기로 한 건 나예요."],
   ["극장 매각 저지","태석이가 극장 자리에 건물을 올리겠다고 계약했더군. 내 아버지가 세운 무대를 없애겠다는 거였소.","아버지가 세운 곳을 팔게 두지 않겠어."],
   ["협박용 사진 폐기","한 대표가 예전에 찍힌 가족사진으로 절 협박했어요. 내일 전부 공개하겠다면서요.","내 가족은 건드리지 말라고 했잖아요."]]}
];
const IDS=[0,1,2,3,4];
const nameOf=i=>PEOPLE[i].name;
function mix(list){
 const a=list.slice();
 for(let n=a.length-1;n>0;n--){const k=Math.floor(Math.random()*(n+1));[a[k],a[n]]=[a[n],a[k]]}
 return a;
}
function round(series=1,previous=null,choice=null,force=null){
 const scene=choice??(previous===null?0:(previous.scene+1)%CASES.length);
 const killer=force??mix(IDS.filter(i=>i!==previous?.killer))[0];
 const [a,b,c,d]=mix(IDS.filter(i=>i!==killer));
 const loc=mix(CASES[scene].locations).slice(0,2);
 const spots=[],mates=[];
 for(const [i,j,r] of [[a,c,0],[c,a,0],[b,d,1],[d,b,1]]){spots[i]=loc[r];mates[i]=j}
 mates[killer]=mix([a,b,c,d])[0];spots[killer]=spots[mates[killer]];
 const pass=mix([killer,a,b]),marked=mix([killer,c,d]);
 return {schema:2,briefed:false,series,scene,killer,spots,mates,pass,marked,order:mix(IDS),active:0,logs:IDS.map(()=>[]),
  unlocked:[0,1],seen:[],memo:"",elapsed:0,ended:null,pinned:[],step:0,found:[],notes:[],cluesOffered:[],checks:[],clashes:[]};
}
function proofs(s){
 const c=CASES[s.scene],names=arr=>arr.map(nameOf).join(" · ");
 return [
  {name:"현장 감식 보고서",type:"file",line:"사망 시각과 현장 확인",body:"한태석(56)이 "+c.room+"에서 숨진 채 발견됐다. 현장에 남은 "+c.cause+"에서 타격 흔적이 나왔다. 스마트워치와 내부 비상벨 기록이 일치한다. 사망 시각은 22시 15분이다.\n\n현장에 있던 "+c.prop+"에는 지문이 겹쳐 있어 소유자를 특정할 수 없다.",label:"22:15",question:"22시 15분에 어디서 뭘 했죠?"},
  {name:c.record,type:"card",line:"22시 12분에 열린 문",body:"한 대표가 혼자 입실한 뒤 방문객은 단 한 명. 22시 12분에 들어가 18분에 나갔다. 다른 출입구는 없다. 방문객이 사용한 "+c.entry+"의 개인 번호는 손상됐지만, 등록 그룹은 남았다.\n\n"+c.group+" 발급 대상자\n"+names(s.pass)+"\n\n본인 인증을 거쳐야 열리는 문이다. 다른 사람의 카드로는 들어갈 수 없다.",label:"22:12",question:"이 출입 기록을 설명해 보시겠어요?"},
  {name:"동선 대조표",type:"users",line:"두 장소의 인원 확인",need:"두 사람에게 알리바이 질문",body:[...new Set(s.spots)].map(l=>"• "+l+"  /  2명").join("\n")+"\n\n22시 10분부터 20분까지 두 공간의 인원 변동은 없었다. 얼굴은 식별되지 않는다. 세 명이 같은 자리에 있었을 수는 없다.\n\n누구와 함께 있었는지 물어보고 상대방의 진술과 대조할 것.",label:"22:15",question:"당시 함께 있던 사람은 누구였죠?"},
  {name:"복원된 CCTV",type:"video",line:"방문객의 특징 확인",need:"두 사람에게 목격자 질문",body:"22시 18분, "+c.camera+"에 "+c.room+"에서 나오는 사람이 찍혔다. 얼굴은 보이지 않는다. 확대 결과, 방문객의 "+c.mark+(s.scene===2?"이":"가")+" 선명하게 드러났다.\n\n"+c.object+"의 봉인은 한 번 풀면 끊어진다. 조사 당시 다섯 명 모두 봉인이 온전했다.",label:"22:18",question:"이 영상에 나온 "+c.object+(s.scene===2?"과":"와")+" 본인 것이 같은가요?"},
  {name:c.object+" 배부 명단",type:"tag",line:"CCTV 속 물품과 대조",need:"두 사람에게 복원된 CCTV 제시",body:c.source+"에서 제공한 최종 명단이다.\n\n"+c.mark+"\n"+names(s.marked)+"\n\n"+c.other+"\n"+names(IDS.filter(i=>!s.marked.includes(i)))+"\n\n봉인 번호도 모두 대조했다. 분실, 교체, 재발급 기록은 없다.",label:"20:00",question:"이 명단과 출입 기록을 함께 보시죠. 할 말 없나요?"},
  {name:"마지막 녹음",type:"wave",line:"범행 동기를 담은 한마디",need:"두 사람에게 피해자와의 갈등 질문",body:"피해자 휴대전화에서 복구한 22시 14분의 음성 메모. 방문객의 목소리는 잡음에 묻혀 신원을 구분할 수 없다.\n\n“"+c.disputes[s.killer][2]+"”\n\n한 대표가 작게 웃고, 뒤이어 무언가 떨어지는 소리가 들린다. 녹음은 거기서 끊긴다.",label:"22:14",question:"이 목소리, 무슨 얘기인지 짐작 가세요?"}
 ];
}
function covered(s,intent){return IDS.filter(i=>s.logs[i].some(m=>m.tag===intent))}
function progress(s){
 return [0,0,covered(s,"alibi").length,covered(s,"witness").length,IDS.filter(i=>s.logs[i].some(m=>m.ev===3)).length,covered(s,"motive").length];
}
function updateProofs(s){
 const count=progress(s),added=[];
 for(const ev of [2,3,4,5])if(count[ev]>=2 && !s.unlocked.includes(ev)){s.unlocked.push(ev);added.push(ev)}
 return added;
}
function reasoning(s){
 const i=s.killer,c=CASES[s.scene],j=s.mates[i],other=s.mates[j];
 return [
  ["현장에 들어간 사람",c.record+"에 기록된 그룹에 속한 세 명과 "+c.mark+" 착용자 세 명. 두 명단에 모두 등장하는 사람은 "+nameOf(i)+" 한 명뿐이다."],
  ["거짓 알리바이",nameOf(i)+"의 진술과 달리, "+s.spots[i]+"에 있었던 두 사람은 "+nameOf(j)+" · "+nameOf(other)+". 두 사람은 서로를 정확히 지목했다."],
  ["범행 동기",c.disputes[i][0]+". 22시 14분 녹음에 남은 “"+c.disputes[i][2]+"”라는 말이 결정적인 단서였다."],
  ["사건의 전말",c.when+" "+nameOf(i)+(i===4?"는":"은")+" 한 대표와 단둘이 만났다. 둘은 말다툼을 벌였고, 22시 15분에 벌어진 몸싸움에서 한 대표가 숨졌다. 3분 뒤 범인은 현장을 떠났다."]
 ];
}
function grade(s,who,why){
 const correct=who===s.killer,reason=why===s.killer;
 return {who,why,correct,reason,win:correct&&reason};
}
