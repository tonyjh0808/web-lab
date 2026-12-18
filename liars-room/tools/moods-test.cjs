"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../dist");
const scripts = ["intents", "cases", "voices", "interview", "expressions"];
const src = scripts.map(n => fs.readFileSync(path.join(root, n + ".js"), "utf8")).join("\n");
const load = new Function(src + "\nreturn {ask, proofs, round, prompts, CASES, IDS, expressionFor}");
const {ask, proofs, round, prompts, CASES, IDS, expressionFor} = load();
const restored = load().expressionFor;
const moods = new Set(["neutral", "wary", "angry", "relieved", "shocked", "sad"]);
const baseline = new Map();
const stats = {rounds: 0, turns: 0, retractions: 0, reloadedHistories: 0};

for (const scene of CASES.keys()) for (const killer of IDS) for (const order of [[1, 4], [4, 1]]) {
  const s = round(1, null, scene, killer);
  const timeline = IDS.map(() => []);
  const evidence = proofs(s);
  stats.rounds++;

  function turn(i, input, expected) {
    const answer = typeof input === "string" ? ask(s, i, input)
      : typeof input === "number" ? ask(s, i, evidence[input].question, input)
      : ask(s, i, input.title, input.ev, input.tag);
    assert.ok(answer, "Missing answer for " + JSON.stringify(input));
    const logs = s.logs[i];
    const context = [scene, i, order, logs.map(m => [m.tag, m.ev])];
    const key = JSON.stringify(context);
    const copy = structuredClone(logs);
    const mood = expressionFor(logs);
    assert.deepEqual(logs, copy, "History mutated " + key);
    assert.ok(moods.has(mood), "Unknown expression " + mood);
    if (expected) assert.equal(mood, expected, key);
    if (answer.break) {
      assert.equal(mood, "sad", key);
      stats.retractions++;
    } else if (!logs.some(m => m.break)) {
      // Hold the person and question sequence constant while rotating the culprit.
      if (!baseline.has(key)) baseline.set(key, mood);
      assert.equal(mood, baseline.get(key), "Expression leaked the culprit " + key);
    }
    timeline[i].push(mood);
    stats.turns++;
  }

  for (const i of IDS) {
    assert.equal(expressionFor(s.logs[i]), "neutral");
    const suggested = tag => {
      const option = prompts(s, i).find(p => p.tag === tag);
      assert.ok(option, "Missing suggested question " + tag);
      return option;
    };
    turn(i, order[0] === 1 ? "밤 10시 15분에 어디에 있었어요?" : suggested("alibi"), "wary");
    turn(i, "그때 정확히 어디에 있었죠?", "angry");
    turn(i, suggested("witness"));
    turn(i, "당신이 범인인가요?", "angry");
    turn(i, "괜찮아요. 천천히 말씀해 주세요.", "relieved");
    turn(i, suggested("motive"));
  }
  for (const i of IDS) {
    turn(i, 3, "shocked");
    turn(i, 3, "wary");
  }
  for (const i of IDS) for (const ev of order) turn(i, ev);
  assert.equal(s.logs[killer].at(-1).break, true);
  turn(killer, "다시 묻겠습니다. 그때 어디에 있었어요?", "sad");

  const saved = JSON.parse(JSON.stringify(s));
  for (const i of IDS) {
    const logs = saved.logs[i];
    const copy = structuredClone(logs);
    assert.equal(restored(logs), timeline[i].at(-1));
    assert.deepEqual(logs.map((_, index) => restored(logs, index)), timeline[i]);
    assert.deepEqual(logs, copy, "Replay changed saved messages");
    stats.reloadedHistories++;
  }
}
console.log("Expression checks passed", stats);
const checks=[
  ["10시 15분에 어디 있었어요?","wary","왜 시선을 피하세요?"],
  ["네가 죽였지?","angry","왜 화났어?"],
  ["천천히 말씀하세요.","relieved","왜 웃어?"],
  ["피해자를 마지막으로 본 게 언제야?","sad","왜 우는 거야?"],
  ["숨기는 게 있나요?","shocked","왜 놀랐어?"]
];
for(const i of IDS)for(const [q,kind,next] of checks){
  const s=round();
  const response=ask(s,i,q);
  assert.equal(expressionFor(s.logs[i]),kind,q);
  if(kind==="sad") assert.equal(response.tag,"last");
  assert.equal(ask(s,i,next).tag,"expression",next);
}
console.log("Expression follow-ups passed", checks.length*IDS.length);
