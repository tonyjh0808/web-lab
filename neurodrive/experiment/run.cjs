"use strict";
// NeuroDrive와 같은 엔진을 화면 없이 실행한다. 추가 패키지는 필요 없다.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const engine = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, "../dist/engine.js");
require(engine);
const {Simulation, Track, courses} = globalThis.Drive;
const course = courses[0];
const track = new Track(course);
const seeds = [42, 43, 44, 45, 46];
const rates = [0, 0.1, 0.3];
const limit = 25;
const average = nums => nums.reduce((sum, x) => sum + x, 0) / nums.length;
const pct = x => (100 * x).toFixed(4);
const sha = crypto.createHash("sha256").update(fs.readFileSync(engine)).digest("hex");
console.log("engine.js SHA-256", sha);

function csv(name, rows) {
  const encode = value => {
    const s = String(value);
    return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  };
  const text = rows.map(row => row.map(encode).join(",")).join("\r\n");
  fs.writeFileSync(path.join(__dirname, name), "\uFEFF" + text + "\r\n", "utf8");
}
const history = [[
  "트랙", "시드", "돌연변이율(%)", "세대", "차량 수(대)", "최고 주행률(%)",
  "평균 주행률(%)", "완주 차량(대)", "최단 완주 시간(초)", "현재까지 첫 완주 세대"
]];
const summary = [[
  "돌연변이율(%)", "실험 횟수", "1세대 평균 주행률(%)", "10세대 평균 주행률(%)",
  "25세대 최고 주행률의 평균(%)", "25세대 평균 주행률(%)", "25세대 평균 완주 차량(대)",
  "25세대 이내 완주 성공 실험 수", "첫 완주 세대 평균(성공한 실험만)",
  ...seeds.map(seed => "첫 완주 세대(시드 " + seed + ")")
]];
const starts = new Map();
for (const rate of rates) {
  const runs = [];
  for (const seed of seeds) {
    const sim = new Simulation(track, {seed, mutation: rate});
    assert.equal(sim.cars.length, 100);
    // 각 확률에서 같은 시드로 시작하면 첫 세대 신경망이 완전히 같아야 한다.
    const initial = JSON.stringify(sim.cars.map(c => c.brain));
    if (!starts.has(seed)) starts.set(seed, initial);
    assert.ok(starts.get(seed) === initial, "초기 신경망 불일치");

    while (sim.history.length < limit) sim.step();
    const rows = sim.history;
    let first = null;
    for (const [i, row] of rows.entries()) {
      assert.equal(row.gen, i + 1);
      assert.equal(row.mutation, rate);
      assert.ok(row.best <= 1 && row.avg >= 0 && row.avg <= row.best + 1e-10);
      assert.ok(Number.isInteger(row.finished) && row.finished >= 0 && row.finished <= 100);
      assert.equal(row.best === 1, row.finished > 0);
      if (row.finished && first === null) first = row.gen;
      history.push([course.name, seed, rate * 100, row.gen, 100, pct(row.best), pct(row.avg),
        row.finished, row.time == null ? "" : row.time.toFixed(3), first ?? ""]);
    }
    runs.push({rows, first});
  }
  const meanAt = (g, key) => average(runs.map(r => r.rows[g - 1][key]));
  const successes = runs.map(r => r.first).filter(g => g !== null);
  const row = [rate * 100, seeds.length, pct(meanAt(1, "avg")), pct(meanAt(10, "avg")),
    pct(meanAt(limit, "best")), pct(meanAt(limit, "avg")), meanAt(limit, "finished").toFixed(1),
    successes.length, successes.length ? average(successes).toFixed(2) : "없음",
    ...runs.map(r => r.first ?? "없음")];
  summary.push(row);
  console.log(row.join(" | "));
}
assert.equal(history.length - 1, seeds.length * rates.length * limit);
csv("history.csv", history);
csv("summary.csv", summary);
console.log("CSV 작성 완료", history.length - 1, "개 세대 기록");
