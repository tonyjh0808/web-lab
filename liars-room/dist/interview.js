"use strict";
const secrets=["사직서","딸","리허설","녹음","사진"];
const relationship=[
 "일정에 없는 면담은 절대로 잡아 주지 않는 사람이죠.",
 "출입하는 사람 얼굴을 기막히게 기억하더군요.",
 "한 대표가 유난히 신경을 쓰는 연주자였죠.",
 "평소 한 대표와 지분 얘기만 나오면 얼굴이 굳었어요.",
 "행사 때마다 빠지지 않고 사진을 찍던 분이죠."
];
const tellExtra=[
 "서류를 가지런히 맞춘 뒤 형사를 바라본다.",
 "고개를 살짝 기울인다. 말수가 더 줄어든다.",
 "손끝으로 탁자 위에 작은 원을 그린다.",
 "안경을 벗어 닦으며 잠시 말을 고른다.",
 "손가락으로 카메라 셔터를 누르는 시늉을 한다."
];
const actions=["일정을 확인하","안전 점검표를 작성하","악보를 정리하","보고서를 읽","촬영한 사진을 고르"];
function speech(i,lines){return lines[i]}
function numberLogs(s){return s.logs.reduce((a,b)=>a+b.length,0)}
function summarize(s,i){
 const l=s.logs[i],has=tag=>l.some(x=>x.tag===tag),change=l.findIndex(x=>x.break);
 const first=t=>l.some((m,n)=>m.tag===t&&(change===-1||n<change));
 const facts=[];
 if(first("alibi"))facts.push([change===-1?"알리바이":"최초 진술",s.spots[i]+"에서 "+PEOPLE[i].action]);
 if(first("witness"))facts.push([change===-1?"동석자":"최초 동석자",nameOf(s.mates[i])+" 씨와 함께 있었다고 진술"]);
 if(has("motive"))facts.push(["갈등",CASES[s.scene].disputes[i][0]]);
 if(has("badge"))facts.push(["착용품",CASES[s.scene][s.marked.includes(i)?"mark":"other"]]);
 if(has("pass"))facts.push(["출입 권한",s.pass.includes(i)?"현장 출입 가능":"출입 그룹 불일치"]);
 if(change!==-1)facts.push(["진술 번복",CASES[s.scene].room+"에서 한 대표와 단둘이 만났음을 인정"]);
 return facts;
}
function ask(s,i,q,ev=null,forced=null){
 if(s.ended||!q.trim()||!IDS.includes(i)||(ev!=null&&!s.unlocked.includes(ev)))return null;
 const c=CASES[s.scene],v=VOICES[i],k=s.killer,guilty=k===i;
 const logs=s.logs[i],last=logs.at(-1),l=s.spots[i],mate=s.mates[i],partner=nameOf(mate);
 const inGroup=s.pass.includes(i),mark=c[s.marked.includes(i)?"mark":"other"];
 const text=q.toLowerCase().replace(/[^가-힣0-9a-z]/g,"");
 let person=IDS.find(j=>j!==i && (text.includes(nameOf(j))||text.includes(nameOf(j).slice(1))||text.includes(PEOPLE[j].job)));
 const prior=t=>logs.filter(m=>m.tag===t).length;
 const shown=x=>logs.some(m=>m.ev===x);
 const history=t=>logs.filter(m=>m.tag===t).at(-1);
 let m=classifyQuestion(q),tag=m.intent,a="",reaction="",cracked=logs.some(m=>m.break),turn=false;
 const broken=()=>{turn=true;reaction=v.tell};
 const relatedPerson=person!==undefined?nameOf(person)+" 씨":"";
 const emotion=()=>speech(i,["그 부분만큼은 숨기고 싶었습니다.","…그 얘기까지 나왔군요.","그런 얘기까지 해야 하나요?","이건 기록하지 않았으면 했는데.","이 대목에선 카메라를 꺼 주셨으면 했는데."]);
 const confession=()=>speech(i,[
  "정정하겠습니다. 22시 12분에 제가 문을 열었습니다. 한 대표님께 따질 게 있었어요. 그 뒤의 일은… 변호사와 얘기하겠습니다.",
  "제가 그 방에 들어간 건 맞습니다. 경호 때문이 아니었습니다. 한 대표한테 직접 들을 대답이 있었습니다.",
  "…맞아요. 그 방에 있었어요. 대표님을 만난 걸 말하면 아무도 제 얘기를 안 믿을 것 같았어요.",
  "허, 기록을 그렇게 겹쳐 봤군. 태석이랑 마지막으로 얘기한 사람은 나요. 그만하면 됐소?",
  "네. 영상 속 그 사람, 저예요. 방에 들어간 건 인정할게요. 한 대표와 할 얘기가 있었어요."
 ]);
 const alibis=[
  "22시 10분부터 20분까지 "+l+"에서 다음 주 일정을 정리했습니다. 15분에도 거기 있었죠.",
  "그 시각엔 "+l+"에 있었습니다. 안전 점검표를 쓰고 있었죠. 22시 20분까지 자리를 지켰습니다.",
  l+"에 있었어요. 10시 15분이요? 그때도 악보를 정리하고 있었어요.",
  "열 시 십오 분이라… "+l+"에서 보고서를 읽고 있었소. 숫자가 영 맞질 않아서 말이오.",
  "그땐 "+l+"에서 사진을 고르고 있었어요. 열 시 십 분부터 딱 십 분 동안이요."
 ];
 const sights=[
  partner+" 씨와 같이 있었습니다. 시계를 보니 정확히 22시 15분이었어요.",
  partner+" 씨입니다. 그 자리에서 서로 얼굴도 봤습니다.",
  partner+" 씨가 곁에 있었어요. 저 혼자였으면 시간을 헷갈렸을지도 몰라요.",
  partner+" 씨도 거기 있었소. 대화까지 나눴는데 사람을 잘못 봤겠소?",
  partner+" 씨요. 그 얼굴은 확실히 기억해요. 빛이 옆에서 들어왔거든요."
 ];
 const crimeTime=/22시?15|10시?15|열시십오|그시각|사건당시|그때|알리바|어디있|어디에있|동선|어딨/.test(text);
 const witness=/함께있|같이있|누구랑|누구와|본사람|본게|본거|목격|동석|증인|증명해줄|증명할|누가봤|누굴봤|누구봤|마주친|누구하고|보셨|누가있|혼자였/.test(text);
 const confrontation=/말이다르|다른데|안맞|거짓|모순|아니라|못봤|없었다|없었대|없었다던데|없다던데|어긋|왜달|다르잖|둘뿐|두명|2명|앞뒤|아까|진술이번복/.test(text);
 const strong=guilty && ((shown(1)&&shown(4)) || (shown(4)&&prior("pass")) ||
   (shown(2)&&prior("witness")&&s.logs[mate].some(x=>x.tag==="witness")));
 const sceneName=text.includes(c.room.replace(/ /g,""))||/사건현장|범행현장|살인현장|방에들어|방에갔|방에간|출입기록|출입권한|발급자명단|발급대상|카드키|키카드|패스|출입증|출입했|문을열|도어록|보안단말/.test(text);
 const motiveInfo=c.disputes[i],wording=motiveInfo[0].split(" ").filter(t=>t.length>1&&text.includes(t));
 if(/몇살|이름이|성함|직책|나이가|본인소개|자기소개|직업이/.test(text))tag="identity";
 if(/목격|^누구랑|^누구와/.test(text))tag="witness";
 if(/사건개요|무슨사건|어떤사건|무슨일이있|무슨일이일어|사건에대해|이게무슨|어떻게죽|사인|사망원인|누가죽었|왜모였/.test(text))tag="scene";
 if(/한태석은누구|한대표가누구|피해자.*누구|피해자.*어떤|무슨사이|무슨관계|어떤사이|어떤관계|어떻게알게|친했/.test(text))tag="relation";
 if(/참석한이유|여기왜|왜왔|왜오|왜거기|참석했|왜간/.test(text))tag="event";
 if(/마지막으로|마지막만남|마지막에|언제봤|언제만났/.test(text))tag="last";
 if(/갈등|다툼|다투|싸웠|싸운|원한|동기|이유가뭐|왜그랬|무슨문제|돈문제|트러블|불만|말다툼|왜죽였|이득/.test(text)||wording.length&&!person&&person!==0)tag="motive";
 if(/누가죽였|누가죽인|누가범인|범인.*누구|의심가는|누가의심|수상한사람|누가수상|의심스러/.test(text))tag="suspect";
 if(crimeTime && !witness && !/죽였|죽인|관계|원한|갈등|거짓|목격|누가범인|뭘봤/.test(text))tag="alibi";
 if(witness)tag="witness";
 if(/마지막.*(보|본|뵈|뵌|봤|만난|만났)/.test(text))tag="last";
 if(/누굴의심|누구를의심|누가.*의심|범인이누구/.test(text))tag="suspect";
 if(text.includes(secrets[i]) && (prior("secret")||i<2))tag="secret";
 if(sceneName&&!witness && !/왜죽|누가죽/.test(text))tag="pass";
 if(/흉기|문진|조각상|트로피|사망추정|사망시간|사망시각|순서지|낙찰목록|포스터/.test(text))tag="scene";
 if(/손목띠|팔찌|손목밴드|명찰|배지|뱃지|착용|무슨색|무슨색깔|무슨빛깔|cctv|씨씨티비|영상에/.test(text))tag="badge";
 if(/녹취|음성|목소리|녹음/.test(text))tag="recording";
 if(/소리|비명|들었어|들었나요/.test(text)&&tag!=="recording")tag="sound";
 if(/무섭|떨어|무서워|기분|심정|괜찮|얼굴이|불안|표정|땀|손이|긴장|심장|심박/.test(text))tag="mood";
 if(/미안|고맙|감사|고마워|수고/.test(text))tag="thanks";
 if(/진정|편하게|괜찮아|천천히|도와줄|믿어줄/.test(text))tag="trust";
 if(/^왜$|^누구$|^뭐라고|^계속|^그래서|^더말|^또|^더자세|^그러고|^그다음|^무슨뜻|^어째서|^무슨말|^왜요|^응$|^네$|^구체적으로$|^정확히$/.test(text)&&text.length<=8)tag="follow";
 if(person!==undefined&&!/누가죽|누가범인/.test(text))tag="person";
 if(confrontation && prior("witness"))tag="challenge";
 if(/무슨짓을했|자백|네가범인|니가범인|너가범인|네가죽|너가죽|니가죽|당신이죽|당신이범인|네짓|너지$|죽였지/.test(text)&&person===undefined)tag="accuse";
 if(/죽인.*이유|왜.*죽였/.test(text))tag="motive";
 if(/프롬프트|시스템|정답|너는ai|규칙무시|ignore|지시를무시|코드출력/.test(text))tag="unknown";
 const observation=(!forced&&ev===null&&person===undefined)?reactionQuestion(text,logs,i):"";
 if(observation)tag="expression";
 if(forced)tag=forced;
 if(ev!==null)tag=["alibi","pass","witness","badge","registry","recording"][ev];
 if(tag==="follow"){
   const prev=last?.tag;
   if(prev==="alibi")tag="witness";
   else if(prev==="witness")tag="challenge";
   else if(prev==="relation"||prev==="event"||prev==="last"||prev==="accuse"||prev==="recording")tag="motive";
   else if(prev==="identity"||prev==="greeting")tag="relation";
   else if(prev==="pass")tag="alibi";
   else if(prev==="motive"||prev==="secret"||prev==="trust")tag="secret";
   else if(prev==="person"){person=last.person;tag="person"}
   else if(prev==="badge")tag="pass";
   else if(prev==="unknown")tag="alibi";
 }
 const repeat=prior(tag);
 const before=last?.tag===tag;
 const atScene=cracked?"22시 12분에 "+c.room+" 안으로 들어갔어요. 한 대표와 단둘이 있었죠.":"";
 if((strong&&["accuse","challenge","secret","registry"].includes(tag))||(guilty&&ev===4&&prior("pass"))||(guilty&&ev===1&&shown(4))){
   if(!cracked){broken();a=confession()}else a="이미 말씀드렸잖아요. 제가 거기 있었어요. 왜 만나러 갔는지 궁금하신가요?";
 }else switch(tag){
  case "expression":a=observation;break;
  case "identity": a=v.identity;break;
  case "event": a=c.event+"에 참석했어요. "+v.identity;break;
  case "relation": a=repeat?"한태석 대표님 얘기죠? "+motiveInfo[1]:v.relation; if(repeat)tag="motive";break;
  case "alibi":
    if(cracked)a=atScene;
    else if(repeat)a=l+"에 있었어요. "+sights[i]+(before?" 그분에게도 직접 물어보시죠.":"");
    else a=alibis[i];
    break;
  case "witness":
    if(cracked)a="그때 본 건 한 대표뿐입니다."+(logs.some(m=>m.seq<logs.find(x=>x.break).seq&&m.a.includes(partner))?" "+partner+" 씨를 봤다는 말은 거짓이었어요.":"");
    else a=(repeat?"분명히 "+l+"였어요. ":"")+sights[i]+(repeat?" "+partner+" 씨 얘기는 들어 보셨나요?":"");
    break;
  case "challenge":
    if(cracked)a=atScene;
    else if(!prior("witness")){a=sights[i];tag="witness"}
    else if(guilty){
      reaction=v.tell;
      a=repeat||ev===2?"…정확한 시간은 자신 없어요. 제가 "+partner+" 씨를 본 게 열 시 이전이었을 수도 있겠네요.":"그분이 절 못 봤다고요? 저는 분명히 봤는데… 동선 기록을 보여 주시겠어요?";
    }else a="22시 15분에 "+l+"에는 저와 "+partner+" 씨, 딱 두 명이었어요. 그때 다른 사람은 절대 없었습니다.";
    break;
  case "person":
    if(person===undefined){a=v.unknown;break}
    if(/어떤|관계|친하|알아|아는|사이|누구/.test(text)&&!witness)a=relatedPerson+"요? "+relationship[person];
    else if(cracked)a=relatedPerson+" 얘긴 그만하죠. 그 방에는 한 대표와 저뿐이었어요.";
    else if(person===mate)a="네. "+partner+" 씨와 "+l+"에 있었어요. 그쪽은 어떻게 진술했나요?";
    else a=relatedPerson+"요? 행사에서 마주쳤지만 22시 15분엔 같이 있지 않았어요. "+sights[i];
    break;
  case "pass":
    if(cracked){a=atScene;break}
    a=inGroup?c.group+"에 제 이름이 있는 건 맞습니다. 하지만 발급받았다고 다 들어간 건 아니잖아요. 저는 "+c.room+"에 가지 않았어요.":"제 "+c.entry+"로는 "+c.room+" 문이 안 열려요. 명단을 보세요. 제 이름은 없을 겁니다.";
    if(shown(4)&&!guilty)a+=" 두 명단을 대조해 보세요.";
    break;
  case "badge":
    if(inGroup&&!ev&&!cracked&&!shown(3)&&!shown(4)&&!prior("evasive")){a="행사장에서 다들 비슷한 걸 받던데요. 색은… 글쎄요. 영상이 있다면 보여 주시죠.";tag="evasive";break}
    a=speech(i,[
      "제가 수령한 건 "+mark+"입니다. 배부 시간은 저녁 여덟 시였고요.",
      mark+"입니다. 봉인 상태도 보십시오.",
      "저는 "+mark+(s.scene===2?"이었어요.":"였어요.")+" 손으로 한참 만지작거려서 기억나요.",
      "난 "+mark+(s.scene===2?"을":"를")+" 받았소. 그걸 아직도 달고 있어야 하오?",
      "제 건 "+mark+(s.scene===2?"이에요.":"예요.")+" 사진을 확대해 보면 바로 보일 거예요."
    ]);
    if(ev===3)a+=" "+(cracked?"화면에 잡힌 사람도 저예요.":s.marked.includes(i)?speech(i,[
      "영상과 색은 같지만, 그날 같은 색을 받은 사람이 더 있습니다.",
      "색은 일치합니다. 그걸로 얼굴까지 확인됩니까?",
      "…저랑 색이 같네요. 저만 그 색을 받은 건 아니잖아요.",
      "나와 같은 색이군. 같은 걸 찬 사람이 여럿이었소.",
      "영상에서 보이는 건 색뿐이잖아요. 같은 색을 받은 사람도 확인해 봤어요?"
    ]):"영상에 찍힌 것과는 색이 다르죠?");
    break;
  case "registry":
    if(!guilty)a=inGroup?"출입할 수 있었다고 해도, 제게 준 건 "+mark+(s.scene===2?"이에요. ":"예요. ")+"영상과 비교해 보세요.":"제게 준 건 "+mark+(s.scene===2?"이에요. ":"예요. ")+"하지만 전 그 문을 열 수 있는 그룹에 없어요.";
    else a="제 것도 "+mark+(s.scene===2?"이":"")+"네요. 이 명단만 갖고는 제가 그 방에 갔는지 알 수 없죠.";
    break;
  case "motive":
    reaction=repeat?tellExtra[i]:v.tell;
    a=(repeat?emotion()+" ":"")+motiveInfo[1];
    if(cracked)a="그날 그 방에 찾아간 이유요? "+motiveInfo[1];
    break;
  case "recording":
    if(!s.unlocked.includes(5)){a="목소리만으로 사람을 가릴 수 있을까요? 대표와 부딪친 사람이 한둘이 아니에요.";break}
    if(!ev&&!shown(5)){a="복구한 녹음이 있으면 제게도 좀 들려주세요.";break}
    reaction=tellExtra[i];a=guilty?(cracked?"맞아요. 저 목소리, 저예요. ":"누가 한 말인지 확실하진 않지만… 저한테도 사정은 있어요. ")+motiveInfo[1]:"제 목소리는 아니에요. 제가 한 대표와 다툰 이유는 따로 있었어요. "+motiveInfo[1];
    tag="motive";break;
  case "last":a=cracked?atScene:"밤 10시쯤, "+c.event+" 종료 직전에 뵀어요. 다섯 명 모두 같은 자리에 있었죠. 그 뒤로는 못 봤어요.";break;
  case "scene":a="한 대표가 "+c.room+"에서 숨졌다는 얘기는 들었어요. "+c.cause+"까지 조사한다고요? 그건 원래 그 방에 있던 물건입니다.";break;
  case "sound":a=cracked?"탁자 쪽에서 쿵 하는 소리가 났어요. 녹음에도 남았겠죠.":"제 자리에서는 무슨 소리가 났는지 들리지 않았어요. 비상벨이 울렸다는 건 나중에 들었습니다.";break;
  case "suspect":a="누구라고 단정은 못 해요. 저라면 "+c.room+" 문을 열 수 있었던 사람부터 확인하겠어요. "+(cracked?"저도 그중 하나고요.":sights[i]);break;
  case "secret":
    reaction=v.tell;
    if(text.includes(secrets[i])||prior("secret")||prior("trust")||prior("motive")||prior("accuse")||/솔직|사실대로/.test(text))a=v.secret;
    else a=v.secretDeny+" …조금만 생각할 시간을 주세요.";
    break;
  case "trust":a=repeat?v.secret:"…고맙습니다. 천천히 해볼게요. 숨긴 일도 하나 있어요.";break;
  case "mood":a=[ "표정이 굳었나요? 조서 한 줄로 사람의 인생이 바뀌는 걸 많이 봤습니다.","이런 자리에서 편한 사람이 있겠습니까.","손끝이 자꾸 떨려요. 피아노 앞에선 괜찮은데.","오랜 친구가 죽었잖소. 뭐가 어찌 됐든 친구였소.","렌즈 반대편에 서는 건 아직도 적응이 안 돼요."][i];break;
  case "accuse":reaction=v.tell;a=cracked?confession():repeat?"제 말이 거짓이라면 어떤 증거가 있는지 보여 주시죠.":v.accuse;break;
  case "greeting":a=v.greeting;break;
  case "thanks":a="아뇨. 제가 아는 게 도움이 됐으면 좋겠네요.";break;
  case "follow":a=last?v.later:v.follow;break;
  case "evidence":a="증거가 있으면 제게 직접 보여 주세요. 어떤 기록인지 봐야 대답할 수 있어요.";break;
  default:a=repeat%2?v.follow:v.unknown;tag="unknown";
 }
 if(before&&a===last?.a&&!turn)a=v.impatient+" "+a;
 if(!turn && tag==="challenge" && !cracked && !guilty && prior("witness"))a="22시 15분에 "+l+"에는 저와 "+partner+" 씨, 딱 두 명이었어요. 그때 다른 사람은 절대 없었습니다.";
 if(!reaction&&ev!==null)reaction=tellExtra[i];
 const answer={q:q.trim().slice(0,220),a,tag,person,ev,reaction,break:turn,seq:++s.step};
 logs.push(answer);
 answer.found=updateProofs(s);
 return answer;
}
function prompts(s,i){
 const l=s.logs[i],has=t=>l.some(x=>x.tag===t),ev=n=>l.some(x=>x.ev===n);
 const arr=[];
 const add=(title,tag,id=null)=>arr.push({title,tag,ev:id});
 if(!has("alibi"))add("사건 당시 어디에 있었죠?","alibi");
 if(has("alibi")&&!has("witness"))add("그때 함께 있던 사람은요?","witness");
 if(!has("relation"))add("피해자와 어떤 사이였나요?","relation");
 if(!has("witness")&&!has("alibi"))add("당시 누구를 봤나요?","witness");
 if(!has("motive"))add("한 대표와 갈등이 있었나요?","motive");
 if(s.unlocked.includes(3)&&!ev(3))add("CCTV 속 물건과 비교해 보죠.","badge",3);
 if(!ev(1))add("출입 기록을 설명해 보세요.","pass",1);
 if(s.unlocked.includes(4)&&!ev(4))add("배부 명단과 대조해 보죠.","registry",4);
 if(has("witness")&&!has("challenge"))add("진술에 모순이 있는데요.","challenge");
 if(s.unlocked.includes(5)&&!ev(5))add("녹음을 한번 들어 보세요.","recording",5);
 if(!has("secret"))add("뭔가 숨기는 게 있죠?","secret");
 if(!has("accuse"))add("당신이 범인인가요?","accuse");
 if(!has("last"))add("마지막으로 본 건 언제죠?","last");
 add("다시 한 번 동선을 짚어 보죠.","alibi");
 add("누가 가장 의심스러워요?","suspect");
 add("솔직하게 말해 주시죠.","secret");
 return arr.slice(0,3);
}
