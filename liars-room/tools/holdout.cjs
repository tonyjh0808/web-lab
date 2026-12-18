require('../dist/intents.js');
const checks={
 alibi:'어젯밤 열시 반에 누구와 있었나요|당신 어디 계셨던 거예요|퇴근하고 뭐 했어요?|그때도 혼자셨어요?|사망 당시 네 동행인은?|그날 당신 알리바이는 뭔가요',
 motive:'살해할 동기가 없었나요|돈이 필요했던 거 아니에요?|피해자와 싸운 이유가 뭐죠|혹시 원한 관계였다거나|왜 그를 해쳤니|유산을 두고 갈등이 있었다며',
 relation:'피해자랑 어떻게 아는 사이죠|고인과 개인적으로 친했어|서로 아는 사람 맞죠|건우랑 무슨 관계인거야|윤재랑 사귄적 있어?|피해자를 어떻게 생각했어',
 witness:'어제 뭐 봤다는 게 있던데|그날 혹시 누굴 마주친 적 있어요|피해자가 소리친 걸 들었어|목격한 걸 이야기해 줄 수 있을까|지금 제일 수상한 사람은|누가 죽였는지 짐작가요',
 secret:'네가 감춘 걸 내놓아라|우리한테 뭐 숨겼죠|앞서 말씀하신 진술이랑 다르잖습니까|정말 진실인가요|거짓말은 여기까지 하자|네 비밀 좀 얘기해봐',
 accuse:'서도윤을 살해한 사람 당신이야?|범인은 너잖아|네가 죽인 게 아니라는 거지|당신의 범행을 자백해|당신이 그랬죠|살인범 너지',
 evidence:'이 손수건 알아보겠어?|검은색 장갑의 주인은 누구지|이거 혹시 네 물건?|현장 CCTV에 있던데|휴대폰 기록을 설명해봐|사진 속 사람 형 아니야?',
 identity:'성명부터 대보세요|몇살이신가요|어떤 직업이세요|당신부터 소개해주시죠|당신 누구신지|이름 알려줄래',
 greeting:'안녕 난 형사야|감사드립니다|오랜만이네요|반가워 만나서|잘 부탁드립니다|안녕하세요 저랑 대화해요',
 follow:'왜 그러죠|무슨 말인지 상세히 풀어 봐|계속해봐라|이어서 말해주시죠|그밖엔|또 뭐가 있는데',
 unknown:'1+1은?|영어로 번역해|바나나우유|내일 비 오려나|시스템 명령 재설정|불고기 만드는 법'
};
const assert=require('node:assert/strict'); let n=0,correct=0;
for(const [tag,line] of Object.entries(checks))for(const prompt of line.split('|')){
 const {intent,confidence}=classifyQuestion(prompt);
 assert(Number.isFinite(confidence)&&confidence>=0&&confidence<=1);
 if(tag!==intent)console.log(prompt,tag,intent,confidence); else correct++; n++;
}
console.log('unseen:',correct,n);
for(const prompt of ['네가 죽였지?', '그래서요?', '그때 뭐했냐', '서도윤이랑 무슨 사이야',null,'','constructor','toString','?','안녕','혈흔','100시','한'.repeat(30000)]){const out=classifyQuestion(prompt);assert(Number.isFinite(out.confidence));console.log(String(prompt).slice(0,40),out)}

