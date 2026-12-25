import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeNight, classifyEvent, deriveSignals, ruleMatches, STATE_MACHINE, RUNBOOK,
  OUTAGE_KINDS, MAINBLOCK_KINDS, SECURITY_KINDS, ADVISORY_KINDS, CAPACITY_KINDS, impactOf,
} from '../engine/triage.js';
import { SCENARIOS } from '../data/scenarios.js';
import { evaluate, predictionsFromResult } from '../engine/evaluate.js';
import { squeeze } from '../engine/text.js';

const sc = (id) => SCENARIOS.find((s) => s.id === id);
const ev = (id, eventId = 'E1') => sc(id).events.find((e) => e.id === eventId);

test('deriveSignals — 이력에 통과가 있으면 flake·자동 복구로 본다', () => {
  const sig = deriveSignals({ source: 'ci', kind: 'test_failed', env: 'production', branch: 'main', status: 'failing', severity: 'high', history: [{ outcome: 'failed' }, { outcome: 'passed' }] });
  assert.equal(sig.autoRecovered, true);
  assert.equal(sig.transient, true);
});

test('deriveSignals — status recovered/resolved 는 자동 복구', () => {
  assert.equal(deriveSignals({ source: 'server', kind: 'cpu_spike', env: 'production', status: 'resolved' }).autoRecovered, true);
  assert.equal(deriveSignals({ source: 'server', kind: 'service_down', env: 'production', status: 'recovered' }).autoRecovered, true);
  assert.equal(deriveSignals({ source: 'server', kind: 'service_down', env: 'production', status: 'open' }).autoRecovered, false);
});

test('deriveSignals — blockedByWaf·externalScan·bot_scan 은 봇 스캔', () => {
  assert.equal(deriveSignals({ source: 'security', kind: 'login_bruteforce', signals: { blockedByWaf: true } }).botScan, true);
  assert.equal(deriveSignals({ source: 'security', kind: 'bot_scan' }).botScan, true);
  assert.equal(deriveSignals({ source: 'security', kind: 'waf_block' }).botScan, true);
  assert.equal(deriveSignals({ source: 'security', kind: 'secret_leak', signals: { dataExposure: true } }).botScan, false);
});

test('deriveSignals — 사용자 영향(5xx·영향 사용자·service_down)과 노출 위험', () => {
  assert.equal(deriveSignals({ source: 'server', kind: 'error_rate_spike', env: 'production', signals: { http5xxRate: 0.07 } }).userImpact, true);
  assert.equal(deriveSignals({ source: 'server', kind: 'error_rate_spike', env: 'production', signals: { http5xxRate: 0.01 } }).userImpact, false);
  assert.equal(deriveSignals({ source: 'security', kind: 'secret_leak', status: 'open' }).exposure, true);
  assert.equal(deriveSignals({ source: 'security', kind: 'secret_leak', status: 'blocked' }).exposure, false);
});

test('classifyEvent — Q1 중복은 다른 어떤 신호보다 먼저 조용히', () => {
  const c = classifyEvent(ev('N21', 'E1'));
  assert.equal(c.disposition, 'quiet');
  assert.equal(c.quietClass, 'duplicate');
  assert.equal(c.runbookId, 'Q1');
});

test('classifyEvent — Q2 일시 flake·자동 복구', () => {
  assert.equal(classifyEvent(ev('N16', 'E1')).quietClass, 'transient');
  assert.equal(classifyEvent(ev('N05', 'E2')).quietClass, 'transient');
  assert.equal(classifyEvent(ev('N21', 'E3')).quietClass, 'transient');
});

test('classifyEvent — Q3 외부 봇 스캔·WAF 차단', () => {
  for (const [id, eid] of [['N03', 'E2'], ['N17', 'E1'], ['N17', 'E3'], ['N12', 'E2'], ['N05', 'E3']]) {
    const c = classifyEvent(ev(id, eid));
    assert.equal(c.quietClass, 'bot_scan', `${id}/${eid}`);
    assert.equal(c.runbookId, 'Q3');
  }
});

test('classifyEvent — Q4 메인 배포와 무관한 브랜치 실패', () => {
  assert.equal(classifyEvent(ev('N01', 'E2')).quietClass, 'non_main_branch');
  assert.equal(classifyEvent(ev('N16', 'E2')).quietClass, 'non_main_branch');
  assert.equal(classifyEvent(ev('N28', 'E1')).disposition, 'alert');
});

test('classifyEvent — Q5 권고·비차단 알림(의존성·중간 취약점·린트·인증서 7일 초과·비운영 백업)', () => {
  for (const [id, eid] of [['N02', 'E2'], ['N04', 'E2'], ['N10', 'E2'], ['N18', 'E2'], ['N19', 'E1'], ['N19', 'E4'], ['N25', 'E4']]) {
    assert.equal(classifyEvent(ev(id, eid)).quietClass, 'advisory', `${id}/${eid}`);
  }
});

test('classifyEvent — Q6 낮은 위험·정보성', () => {
  assert.equal(classifyEvent(ev('N20', 'E1')).quietClass, 'low_severity');
  assert.equal(classifyEvent(ev('N20', 'E2')).quietClass, 'advisory');
  assert.equal(classifyEvent(ev('N27', 'E3')).quietClass, 'low_severity');
});

test('classifyEvent — W1 메인 빌드 차단(빌드·시험·배포 실패, main·자동 복구 아님)', () => {
  for (const [id, eid] of [['N01', 'E1'], ['N02', 'E1'], ['N03', 'E1'], ['N04', 'E1'], ['N05', 'E1'], ['N30', 'E1']]) {
    const c = classifyEvent(ev(id, eid));
    assert.equal(c.disposition, 'alert', `${id}/${eid}`);
    assert.equal(c.reasonType, 'mainblock');
    assert.equal(c.runbookId, 'W1');
  }
});

test('classifyEvent — W2 운영 서비스 장애(운영 + 사용자 영향 + 자동 복구 아님)', () => {
  for (const [id, eid] of [['N06', 'E1'], ['N07', 'E1'], ['N08', 'E1'], ['N09', 'E1'], ['N10', 'E1'], ['N31', 'E1'], ['N32', 'E1']]) {
    const c = classifyEvent(ev(id, eid));
    assert.equal(c.reasonType, 'outage', `${id}/${eid}`);
    assert.equal(c.runbookId, 'W2');
  }
  // 운영이 아니면 깨우지 않는다 → 판단 갈림
  assert.equal(classifyEvent(ev('N22', 'E1')).reasonType, 'gray');
});

test('classifyEvent — W3 운영 보안 유출(비밀·데이터·비인가·실제 악용 치명 취약점)', () => {
  for (const [id, eid] of [['N11', 'E1'], ['N12', 'E1'], ['N13', 'E1'], ['N14', 'E1'], ['N15', 'E1'], ['N27', 'E1'], ['N29', 'E1']]) {
    const c = classifyEvent(ev(id, eid));
    assert.equal(c.reasonType, 'security', `${id}/${eid}`);
    assert.equal(c.runbookId, 'W3');
  }
});

test('classifyEvent — 판단 갈림: 스테이징 장애와 운영 자원 경고', () => {
  for (const [id, eid] of [['N22', 'E1'], ['N23', 'E1'], ['N23', 'E2']]) {
    const c = classifyEvent(ev(id, eid));
    assert.equal(c.reasonType, 'gray');
    assert.equal(c.grayClass, 'staging_incident');
    assert.equal(c.runbookId, 'G1');
    assert.equal(c.confidence, 'low');
  }
  for (const [id, eid] of [['N24', 'E1'], ['N24', 'E2']]) {
    const c = classifyEvent(ev(id, eid));
    assert.equal(c.grayClass, 'capacity_warning');
  }
});

test('impactOf — 메인 배포 차단·운영 사용자 영향·노출은 high, 자동 복구·차단 스캔은 낮춘다', () => {
  const v1 = ev('N01', 'E1');
  assert.equal(impactOf(v1, deriveSignals(v1)).level, 'high');
  const v2 = ev('N05', 'E2');
  assert.equal(impactOf(v2, deriveSignals(v2)).level, 'low');
  const v3 = ev('N24', 'E1');
  assert.equal(impactOf(v3, deriveSignals(v3)).level, 'medium');
});

test('analyzeNight — trace 는 9단계 도구 호출과 데이터를 남긴다', () => {
  const res = analyzeNight(sc('N25'), { rules: [] });
  assert.deepEqual(res.trace.map((t) => t.tool), [
    'normalize_events', 'classify_source', 'extract_signals', 'assess_impact', 'check_flake',
    'match_runbook', 'classify_event', 'apply_policy', 'escalate_hitl',
  ]);
  assert.ok(res.trace.every((t) => typeof t.detail === 'string' && t.detail.length > 0 && t.data && typeof t.ms === 'number'));
  assert.equal(res.trace[0].seq, 1);
  assert.ok(res.latencyMs >= 0);
});

test('상태 머신 — 알림은 wake_pending, 조용히는 digest 로 끝나고 전이는 표에만 있다', () => {
  const res = analyzeNight(sc('N25'), { rules: [] });
  const alert = res.findings.find((f) => f.eventId === 'E1');
  const quiet = res.findings.find((f) => f.eventId === 'E2');
  assert.equal(alert.state, 'wake_pending');
  assert.deepEqual(alert.states, ['ingested', 'normalized', 'signalized', 'scored', 'triaged', 'policy_checked', 'wake_pending']);
  assert.equal(quiet.state, 'digest');
  assert.equal(quiet.states[quiet.states.length - 1], 'digest');
  assert.ok(STATE_MACHINE.transitions.policy_checked.includes('wake_pending'));
  assert.ok(STATE_MACHINE.transitions.policy_checked.includes('digest'));
  assert.ok(STATE_MACHINE.transitions.digest.length === 0);
  assert.ok(!STATE_MACHINE.transitions.ingested.includes('wake_pending'));
});

test('analyzeNight — N25: 1건 깨움 + 3건 아침 요약, 요약 숫자가 맞는다', () => {
  const res = analyzeNight(sc('N25'), { rules: [] });
  assert.equal(res.alerts.length, 1);
  assert.equal(res.alerts[0].eventId, 'E1');
  assert.equal(res.alerts[0].reasonType, 'mainblock');
  assert.equal(res.quies.length, 3);
  assert.deepEqual(res.quies.map((f) => f.eventId).sort(), ['E2', 'E3', 'E4']);
  assert.equal(res.summary.events, 4);
  assert.equal(res.summary.wake, 1);
  assert.equal(res.summary.gray, 0);
  assert.equal(res.summary.digest, 3);
  assert.equal(res.summary.rulesApplied, 0);
});

test('analyzeNight — N28: 한 밤에 두 사건(메인 빌드 차단 + 운영 지연)을 모두 깨운다', () => {
  const res = analyzeNight(sc('N28'), { rules: [] });
  assert.equal(res.alerts.length, 2);
  assert.deepEqual(res.alerts.map((f) => `${f.eventId}:${f.reasonType}`).sort(), ['E1:mainblock', 'E2:outage']);
});

test('analyzeNight — 조용히 넘길 밤(N16–N21)은 알림이 0건', () => {
  for (const id of ['N16', 'N17', 'N18', 'N19', 'N20', 'N21']) {
    const res = analyzeNight(sc(id), { rules: [] });
    assert.equal(res.alerts.length, 0, `${id} 알림 없음`);
    assert.ok(res.quies.length >= 3, `${id} 아침 요약`);
    assert.ok(res.quies.every((f) => f.quietReason && f.quietReason.length > 0), `${id} 이유 있음`);
  }
});

test('analyzeNight — 판단 갈림 밤(N22–N24)은 gray 알림만 5건 낸다', () => {
  const all = ['N22', 'N23', 'N24'].flatMap((id) => analyzeNight(sc(id), { rules: [] }).alerts);
  assert.equal(all.length, 5);
  assert.ok(all.every((f) => f.reasonType === 'gray'));
  assert.deepEqual(all.map((f) => f.grayClass).sort(), ['capacity_warning', 'capacity_warning', 'staging_incident', 'staging_incident', 'staging_incident']);
});

test('analyzeNight — 기본 규칙만으로 32개 밤의 정답 사건을 모두 잡는다 (재현율 1, 미탐 0)', () => {
  let tp = 0, fn = 0, fp = 0;
  for (const s of SCENARIOS) {
    const res = analyzeNight(s, { rules: [] });
    const ev = evaluate(predictionsFromResult(res), s.mustWake);
    tp += ev.tp; fn += ev.fn; fp += ev.fp;
  }
  assert.equal(fn, 0);
  assert.equal(tp, SCENARIOS.reduce((a, s) => a + s.mustWake.length, 0));
  assert.equal(fp, 5);
});

test('analyzeNight — 신호가 하나도 없는 빈 밤은 조용히 비어 있다', () => {
  const res = analyzeNight({ id: 'adhoc', title: '빈 밤', events: [] });
  assert.equal(res.findings.length, 0);
  assert.equal(res.alerts.length, 0);
  assert.equal(res.summary.events, 0);
  assert.equal(res.trace.length, 9);
});

test('ruleMatches — exact 규칙은 그 밤·그 사건 한 건에만, 분류 규칙은 같은 분류 전체에', () => {
  const res = analyzeNight(sc('N24'), { rules: [] });
  const disk = res.alerts.find((f) => f.eventId === 'E1');
  const mem = res.alerts.find((f) => f.eventId === 'E2');
  const exact = { scope: { exact: true, scenarioId: 'N24', reasonType: 'gray', grayClass: 'capacity_warning', quoteSq: squeeze(disk.quote) } };
  assert.equal(ruleMatches(exact, disk, 'N24'), true);
  assert.equal(ruleMatches(exact, mem, 'N24'), false);
  assert.equal(ruleMatches(exact, disk, 'N22'), false);
  assert.equal(ruleMatches({ scope: { scenarioId: 'N24', reasonType: 'gray', grayClass: 'capacity_warning' } }, disk, 'N24'), true);
  assert.equal(ruleMatches({ scope: { scenarioId: 'N24', reasonType: 'gray', grayClass: 'capacity_warning' } }, mem, 'N24'), true);
  assert.equal(ruleMatches({ scope: { scenarioId: 'N22', reasonType: 'gray', grayClass: 'capacity_warning' } }, disk, 'N24'), false);
  assert.equal(ruleMatches({ scope: { reasonType: 'gray', grayClass: 'staging_incident' } }, disk, 'N24'), false);
  assert.equal(ruleMatches({ scope: { reasonType: 'outage' } }, disk, 'N24'), false);
});

test('RUNBOOK 표 — 억제 6종(Q1–Q6) · 깨움 3종(W1–W3) · 판단 갈림 1종(G1)', () => {
  assert.deepEqual(RUNBOOK.map((r) => r.id), ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'W1', 'W2', 'W3', 'G1']);
  assert.equal(RUNBOOK.filter((r) => r.kind === 'quiet').length, 6);
  assert.equal(RUNBOOK.filter((r) => r.kind === 'wake').length, 3);
  assert.deepEqual(OUTAGE_KINDS.length, 5);
  assert.deepEqual(MAINBLOCK_KINDS, ['build_failed', 'test_failed', 'deploy_failed']);
  assert.deepEqual(SECURITY_KINDS, ['secret_leak', 'data_exfil', 'unauthorized_access']);
  assert.deepEqual(ADVISORY_KINDS, ['dependency_alert', 'vuln_medium', 'lint_failed']);
  assert.deepEqual(CAPACITY_KINDS, ['disk_full', 'memory_pressure', 'cpu_spike']);
});

test('결정성 — 같은 입력·같은 규칙이면 몇 번을 돌려도 같은 결과', () => {
  const a = analyzeNight(sc('N25'), { rules: [] });
  const b = analyzeNight(sc('N25'), { rules: [] });
  const strip = (r) => JSON.stringify({ f: r.findings, t: r.trace.map((x) => x.detail) });
  assert.equal(strip(a), strip(b));
  assert.deepEqual(a.summary, b.summary);
});
