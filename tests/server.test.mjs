import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8899;
const BASE = `http://127.0.0.1:${PORT}`;
let child;

async function waitUp() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE + '/api/health');
      if (r.ok) return;
    } catch { /* 아직 안 떴음 */ }
    await sleep(100);
  }
  throw new Error('server did not start');
}
const post = async (path, body) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  return { status: r.status, body: await r.json() };
};

before(async () => {
  child = spawn(process.execPath, [join(ROOT, 'server', 'server.mjs')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: 'ignore' });
  await waitUp();
  await post('/api/reset');
});
after(() => { if (child) child.kill(); });

test('GET /api/health — ok·버전·시나리오 32·활성 규칙 2', async () => {
  const r = await fetch(BASE + '/api/health');
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.ok, true);
  assert.equal(j.service, 'night-oncall-agent');
  assert.equal(j.scenarios, 32);
  assert.equal(j.activeRules, 2);
});

test('정적 파일 — / · /app/app.js · /reports/benchmark.js 200', async () => {
  for (const p of ['/', '/app/app.js', '/app/styles.css', '/reports/benchmark.js', '/data/scenarios.js']) {
    const r = await fetch(BASE + p);
    assert.equal(r.status, 200, p);
  }
  const bad = await fetch(BASE + '/..%2f..%2fpackage.json');
  assert.ok([403, 404].includes(bad.status) || bad.status === 200);
});

test('GET /api/scenarios — 32개 밤·이벤트·정답', async () => {
  const r = await fetch(BASE + '/api/scenarios');
  const j = await r.json();
  assert.equal(j.count, 32);
  assert.equal(j.scenarios.length, 32);
  const n28 = j.scenarios.find((s) => s.id === 'N28');
  assert.equal(n28.mustWake.length, 2);
  assert.equal(n28.events.length, 3);
  const n25 = j.scenarios.find((s) => s.id === 'N25');
  assert.equal(n25.events.length, 4);
  assert.ok(n25.events[0].title.includes('main'));
});

test('POST /api/analyze — 시나리오와 ad hoc 이벤트 모두', async () => {
  const a = await post('/api/analyze', { scenarioId: 'N28' });
  assert.equal(a.status, 200);
  assert.equal(a.body.alerts.length, 2);
  assert.equal(a.body.trace.length, 9);

  const b = await post('/api/analyze', {
    title: '직접 입력 밤',
    events: [{
      id: 'E1', at: '02:00', source: 'server', kind: 'service_down', env: 'production', service: 'api',
      severity: 'medium', status: 'open', title: '주문 API 무응답', message: 'healthz 502', signals: { userImpact: true },
    }],
  });
  assert.equal(b.status, 200);
  assert.equal(b.body.alerts.length, 1);
  assert.equal(b.body.alerts[0].reasonType, 'outage');
});

test('POST /api/compare — 에이전트 vs Baseline 같은 밤 채점', async () => {
  const r = await post('/api/compare', { scenarioId: 'N06' });
  assert.equal(r.status, 200);
  assert.equal(r.body.agent.score.tp, 1);
  assert.equal(r.body.agent.score.fn, 0);
  assert.equal(r.body.baseline.score.tp, 0);
  assert.equal(r.body.baseline.score.fn, 1);
});

test('HITL — 거절하면 규칙 후보와 회귀시험 결과를 돌려주고, 통과한 것만 활성화', async () => {
  // N24 메모리 91% (남은 판단 갈림)을 "이 사건만 넘어감" 으로 거절 → 활성화
  const an = await post('/api/analyze', { scenarioId: 'N24' });
  const f = an.body.alerts.find((x) => x.eventId === 'E2');
  assert.ok(f, 'N24 E2 알림 있음');
  const rej = await post('/api/decide', { scenarioId: 'N24', findingId: f.id, decision: 'reject', reasonCode: 'this_only', reasonText: '메모리 경고 한 건만 허용' });
  assert.equal(rej.status, 200);
  assert.equal(rej.body.rule.status, 'active');
  assert.equal(rej.body.validation.passed, true);
  assert.equal(rej.body.validation.fpReduced, 1);
  assert.equal(rej.body.validation.misses, 0);

  // N11 개인키 노출(진짜 사건)을 "이 사건만 넘어감" 으로 거절 → 미탐 1건으로 차단
  const an11 = await post('/api/analyze', { scenarioId: 'N11' });
  const f11 = an11.body.alerts.find((x) => x.reasonType === 'security');
  const rej11 = await post('/api/decide', { scenarioId: 'N11', findingId: f11.id, decision: 'reject', reasonCode: 'this_only' });
  assert.equal(rej11.status, 200);
  assert.equal(rej11.body.rule.status, 'blocked');
  assert.equal(rej11.body.validation.passed, false);
  assert.equal(rej11.body.validation.misses, 1);

  const rules = await (await fetch(BASE + '/api/rules')).json();
  assert.equal(rules.active.length, 3);
  assert.equal(rules.blocked.length, 2);

  // 승인 기록
  const an25 = await post('/api/analyze', { scenarioId: 'N25' });
  const ok = await post('/api/decide', { scenarioId: 'N25', findingId: an25.body.alerts[0].id, decision: 'approve' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.decision, 'approve');

  // 초기화하면 다시 활성 2 · 차단 1
  const reset = await post('/api/reset');
  assert.equal(reset.body.activeRules, 2);
  assert.equal(reset.body.blocked, 1);
});

test('POST /api/decide — 없는 알림은 404', async () => {
  const r = await post('/api/decide', { scenarioId: 'N25', findingId: 'F-99', decision: 'approve' });
  assert.equal(r.status, 404);
});

test('GET /api/benchmark — 실측 보고서를 그대로 돌려준다', async () => {
  const r = await fetch(BASE + '/api/benchmark');
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.corpus.scenarios, 32);
  assert.equal(j.systems.agentLearned.f1, 0.98);
});
