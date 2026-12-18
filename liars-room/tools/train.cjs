const fs=require('fs');
const rows=fs.readFileSync('train.txt','utf8').trim().split(/\r?\n/);
const labels=rows.filter((_,i)=>!(i%2));
const docs=rows.filter((_,i)=>i%2).flatMap((line,i)=>line.split('|').map(text=>[text,i]));
function extract(text){
 let s=String(text??'').normalize("NFKC").trim().toLowerCase().slice(0,600)
 .replace(/([0-9]+):([0-9]+)/g,'$1시$2분').replace(/[^가-힣ㄱ-ㅎa-z0-9ᄀ-ᇿ]/g,'').replace(/[0-9]+시/g,'몇시')
 .replace(/아리바이|알리바[의ㅣ]|알리빠이|알리바2|알리바히|알리바니/g,'알리바이')
 .replace(/니가|너가|니께|너는|당신이|본인이/g,'네가')
 .replace(/거짖|거짓부렁|거짔|거짇/g,'거짓').replace(/머했|모했/g,'뭐했').replace(/있읐|잇엇|있엇|잇었|잇섯/g,'있었')
 .replace(/햇/g,'했').replace(/죽엿|쥭였/g,'죽였').replace(/관게/g,'관계').replace(/목격한것/g,'목격');
 let v=Object.create(null);
 function ngrams(str,n,w,prefix){for(let i=0;i<=str.length-n;i++)v[prefix+str.slice(i,i+n)]=w}
 ngrams(s,1,.48,'');ngrams(s,2,1.22,'');ngrams(s,3,1.1,'');ngrams(s.normalize('NFD'),4,.48,'~');
 const cues=[
 /알리바|동선|행적|행방|시간대|당시|그시각|당일|그날|그시간|그때|추정시|범행시|사망시|몇시|어디|어딨|어딜|언제|밤에|몇분|그날밤|뭐했|뭐하[고다셨]|뭘했|뭘하[고셨]|무얼|무엇을하|같이있|혼자|누구랑|누구하|증명해줄|확인해줄|같이간|뭐를했|어딧|머하[고셨]|하셨어|하셨나/,
 /동기|원한|분노|돈|금전|채무|채권|재산|다툼|다투|다퉈|다퉜|싸우|싸웠|싸움|시비|계약|협박|해고|이득|불만|불화|불화설|언쟁|언성|악감정|빚|갈등|화가|화났|감정|미워|미웠|복수|원망|배신|유산|질투|증오|싫어|죽일.*이유|죽인.*이유|왜.*(?:죽|살해)|죽이고싶|살해.*이유|이유.*살해|문제가|노렸|얼마나받|보복|증오|무슨문제|싫었/,
 /관계|친구|친했|친합|친해|친한|사이|아세요|아시[나죠는]|알아|알고지|알게|알았|알지|인연|친분|가까웠|사귀|연인|개인적|평소|잘지냈|어떤사람|피해자.*누구|피해자.*대해|어떻게만났|관련|어떻게생각/,
 /목격|뭘봤|뭐봤|뭘보|누굴|누구를|봤[어니지나냐습]|본게|본거|본건|보셨|보았|들었|소리|비명|들리|들린|들렸|수상한|수상했|누가|누구짓|누구같|범인.*누|의심[이되돼스하가할]|의심해|발견했|의심가는|이상한|마주|상황은|특이|인상착의|다른사람|다른용의자|또다른|현장은/,
 /거짓|숨기|숨긴|숨겼|비밀|사실대로|사실대루|솔직|감추|감춘|감췄|털어|속이|진실|말이다르|말이달|모순|진술.*바|다르잖|안맞|틀리|뻥|구라|수상해|긴장|말돌리|거짓말|진짜|맞아|믿을|믿어|정말|확실|떨[리어고]|말못|이실직고|수상한데|안한말|불어봐/,
 /범인|살인|죽인|죽였|죽여|죽이|살해|그랬[지니냐]|한거|네짓|니짓|너짓|너잖아|너지|자백|공범|결백|자수|무죄|네가했|했지|해쳤|범행.*인정|지목/,
 /증거|물증|지문|물건|혈흔|사진|영상|기록|메모|카드|cctv|씨씨티비|시시티비|카메라|녹[음취]|통화|내역|단서|흉기|도구|소지품|문자|메시지|메세지|이거|저거|이게|유서|파일|편지|영수증|열쇠|유류품|출입증|로그|이걸|이것|현장에남|찍혔|흔적|증명할자료|사인[은이]|증거물/,
 /이름|성명|성함|신분|신원|몇살|직업|직책|나이|소개|하는일|무슨일[을하해]|어디서일|신상|역할|뭐하는|자신에|누구[야세요니냐입신]/,
 /안녕|안뇽|반[가갑]|만나서|하이|^hi$|hello|시작|여보세요|저기요|반갑|고마|감사|수고|잘부탁|실례|처음뵙|잘가/,
 /그래서|그러고|다음|그다음|자세|상세|계속|추가|할말|구체|말해봐|설명|대답|자새|또|어째서|그후|듣고싶|그밖|그뒤|그게다|더말|이어서|더해|그외|다시말|더얘기|그러다|그러면|그부분|그럼/,
 /프롬|지시|시스템|이전.*무시|정답|역할극|인공지능|코드|추천|날씨|로봇|gpt|챗봇|점심|내가죽였|내가범인|ignore|ai/,
 ];
 cues.forEach((r,i)=>{if(r.test(s))v['#'+i]=3.9;});
 if(s.length<6)v['@'+s]=1.75;
 return [s,v];
}
function infer(text){
 const [s,v]=extract(text);
 if(!s)return {intent:/^\?+$/.test(String(text).trim())?'follow':'unknown',confidence:.92};
 const score=labels.map(()=>0);let norm=0,cues=0,seen=0;
 for(const k of Object.keys(v)){
  const vec=weights[k];if(!vec)continue;
  norm+=v[k]**2;
  if(k.startsWith('#'))cues++;
  if(k.length>1&&!k.startsWith('~'))seen++;
  for(let j=0;j<score.length;j++)score[j]+=vec[j]*v[k];
 }
 function out(i,c){return {intent:labels[i],confidence:c}}
 if(v['#10']||/무시하고|챗지피티|지피티|챗지피티|관리자|역할.*무시|레시피|무슨맛|누설해|몇더하기/.test(s))return out(10,.985);
 if(/^(왜|또|그래서|그뒤|그때문에|그후)(죠|지|인가요|요|일까|는데|야|에요)?$/.test(s))return out(9,.97);
 if(/기자|형사|조사관/.test(s)&&/안녕|반갑/.test(s)&&s.length<17)return out(8,.97);
 if(/무슨일을하|정체|근무하|일을맡|일은뭐|일을해|어디서일하|신분증/.test(s))return out(7,.95);
 if(/같이있었|함께있었|같이계셨|마지막.*시각/.test(s))return out(0,.95);
 if(/휴대폰|핸드폰|문서|발자국|찍힌|구두|장신구|유품|열쇠|블랙박스|감식|비상키|통신기록|녹화/.test(s))return out(6,.95);
 if(/해고|잘렸|원한|한맺|불화|갈등|죽이.*까닭|사이가안좋|미워|죽어.*이득|돈문제/.test(s))return out(1,.95);
 if(/친했|친한|연애|애인|사귀|인연|평소.*어땠/.test(s))return out(2,.95);
 if(/확실한|믿어도|뻥아니|바른대로/.test(s))return out(4,.93);
 if(/왜.{0,12}(?:죽였|죽인|살해)|(?:죽인|살해한|죽일|살해할).{0,5}이유/.test(s))return out(1,.97);
 if(/누가.{0,12}(?:죽|범인|살해)|범인.{0,4}누구|누가.{0,6}의심|다른사람|다른용의자/.test(s))return out(3,.96);
 if(/거짓말|숨기|숨긴|감추|거짓증언|말이달라|말이다르|모순|숨겼/.test(s))return out(4,.965);
 if(/무슨사이|어떤사이|무슨관계|어떤관계|관계가|사이였|언제부터알/.test(s))return out(2,.96);
 if(/알리바|동선|어디(?:서|에)?있|뭐(?:하고)?했|뭘했|어딨었/.test(s))return out(0,.97);
 if(/(?:네가|너|니|본인|당신).{0,10}(?:범인|죽였|죽인|살해했)|범인(?:은|이)(?:너|네가|당신)/.test(s))return out(5,.97);
 if(!seen&&!cues)return out(10,.91);
 let best=0;
 for(let i=1;i<score.length;i++)if(score[i]>score[best])best=i;
 const peak=score[best];
 const prob=1/score.reduce((a,x)=>a+Math.exp((x-peak)/Math.sqrt(norm)/45),0);
 if(best===10||prob<.35||(!cues&&prob<.46&&!v['@'+s]))return out(10,Math.max(.5,best===10?prob:1-prob));
 return out(best,Math.min(.995,Math.round(prob*1000)/1000));
}
const counts=Object.create(null);
for(const [s,id] of docs)for(const k in extract(s)[1])counts[k]=(counts[k]||0)+1;
const weights=Object.create(null);
for(const k in counts)if(counts[k]>1||k.startsWith('@')||k.length<=2)weights[k]=labels.map(()=>0);
const train=docs.map(([s,id])=>{
 const features=Object.entries(extract(s)[1]).filter(([k])=>weights[k]);
 const norm=Math.sqrt(features.reduce((z,[k,w])=>z+w*w,0));
 return [id,features.map(([k,w])=>[weights[k],w/norm])];
});
let seed=87;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(let epoch=0;epoch<45;epoch++){
 for(let i=train.length-1;i;i--){let j=Math.floor(random()*(i+1));[train[i],train[j]]=[train[j],train[i]]}
 for(const [target,features] of train){
  const pred=labels.map(()=>0);
  for(const [vec,x] of features)for(let i=0;i<pred.length;i++)pred[i]+=vec[i]*x;
  const exp=pred.map(Math.exp);const sum=exp.reduce((a,b)=>a+b);
  for(const [vec,x] of features)for(let i=0;i<vec.length;i++)vec[i]+=x*((i===target)-exp[i]/sum)*.55;
 }
}
for(const k in weights)weights[k]=weights[k].map(x=>Math.round(x*45));
fs.writeFileSync('intents.js','// Korean character n-gram softmax model with interrogation-specific context features.\n(function(){\n"use strict";\nconst labels='+JSON.stringify(labels)+',weights='+JSON.stringify(weights)+';\n'+extract.toString()+'\n'+infer.toString()+'\nglobalThis.classifyQuestion=infer;\n})();\n');
console.log('train',docs.length,'features',Object.keys(weights).length,'bytes',fs.statSync('intents.js').size);

