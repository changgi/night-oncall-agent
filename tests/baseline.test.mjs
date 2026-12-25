import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baselineAnalyze, KEYWORD_RE } from '../engine/baseline.js';
import { evaluate, predictionsFromResult, predictionsFromBaseline, round3 } from '../engine/evaluate.js';
import { analyzeNight } from '../engine/triage.js';
import { SCENARIOS } from '../data/scenarios.js';

const sc = (id) => SCENARIOS.find((s) => s.id === id);
const ev = (id, eventId = 'E1') => sc(id).events.find((e) => e.id === eventId);

test('Baseline — critical·high 는 무조건 깨운다', () => {
  const out = baselineAnalyze({ events: [{ id: 'E1', source: 'security', kind: 'bot_scan', severity: 'critical', status: 'blocked', title: '외부 봇', message: '차단됨', signals: { blockedByWaf: true, externalScan: true } }] });
  assert.equal(out.wakes.length, 1);
  assert.equal(out.wakes[0].reason, 'severity');
});

test('Baseline — 제목·본문에 장애·실패·유출 같은 낱말이 있으면 깨운다', () => {
  assert.ok(KEYWORD_RE.test('운영 API 장애 발생'));
  const out = baselineAnalyze({ events: [{ id: 'E1', source: 'server', kind: 'service_down', severity: 'medium', title: '주문 API 장애', message: '...', signals: {} }] });
  assert.equal(out.wakes.length, 1);
  assert.equal(out.wakes[0].reason, 'keyword');
});

test('Baseline — 중간 심각도·키워드 없는 진짜 장애(N06)는 놓친다', () => {
  const out = baselineAnalyze(sc('N06'));
  assert.equal(out.wakes.some((w) => w.eventId === 'E1'), false);
  const ev01 = ev('N06', 'E1');
  assert.equal(ev01.severity, 'medium');
  assert.equal(KEYWORD_RE.test(`${ev01.title} ${ev01.message}`), false);
});

test('Baseline — 자동 복구된 워커·봇 스캔·기능 브랜치처럼 조용한 이벤트도 깨운다(오탐)', () => {
  const out = baselineAnalyze(sc('N05'));
  assert.equal(out.wakes.some((w) => w.eventId === 'E2'), true);
  const out16 = baselineAnalyze(sc('N16'));
  assert.equal(out16.wakes.length, 3);
});

test('Baseline — 채점하면 진짜 장애를 놓치고 오탐이 많다', () => {
  let tp = 0, fp = 0, fn = 0;
  for (const s of SCENARIOS) {
    const base = baselineAnalyze(s);
    const evv = evaluate(predictionsFromBaseline(base), s.mustWake);
    tp += evv.tp; fp += evv.fp; fn += evv.fn;
  }
  assert.equal(tp, 17);
  assert.equal(fp, 40);
  assert.equal(fn, 8);
});

test('evaluate — 정밀도·재현율·F1·오알람률 산식', () => {
  const r = evaluate([{ eventId: 'E1', type: 'outage' }, { eventId: 'E2', type: 'gray' }], [{ event: 'E1', type: 'outage' }]);
  assert.equal(r.tp, 1);
  assert.equal(r.fp, 1);
  assert.equal(r.fn, 0);
  assert.equal(round3(r.precision), 0.5);
  assert.equal(r.recall, 1);
  assert.equal(round3(r.f1), 0.667);
  assert.equal(r.falseAlarmRate, 0.5);
});

test('evaluate — 같은 사건이라도 이유 유형이 다르면 맞춘 것으로 세지 않는다', () => {
  const r = evaluate([{ eventId: 'E1', type: 'outage' }], [{ event: 'E1', type: 'mainblock' }]);
  assert.equal(r.tp, 0);
  assert.equal(r.fn, 1);
});

test('evaluate — baseline 의 any 유형은 사건만 같으면 맞춘다', () => {
  const r = evaluate([{ eventId: 'E1', type: 'any' }], [{ event: 'E1', type: 'security' }]);
  assert.equal(r.tp, 1);
});

test('evaluate — 정답이 없고 알림도 없으면 만점(정밀도 1·재현율 1)', () => {
  const r = evaluate([], []);
  assert.equal(r.tp, 0); assert.equal(r.fp, 0); assert.equal(r.fn, 0);
  assert.equal(r.precision, 1); assert.equal(r.recall, 1); assert.equal(r.f1, 1);
});

test('predictions — 에이전트 예측은 이벤트·이유 유형을 싣고, Baseline 예측은 any 유형', () => {
  const res = analyzeNight(sc('N25'), { rules: [] });
  const preds = predictionsFromResult(res);
  assert.equal(preds.length, 1);
  assert.equal(preds[0].eventId, 'E1');
  assert.equal(preds[0].type, 'mainblock');
  const bp = predictionsFromBaseline(baselineAnalyze(sc('N25')));
  assert.ok(bp.length >= 1);
  assert.ok(bp.every((p) => p.type === 'any'));
});
