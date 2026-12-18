"use strict";
// Questions about the preceding expression use only this person's visible turns.
function reactionQuestion(text,logs,i){
 const face=expressionFor(logs);
 const topic=/시선|눈을피|눈피|어딜봐|딴데|옆을보/.test(text)?"wary":
   /웃어|웃지|웃는|웃고|미소|웃음|웃겨/.test(text)?"relieved":
   /화나|화났|화내|노려|인상쓰|짜증|화가나|화가났/.test(text)?"angry":
   /울어|우는|눈물|울고|고개를숙|슬퍼|슬프/.test(text)?"sad":
   /놀라|놀랐|당황|화들짝/.test(text)?"shocked":null;
 if(!topic||topic!==face)return "";
 const lines={
  wary:["눈을 피했나요? 머릿속으로 그날 일정을 다시 넘겨 보고 있었습니다.","문 쪽을 봤습니다. 여기 앉아서도 출입구부터 살피는 건 버릇입니다.","눈을 보고 얘기하면 자꾸 말이 꼬여서요.","사람 눈 좀 피했다고 거짓말이 되는 건 아니잖소.","카메라가 어디 있나 봤어요. 찍히는 쪽은 영 불편하네요."],
  angry:["제가 지켜 온 게 한순간에 무너졌는데 평정심을 유지하기가 쉽겠어요?","목소리를 높인 건 사과하겠습니다. 저도 참는 데 한계가 있습니다.","제 말을 처음부터 안 믿으시는 것 같아서요.","언성을 높인 건 미안하오. 오늘은 영 감정이 앞서는구먼.","어떤 표정을 지어도 의심부터 하시잖아요."],
  relieved:["긴장이 풀리니까 저도 모르게 웃었나 봅니다.","웃을 일이 아니라는 건 압니다. 숨 좀 돌렸을 뿐입니다.","긴장하면 가끔 웃어요. 이상하게 들리겠지만요.","이런 자리에서 웃음이 나올 줄은 나도 몰랐소.","버릇이에요. 렌즈 앞에서 저도 모르게 웃었네요."],
  shocked:["거기까지 짚으실 줄은 몰랐습니다.","예상 못 한 질문이었습니다. 잠깐 생각 좀 하겠습니다.","갑자기 그 얘기가 나와서요. 심장이 아직도 뛰어요.","허, 형사가 사람 놀라게 하는 재주가 있군.","제가 그렇게 티가 났어요? 전혀 예상 못 했거든요."],
  sad:["내일 일정표에도 대표님 이름이 그대로 있습니다. 그게 생각났어요.","제가 지켜야 할 분이었습니다. 잠깐만 시간을 주십시오.","그분과 마지막으로 나눈 말이 자꾸 떠올라요.","태석이랑 함께한 세월이 얼마인데… 잠깐만 기다려 주시오.","오늘 찍은 사진을 다시 볼 자신이 없어요."]
 };
 return lines[face][i];
}
// Derive a reaction solely from what the player has already seen.
// Older saves contain these turns, so they don't need to be migrated.
const expressionText = {
 neutral:"평소 표정", wary:"시선을 피한다", shocked:"놀라 눈을 크게 뜬다",
 angry:"미간을 찌푸리고 노려본다", sad:"침통하게 눈을 내리깐다", relieved:"긴장이 풀려 미소 짓는다"
};
function expressionFor(logs, index=logs.length-1){
 const m=logs[index];
 if(!m)return "neutral";
 const previous=logs[index-1];
 const again=previous && previous.tag===m.tag;
 if(m.break)return "sad";
 if(m.ev!=null){
   if(previous?.ev===m.ev)return "wary";
   return ["wary","shocked","wary","shocked","shocked","sad"][m.ev] || "neutral";
 }

 if(previous?.break && ["alibi","witness","motive","last","challenge","accuse"].includes(m.tag))return "sad";
 switch(m.tag){
   case "thanks":case "trust":case "greeting":return "relieved";
   case "alibi":return again?"angry":"wary";
   case "accuse":return "angry";
   case "challenge":return again?"angry":"shocked";
   case "witness":return previous?.tag==="alibi"?"neutral":"wary";
   case "relation":case "last":case "scene":return "sad";
   case "motive":return again?"sad":"angry";
   case "secret":return again||previous?.tag==="trust"?"sad":"shocked";
   case "pass":case "badge":case "recording":case "sound":return "shocked";
   case "person":case "suspect":case "evidence":case "evasive":case "mood":return "wary";
   case "unknown":return again?"wary":"neutral";
   default:return "neutral";
 }
}

