import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRuleCandidate, validateCandidate, learnFromEpisodes, nextRuleId } from '../engine/policy.js';
import { analyzeNight, ruleMatches } from '../engine/triage.js';
import { SCENARIOS, LEARNING_EPISODES } from '../data/scenarios.js';
import { evaluate, predictionsFromResult } from '../engine/evaluate.js';

const sc = (id) => SCENARIOS.find((s) => s.id === id);
const fpOf = (rules) => SCENARIOS.reduce((a, s) => a + evaluate(predictionsFromResult(analyzeNight(s, { rules })), s.mustWake).fp, 0);
const fpWith = (rules, ids) => ids.reduce((a, id) => a + evaluate(predictionsFromResult(analyzeNight(sc(id), { rules })), sc(id).mustWake).fp, 0);

test('nextRuleId — 기존 번호 다음으로', () => {
  assert.equal(nextRuleId([]), 'R-1');
  assert.equal(nextRuleId([{ id: 'R-1' }, { id: 'R-3' }]), 'R-4');
});

test('buildRuleCandidate — staging_ok 는 "스테이징 장애" 분류 전체 규칙으로', () => {
  const res = analyzeNight(sc('N22'), { rules: [] });
  const f = res.alerts.find((x) => x.eventId === 'E1');
  const rule = buildRuleCandidate(f, 'staging_ok', '스테이징은 아침에', 'N22', []);
  assert.equal(rule.scope.reasonType, 'gray');
  assert.equal(rule.scope.grayClass, 'staging_incident');
  assert.equal(rule.scope.exact, undefined);
  assert.equal(rule.effect, 'quiet');
  assert.equal(rule.status, 'pending');
});

test('buildRuleCandidate — capacity_ok 는 자원 경고 분류 규칙으로', () => {
  const res = analyzeNight(sc('N24'), { rules: [] });
  const f = res.alerts.find((x) => x.eventId === 'E1');
  const rule = buildRuleCandidate(f, 'capacity_ok', '', 'N24', []);
  assert.equal(rule.scope.grayClass, 'capacity_warning');
  assert.equal(rule.scope.severity, undefined);
});

test('buildRuleCandidate — gray_ok 는 이 판단 갈림 분류·심각도에만', () => {
  const res = analyzeNight(sc('N24'), { rules: [] });
  const f = res.alerts.find((x) => x.eventId === 'E2');
  const rule = buildRuleCandidate(f, 'gray_ok', '', 'N24', []);
  assert.equal(rule.scope.reasonType, 'gray');
  assert.equal(rule.scope.grayClass, 'capacity_warning');
  assert.equal(rule.scope.severity, 'medium');
});

test('buildRuleCandidate — this_only 는 그 밤·그 사건 한 건에만 (quoteSq 포함)', () => {
  const res = analyzeNight(sc('N24'), { rules: [] });
  const disk = res.alerts.find((x) => x.eventId === 'E1');
  const mem = res.alerts.find((x) => x.eventId === 'E2');
  const rule = buildRuleCandidate(disk, 'this_only', '', 'N24', []);
  assert.equal(rule.scope.exact, true);
  assert.equal(rule.scope.scenarioId, 'N24');
  assert.ok(rule.scope.quoteSq.length > 0);
  assert.equal(ruleMatches(rule, disk, 'N24'), true);
  assert.equal(ruleMatches(rule, mem, 'N24'), false);
  assert.equal(ruleMatches(rule, disk, 'N22'), false);
});

test('validateCandidate — staging_ok: 오탐 3건 감소, 미탐 0건 → 통과', () => {
  const res = analyzeNight(sc('N22'), { rules: [] });
  const f = res.alerts.find((x) => x.eventId === 'E1');
  const rule = buildRuleCandidate(f, 'staging_ok', '', 'N22', []);
  const before = fpOf([]);
  const v = validateCandidate(rule, SCENARIOS, []);
  assert.equal(v.passed, true);
  assert.equal(v.fpBefore, before);
  assert.equal(v.fpAfter, before - 3);
  assert.equal(v.misses, 0);
  assert.equal(v.cases, 32);
  assert.equal(v.fpFixed.length, 3);
});

test('validateCandidate — this_only(운영 디스크 88%): 오탐 1건만 감소, 같은 밤의 메모리는 남는다 → 통과', () => {
  const r1 = buildRuleCandidate(analyzeNight(sc('N22'), { rules: [] }).alerts.find((x) => x.eventId === 'E1'), 'staging_ok', '', 'N22', []);
  const r1v = validateCandidate(r1, SCENARIOS, []);
  assert.equal(r1v.passed, true);
  r1.status = 'active';

  const res = analyzeNight(sc('N24'), { rules: [r1] });
  const disk = res.alerts.find((x) => x.eventId === 'E1');
  const rule = buildRuleCandidate(disk, 'this_only', '', 'N24', [r1]);
  const v = validateCandidate(rule, SCENARIOS, [r1]);
  assert.equal(v.passed, true);
  assert.equal(v.fpBefore, 2);
  assert.equal(v.fpAfter, 1);
  assert.equal(v.fpReduced, 1);
  assert.equal(v.misses, 0);
  rule.status = 'active';
  assert.equal(fpWith([r1, rule], ['N24']), 1);
});

test('validateCandidate — capacity_ok(자원 경고 전체)는 오탐 2건을 한 번에 내린다', () => {
  const r1 = buildRuleCandidate(analyzeNight(sc('N22'), { rules: [] }).alerts.find((x) => x.eventId === 'E1'), 'staging_ok', '', 'N22', []);
  r1.status = 'active';
  const cap = buildRuleCandidate(analyzeNight(sc('N24'), { rules: [r1] }).alerts.find((x) => x.eventId === 'E1'), 'capacity_ok', '', 'N24', [r1]);
  const v = validateCandidate(cap, SCENARIOS, [r1]);
  assert.equal(v.passed, true);
  assert.equal(v.fpBefore, 2);
  assert.equal(v.fpAfter, 0);
  assert.equal(v.misses, 0);
});

test('validateCandidate — 진짜 사건(N11 개인키 노출)을 넘기면 미탐 1건 → 차단', () => {
  const res = analyzeNight(sc('N11'), { rules: [] });
  const f = res.alerts.find((x) => x.reasonType === 'security');
  const rule = buildRuleCandidate(f, 'this_only', '', 'N11', []);
  const v = validateCandidate(rule, SCENARIOS, []);
  assert.equal(v.passed, false);
  assert.equal(v.misses, 1);
  assert.equal(v.missList[0].scenarioId, 'N11');
  assert.equal(v.missList[0].event, 'E1');
  assert.match(v.reason, /미탐 1건/);
});

test('validateCandidate — 고른 사유가 규칙이 된다: N11 에 staging_ok 를 골라도 스테이징 규칙이 되어 오탐 3건 감소 → 통과', () => {
  const res = analyzeNight(sc('N11'), { rules: [] });
  const f = res.alerts.find((x) => x.reasonType === 'security');
  const rule = buildRuleCandidate(f, 'staging_ok', '', 'N11', []);
  assert.equal(rule.scope.reasonType, 'gray');
  assert.equal(rule.scope.grayClass, 'staging_incident');
  const v = validateCandidate(rule, SCENARIOS, []);
  assert.equal(v.passed, true);
  assert.equal(v.fpReduced, 3);
  assert.equal(v.misses, 0);
});

test('validateCandidate — 깨움 알림에 gray_ok 를 골라도 판단 갈림 분류가 아니라 효과 없음 → 차단', () => {
  const res = analyzeNight(sc('N30'), { rules: [] });
  const f = res.alerts.find((x) => x.reasonType === 'mainblock');
  const rule = buildRuleCandidate(f, 'gray_ok', '', 'N30', []);
  assert.equal(rule.scope.reasonType, 'gray');
  const v = validateCandidate(rule, SCENARIOS, []);
  assert.equal(v.passed, false);
  assert.equal(v.fpReduced, 0);
});

test('learnFromEpisodes — 2건 활성(R-1, R-2) · 1건 차단(R-3), 차단 규칙은 판단에 쓰지 않는다', () => {
  const { activeRules, log } = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  assert.equal(activeRules.length, 2);
  assert.deepEqual(activeRules.map((r) => r.id), ['R-1', 'R-2']);
  const blocked = log.find((l) => !l.accepted);
  assert.equal(blocked.rule.id, 'R-3');
  assert.equal(blocked.rule.status, 'blocked');
  assert.equal(blocked.validation.misses, 1);
  // 차단된 규칙은 activeRules 에 없다 → N11 경고가 그대로 살아 있다
  const n11 = analyzeNight(sc('N11'), { rules: activeRules });
  assert.equal(n11.alerts.length, 1);
  assert.equal(n11.alerts[0].reasonType, 'security');
  assert.equal(n11.alerts[0].decision, 'pending');
  // 활성 규칙이 적용된 카드는 조용히 + 이유 표시
  const n22 = analyzeNight(sc('N22'), { rules: activeRules });
  assert.equal(n22.alerts.length, 0);
  const q = n22.quies.find((f) => f.eventId === 'E1');
  assert.ok(q && q.ruleId === 'R-1' && /스테이징 환경은 아침 요약으로/.test(q.quietReason));
  assert.equal(q.state, 'digest');
  // N24 는 메모리만 남는다
  const n24 = analyzeNight(sc('N24'), { rules: activeRules });
  assert.equal(n24.alerts.length, 1);
  assert.equal(n24.alerts[0].eventId, 'E2');
});

test('학습 후 전체 오탐은 1건(N24 메모리), 미탐 0건', () => {
  const { activeRules } = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  let fp = 0, fn = 0, tp = 0;
  for (const s of SCENARIOS) {
    const evv = evaluate(predictionsFromResult(analyzeNight(s, { rules: activeRules })), s.mustWake);
    fp += evv.fp; fn += evv.fn; tp += evv.tp;
  }
  assert.equal(tp, 25);
  assert.equal(fp, 1);
  assert.equal(fn, 0);
});

test('결정성 — 같은 입력·같은 규칙이면 몇 번을 돌려도 같은 결과', () => {
  const { activeRules } = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  const a = analyzeNight(sc('N24'), { rules: activeRules });
  const b = analyzeNight(sc('N24'), { rules: activeRules });
  assert.deepEqual(a.findings.map((f) => f.id), b.findings.map((f) => f.id));
  assert.deepEqual(a.summary, b.summary);
});
