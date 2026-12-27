// 야간 당직관 — 화면 애플리케이션 (의존성 0, 브라우저에서 바로 실행)
// 모든 판단은 engine/triage.js 를 브라우저 안에서 돌려 얻는다. 서버가 없어도 GitHub Pages 에서 그대로 동작한다.
// 학습 규칙과 사람의 결정은 localStorage 에만 저장한다.

import { SCENARIOS, LEARNING_EPISODES } from '../data/scenarios.js';
import { analyzeNight, VERSION } from '../engine/triage.js';
import { baselineAnalyze } from '../engine/baseline.js';
import { evaluate, predictionsFromResult, predictionsFromBaseline } from '../engine/evaluate.js';
import { buildRuleCandidate, validateCandidate, learnFromEpisodes } from '../engine/policy.js';
import {
  REJECT_REASONS, QUIET_REASONS, REASON_LABELS, QUIET_LABELS, GRAY_LABELS,
  SOURCE_LABELS, ENV_LABELS, SEVERITY_LABELS, KIND_LABELS,
} from '../engine/lexicon.js';
import { BENCHMARK } from '../reports/benchmark.js';
import { escapeHtml } from '../engine/text.js';

const LS_KEY = 'night-oncall-state-v1';
const $ = (sel, root = document) => root.querySelector(sel);
const esc = escapeHtml;

const CAT_LABEL = { mainblock: '메인 빌드 차단', outage: '운영 서비스 장애', security: '운영 보안 유출', quiet: '조용히 넘길 밤', gray: '판단 갈림', mixed: '복합' };
const CAT_ORDER = ['mainblock', 'outage', 'security', 'quiet', 'gray', 'mixed'];

// ── 초기 상태: 스크립트 에피소드로 학습한 규칙(결정적)에서 시작한다 ──
function seed() {
  const learned = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  const blocked = learned.log.filter((l) => l.rule && !l.accepted).map((l) => l.rule);
  return { active: learned.activeRules, blocked, decisions: [] };
}

const state = {
  active: [], blocked: [], decisions: [],
  selected: 'N25', last: null, step: 0, rejectOpen: null, lastValidation: null, playing: null, timer: null, view: 'triage',
};

function loadSaved() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (Array.isArray(s.active) && Array.isArray(s.blocked)) {
        state.active = s.active; state.blocked = s.blocked; state.decisions = s.decisions || [];
        return;
      }
    }
  } catch { /* 저장본이 깨졌으면 초기 상태로 */ }
  const s = seed();
  state.active = s.active; state.blocked = s.blocked; state.decisions = s.decisions;
}
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify({ active: state.active, blocked: state.blocked, decisions: state.decisions })); } catch { /* 저장 불가 환경은 그냥 진행 */ }
}
function resetLearning() {
  const s = seed();
  state.active = s.active; state.blocked = s.blocked; state.decisions = s.decisions;
  state.lastValidation = null; state.rejectOpen = null;
  try { localStorage.removeItem(LS_KEY); } catch { /* noop */ }
  runSelected(); renderRules();
}

const scenarioById = (id) => SCENARIOS.find((s) => s.id === id);
const currentScenario = () => scenarioById(state.selected) || SCENARIOS[0];

// ────────────────────────────── 선별 화면 ──────────────────────────────

function shortTitle(s) {
  const parts = s.title.split(' — ');
  return parts.length > 1 ? parts.slice(1).join(' — ') : s.title;
}

function renderScenarioList() {
  const box = $('#scenario-list');
  let html = '';
  for (const cat of CAT_ORDER) {
    const items = SCENARIOS.filter((s) => s.category === cat);
    if (!items.length) continue;
    html += `<div class="group">${esc(CAT_LABEL[cat])} · ${items.length}</div>`;
    for (const s of items) {
      html += `<button type="button" class="scenario-item" data-scenario="${esc(s.id)}" aria-pressed="${s.id === state.selected ? 'true' : 'false'}"><span class="sid">${esc(s.id)}</span>${esc(s.short || shortTitle(s))}</button>`;
    }
  }
  box.innerHTML = html;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  const wakes = SCENARIOS.reduce((a, s) => a + s.mustWake.length, 0);
  $('#scenario-count-note').textContent = `${SCENARIOS.length}개 밤 · 정답 사건 ${wakes}건`;
}

function signalChips(raw, history) {
  const out = [];
  const s = raw || {};
  if (s.http5xxRate != null) out.push(`5xx ${(s.http5xxRate * 100).toFixed(1).replace(/\.0$/, '')}%`);
  if (s.p95Ms != null) out.push(`p95 ${(s.p95Ms / 1000).toFixed(1)}s`);
  if (s.affectedUsers != null) out.push(`영향 ${Number(s.affectedUsers).toLocaleString('ko-KR')}명`);
  if (s.durationMin != null) out.push(`지속 ${s.durationMin}분`);
  if (s.diskPct != null) out.push(`디스크 ${s.diskPct}%`);
  if (s.memPct != null) out.push(`메모리 ${s.memPct}%`);
  if (s.expiryDays != null) out.push(`만료 ${s.expiryDays}일 전`);
  if (s.autoRecovered) out.push('자동 복구');
  if (s.transient) out.push('재시도 통과');
  if (s.externalScan) out.push('외부 스캔');
  if (s.blockedByWaf) out.push('WAF 차단');
  if (s.botScan) out.push('봇 스캔·차단');
  if (s.duplicateOf) out.push(`중복: ${s.duplicateOf}`);
  if (s.duplicate) out.push('중복 재알림');
  if (s.dataExposure || s.exposure) out.push('노출 위험');
  if (s.activeExploit) out.push('실제 악용');
  if (s.blockRelease) out.push('배포 차단');
  if (s.userImpact) out.push('사용자 영향');
  if (s.historyCount != null && s.historyCount > 0) out.push(`이력 ${s.historyCount}회`);
  else if (history && history.length) out.push(`이력 ${history.length}회`);
  return out;
}

function eventMeta(ev) {
  const bits = [];
  if (ev.env) bits.push(ENV_LABELS[ev.env] || ev.env);
  if (ev.branch) bits.push(ev.branch);
  if (ev.service) bits.push(ev.service);
  if (ev.status) bits.push(ev.status);
  return bits.join(' · ');
}

function eventCard(ev, finding) {
  const sigs = signalChips(ev.signals, ev.history);
  const sev = ev.severity || 'medium';
  const sevCls = sev === 'critical' || sev === 'high' ? 'alert' : sev === 'medium' ? 'warn' : 'quiet';
  let verdict = '';
  if (finding) {
    if (finding.disposition === 'quiet' && finding.ruleId) verdict = `<span class="chip quiet verdict" data-verdict="${esc(ev.id)}">학습 규칙 ${esc(finding.ruleId)} · 아침 요약</span>`;
    else if (finding.disposition === 'quiet') verdict = `<span class="chip quiet verdict" data-verdict="${esc(ev.id)}">아침 요약 · ${esc(finding.runbookId)}</span>`;
    else if (finding.reasonType === 'gray') verdict = `<span class="chip warn verdict" data-verdict="${esc(ev.id)}">판단 갈림 · ${esc(finding.runbookId)}</span>`;
    else verdict = `<span class="chip alert verdict" data-verdict="${esc(ev.id)}">깨울 후보 · ${esc(finding.runbookId)}</span>`;
  } else {
    verdict = `<span class="chip neutral verdict" data-verdict="${esc(ev.id)}">실행 전</span>`;
  }
  const hist = Array.isArray(ev.history) && ev.history.length
    ? `<div class="event-meta">이력 — ${ev.history.map((h) => `${esc(h.at || '')} ${esc(h.outcome || '')}${h.note ? ` (${esc(h.note)})` : ''}`).join(' · ')}</div>` : '';
  return `<article class="event" data-event="${esc(ev.id)}">
    <div class="event-head">
      <span class="eid">${esc(ev.id)}</span>
      <span class="chip neutral">${esc(SOURCE_LABELS[ev.source] || ev.source)}</span>
      <span class="chip neutral">${esc(KIND_LABELS[ev.kind] || ev.kind)}</span>
      <span class="chip ${sevCls}">위험 ${esc(SEVERITY_LABELS[sev] || sev)}</span>
      <span class="etime">${esc(ev.at || '')}</span>
    </div>
    <h3 class="etitle">${esc(ev.title)}</h3>
    <p class="emsg">${esc(ev.message || '')}</p>
    <div class="event-meta">${esc(eventMeta(ev))}</div>
    ${sigs.length ? `<div class="sig-row">${sigs.map((x) => `<span class="sig">${esc(x)}</span>`).join('')}</div>` : ''}
    ${hist}
    <div class="actions"><span class="decision-tag">판정</span>${verdict}</div>
  </article>`;
}

function renderScenario() {
  const sc = currentScenario();
  const res = state.last && state.last.scenarioId === sc.id ? state.last : null;
  const byEvent = {};
  if (res) res.findings.forEach((f) => { byEvent[f.eventId] = f; });
  const sources = { ci: 0, security: 0, server: 0 };
  sc.events.forEach((e) => { sources[e.source] = (sources[e.source] || 0) + 1; });
  $('#sc-title').textContent = `${sc.id} · ${sc.title}`;
  $('#sc-meta').textContent = `${CAT_LABEL[sc.category]} · ${sc.night} · 이벤트 ${sc.events.length}건 (CI ${sources.ci} · 보안 ${sources.security} · 서버 ${sources.server})`;
  $('#sc-events').innerHTML = `<div class="event-list">${sc.events.map((ev) => eventCard(ev, byEvent[ev.id])).join('')}</div>`;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
}

function latestDecision(scenarioId, findingId) {
  for (let i = state.decisions.length - 1; i >= 0; i--) {
    const d = state.decisions[i];
    if (d.scenarioId === scenarioId && d.findingId === findingId) return d;
  }
  return null;
}

function evidenceHtml(f) {
  const e = f.evidence.event || {};
  const s = f.evidence.signals || {};
  const sigs = signalChips(s, f.evidence.history || []);
  return `<div class="diff">
    <span class="lbl">사건 ${esc(f.eventId)} · ${esc(SOURCE_LABELS[e.source] || e.source)} · ${esc(e.label || KIND_LABELS[e.kind] || e.kind)} · ${esc(ENV_LABELS[e.env] || e.env || '환경 없음')}${e.branch ? ` · ${esc(e.branch)}` : ''}${e.service ? ` · ${esc(e.service)}` : ''} · 상태 ${esc(e.status || '')}</span>
    ${esc(e.message || e.title || '')}
    ${sigs.length ? `<div class="sig-row">${sigs.map((x) => `<span class="sig">${esc(x)}</span>`).join('')}</div>` : ''}
  </div>`;
}

function findingCard(f) {
  const sc = currentScenario();
  const dec = latestDecision(sc.id, f.id);
  const isQuiet = f.disposition === 'quiet';
  const isGray = f.reasonType === 'gray';
  const sevCls = isQuiet ? ' quiet-item' : isGray ? ' gray-item' : (f.severity === 'critical' || f.severity === 'high' ? '' : ` sev-${f.severity}`);
  let badge;
  if (isQuiet) {
    badge = f.ruleId
      ? `<span class="chip quiet">학습 규칙으로 조용히</span><span class="chip neutral">${esc(f.ruleId)}</span>`
      : `<span class="chip quiet">조용히 아침 요약</span><span class="chip neutral">${esc(f.runbookId)}</span><span class="chip neutral">${esc(QUIET_LABELS[f.quietClass] || f.quietClass)}</span>`;
  } else {
    badge = `<span class="chip ${isGray ? 'warn' : 'alert'}">${isGray ? '판단 갈림' : '깨울 후보'}</span><span class="chip neutral">${esc(f.runbookId)}</span><span class="chip neutral">${esc(REASON_LABELS[f.reasonType] || f.reasonType)}</span><span class="chip ${f.severity === 'critical' || f.severity === 'high' ? 'alert' : f.severity === 'medium' ? 'warn' : 'quiet'}">위험 ${esc(SEVERITY_LABELS[f.severity] || f.severity)}</span>`;
  }
  const meta = [];
  meta.push(`사건 ${f.eventId} · ${f.at || ''}`);
  if (isQuiet && f.quietReason) meta.push(f.quietReason);
  if (isGray && f.grayClass) meta.push(GRAY_LABELS[f.grayClass] || f.grayClass);
  let actions = '';
  if (!isQuiet) {
    if (dec && dec.decision === 'approve') {
      actions = `<div class="actions"><span class="chip ok">승인됨</span><span class="decision-tag">대응(호출·런북) 목록에 담겼습니다</span></div>`;
    } else {
      const blockedNote = dec && dec.decision === 'reject' && dec.accepted === false ? `<span class="chip alert">거절했지만 규칙 차단됨 (${esc(dec.ruleId || '')})</span>` : '';
      actions = `<div class="actions">
        <button class="btn small primary" type="button" data-action="approve" data-fid="${esc(f.id)}">타당 · 대응 승인</button>
        <button class="btn small danger" type="button" data-action="open-reject" data-fid="${esc(f.id)}">거절…</button>
        ${blockedNote}
      </div>`;
      if (state.rejectOpen === f.id) actions += rejectBoxHtml(f);
    }
  }
  const val = state.lastValidation && state.lastValidation.scenarioId === sc.id && state.lastValidation.findingId === f.id ? validationHtml(state.lastValidation) : '';
  return `<article class="finding${sevCls}" data-fid="${esc(f.id)}" data-event="${esc(f.eventId)}">
    <div class="finding-head">${badge}<span class="title">${esc(f.title)}</span></div>
    <p class="detail">${esc(f.detail)}</p>
    ${evidenceHtml(f)}
    <div class="meta">${esc(meta.join(' · '))}</div>
    ${actions}
    ${val}
  </article>`;
}

function rejectBoxHtml(f) {  // nextsast:ignore ULTRA-GOV-004 — reject*·approve* 함수명(단어 경계 없는 정규식 오탐)
  const options = REJECT_REASONS.map((r, i) => `<label class="reason-option">
      <input type="radio" name="reason-${esc(f.id)}" value="${esc(r.code)}" ${i === 0 ? 'checked' : ''} />
      <span><span class="rl">${esc(r.label)}</span><span class="rh">${esc(r.hint)}</span></span>
    </label>`).join('');
  return `<div class="reject-box" data-reject-for="${esc(f.id)}">
    <fieldset>
      <legend>왜 거절하나요? 이유가 규칙 후보가 됩니다</legend>
      ${options}
    </fieldset>
    <input type="text" placeholder="메모(선택) — 예: 우리 팀은 자원 경고를 아침에 봅니다" aria-label="거절 메모" />
    <div class="actions">
      <button class="btn small accent" type="button" data-action="submit-reject" data-fid="${esc(f.id)}">거절하고 회귀시험 돌리기</button>
      <button class="btn small ghost" type="button" data-action="cancel-reject">취소</button>
    </div>
  </div>`;
}

function validationHtml(v) {
  const val = v.validation;
  const pass = val.passed;
  const miss = val.missList && val.missList.length
    ? `<ul>${val.missList.map((m) => `<li>${esc(m.scenarioId)} ${esc(m.title)} — 사건 ${esc(m.event || '')} · ${esc(REASON_LABELS[m.type] || m.type)} ${esc(m.note || m.match || '')}</li>`).join('')}</ul>` : '';
  const fixed = val.fpFixed && val.fpFixed.length
    ? `<ul>${val.fpFixed.slice(0, 4).map((x) => `<li>${esc(x.scenarioId)} · ${esc((x.text || '').slice(0, 70))}</li>`).join('')}</ul>` : '';
  return `<div class="validation ${pass ? 'pass' : 'fail'}">
    <div class="vh"><span class="chip ${pass ? 'ok' : 'alert'}">${pass ? '규칙 활성화' : '규칙 차단'}</span> ${esc(v.rule.id)} · ${esc(v.rule.reasonText)}</div>
    <div class="vb">과거 ${val.cases}개 밤 회귀시험 — 오탐 <b>${val.fpBefore} → ${val.fpAfter}</b> (${val.fpReduced > 0 ? `-${val.fpReduced}` : '변화 없음'}) · 미탐 <b>${val.misses}</b> · ${esc(val.reason)}</div>
    ${miss}${fixed}
  </div>`;
}

function renderResult() {
  const root = $('#result-root');
  const res = state.last;
  if (!res) { root.innerHTML = ''; return; }
  const sc = currentScenario();
  const isApproved = (f) => { const d = latestDecision(sc.id, f.id); return d && d.decision === 'approve'; };
  const alerts = res.alerts.filter((f) => !isApproved(f));
  const approved = res.alerts.filter((f) => isApproved(f));
  const quiet = res.findings.filter((f) => f.disposition === 'quiet');
  const s = res.summary;
  const bar = `<div class="summary-bar" role="group" aria-label="당직 요약">
    <div class="cell"><div class="v">${s.events}</div><div class="k">받은 이벤트</div></div>
    <div class="cell"><div class="v alert">${res.alerts.length}</div><div class="k">사람에게 묻는 알림</div></div>
    <div class="cell"><div class="v">${s.gray}</div><div class="k">판단 갈림</div></div>
    <div class="cell"><div class="v quiet">${s.digest}</div><div class="k">아침 요약으로 묶음</div></div>
    <div class="cell"><div class="v">${s.rulesApplied}</div><div class="k">학습 규칙 적용</div></div>
  </div>`;
  const head = alerts.length
    ? `<div class="section-title">사람에게 묻는 알림 <span class="count">${alerts.length}건 — 높은 확신 ${alerts.filter((f) => f.reasonType !== 'gray').length} · 판단 갈림 ${alerts.filter((f) => f.reasonType === 'gray').length}</span></div>${alerts.map(findingCard).join('')}`
    : `<div class="panel" style="margin-top: 20px"><h3 style="font-size: 17px">알릴 것이 없습니다 — 조용한 밤</h3><p class="hint" style="margin-top: 8px">지금 깨워야 할 사건을 찾지 못했습니다. 아침 요약으로 묶은 이벤트 ${quiet.length}건은 아래에 이유와 함께 기록했습니다.</p></div>`;
  const approvedHtml = approved.length
    ? `<div class="section-title">승인한 대응 <span class="count">${approved.length}건 — 호출·런북 목록</span></div>${approved.map(findingCard).join('')}` : '';
  const quietHtml = quiet.length
    ? `<div class="section-title">아침 요약으로 묶은 이벤트 <span class="count">${quiet.length}건 — 이유가 적힌 것만</span></div>${quiet.map(findingCard).join('')}` : '';
  root.innerHTML = bar + head + approvedHtml + quietHtml;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
}

function runSelected() {
  const sc = currentScenario();
  state.last = analyzeNight(sc, { rules: state.active });
  state.step = 0; state.rejectOpen = null;
  renderScenarioList(); renderScenario(); renderResult(); renderReplay(); updateHeroStats();
}

function approveFinding(fid) {  // nextsast:ignore ULTRA-GOV-004 — reject*·approve* 함수명(단어 경계 없는 정규식 오탐)
  const sc = currentScenario();
  const f = state.last && state.last.findings.find((x) => x.id === fid);
  if (!f) return;
  state.decisions.push({
    scenarioId: sc.id, findingId: fid, eventId: f.eventId, reasonType: f.reasonType,
    title: f.title, decision: 'approve', at: new Date().toISOString(),
  });
  save(); renderResult(); renderRules();
}

function submitReject(fid) {
  const sc = currentScenario();
  const f = state.last && state.last.findings.find((x) => x.id === fid);
  if (!f) return;
  const box = document.querySelector(`[data-reject-for="${fid}"]`);
  if (!box) return;
  const picked = box.querySelector('input[type="radio"]:checked');
  const reasonCode = picked ? picked.value : 'this_only';
  const memo = (box.querySelector('input[type="text"]') || {}).value || '';
  const existing = [...state.active, ...state.blocked];
  const candidate = buildRuleCandidate(f, reasonCode, memo, sc.id, existing);
  const validation = validateCandidate(candidate, SCENARIOS, state.active);
  candidate.validation = validation;
  candidate.status = validation.passed ? 'active' : 'blocked';
  state.decisions.push({
    scenarioId: sc.id, findingId: fid, eventId: f.eventId, reasonType: f.reasonType, title: f.title,
    decision: 'reject', reasonCode: candidate.reasonCode, reasonText: candidate.reasonText,
    ruleId: candidate.id, accepted: validation.passed, at: new Date().toISOString(),
  });
  if (validation.passed) state.active.push(candidate); else state.blocked.push(candidate);
  state.lastValidation = { scenarioId: sc.id, findingId: fid, rule: candidate, validation };
  state.rejectOpen = null;
  save();
  state.last = analyzeNight(sc, { rules: state.active });
  renderScenario(); renderResult(); renderRules(); renderReplay();
  const vbox = document.querySelector(`[data-fid="${fid}"] .validation`) || document.querySelector('.validation');
  if (vbox && vbox.scrollIntoView) vbox.scrollIntoView({ block: 'nearest' });
}

// ────────────────────────────── 재생 화면 ──────────────────────────────

function renderReplay() {
  if (!state.last) return;
  const res = state.last;
  const sc = currentScenario();
  $('#replay-scenario-note').textContent = `${sc.id} · ${sc.title} — 도구 호출 ${res.trace.length}단계 · 총 ${res.latencyMs}ms · 알림 ${res.alerts.length} · 아침 요약 ${res.quies.length}`;
  const list = $('#timeline-list');
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ list.innerHTML = res.trace.map((t, i) => `<button type="button" class="tl-step" role="listitem" data-step="${i}" aria-current="${i === state.step ? 'step' : 'false'}">
      <span class="tl-num">${String(t.seq).padStart(2, '0')}</span>
      <span><span class="tl-tool">${esc(t.tool)}</span><br><span class="tl-detail">${esc(t.detail)}</span></span>
      <span class="tl-ms">${esc(String(t.ms))}ms</span>
    </button>`).join('');
  const scrub = $('#replay-scrub');
  scrub.max = String(res.trace.length - 1);
  scrub.value = String(state.step);
  $('#replay-pos').textContent = `${state.step + 1} / ${res.trace.length}`;
  const t = res.trace[state.step];
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#replay-stage').innerHTML = `
    <div class="stage-step">단계 ${String(t.seq).padStart(2, '0')} · ${esc(t.tool)} · ${esc(String(t.ms))}ms</div>
    <h3>${esc(t.label)}</h3>
    <p class="stage-detail">${esc(t.detail)}</p>
    <pre>${esc(JSON.stringify(t.data, null, 2))}</pre>`;
}

function setStep(i) {
  if (!state.last) return;
  const n = state.last.trace.length;
  state.step = Math.max(0, Math.min(n - 1, i));
  renderReplay();
}

function stopPlay() {
  if (state.timer) { clearInterval(state.timer); state.timer = null; }
  state.playing = false;
  const btn = $('#replay-play');
  if (btn) btn.textContent = '재생';
}
function startPlay() {
  if (!state.last) return;
  if (state.playing) { stopPlay(); return; }
  state.playing = true;
  $('#replay-play').textContent = '멈춤';
  if (state.step >= state.last.trace.length - 1) state.step = 0;
  renderReplay();
  state.timer = setInterval(() => {
    if (state.step >= state.last.trace.length - 1) { stopPlay(); return; }
    state.step += 1;
    renderReplay();
  }, 900);
}

// ────────────────────────────── 규칙 화면 ──────────────────────────────

function scopeDesc(scope) {
  if (!scope) return '';
  if (scope.exact) {
    const g = scope.grayClass ? ` / ${GRAY_LABELS[scope.grayClass] || scope.grayClass}` : '';
    return `이 사건 한 건에만 · 밤 ${scope.scenarioId || ''} · ${REASON_LABELS[scope.reasonType] || scope.reasonType || ''}${g}`;
  }
  const parts = [];
  if (scope.reasonType) parts.push(`알림 유형 ${REASON_LABELS[scope.reasonType] || scope.reasonType}`);
  if (scope.grayClass) parts.push(`판단 갈림 분류 ${GRAY_LABELS[scope.grayClass] || scope.grayClass}`);
  if (scope.severity) parts.push(`심각도 ${SEVERITY_LABELS[scope.severity] || scope.severity}`);
  return parts.join(' · ') || '전체';
}

function ruleCard(r) {
  const v = r.validation;
  const stats = v ? `<div class="rule-stats">
      <span>시험한 밤 <b>${v.cases}</b></span>
      <span>오탐 <b>${v.fpBefore} → ${v.fpAfter}</b></span>
      <span>미탐 <b>${v.misses}</b></span>
      <span>${v.passed ? '판정 통과' : '판정 차단'}</span>
    </div>` : '';
  const cls = r.status === 'blocked' ? 'alert' : 'ok';
  const from = r.fromFinding ? `출처 ${esc(r.fromFinding.scenarioId)} · 사건 ${esc(r.fromFinding.eventId || '')} · ${esc(r.fromFinding.title || '')}` : '';
  const missList = v && v.missList && v.missList.length
    ? `<div class="vb" style="margin-top: 8px"><b>차단 사유 — 놓치게 되는 정답 사건</b><ul>${v.missList.map((m) => `<li>${esc(m.scenarioId)} ${esc(m.title)} · 사건 ${esc(m.event || '')} ${esc(REASON_LABELS[m.type] || m.type)} ${esc(m.note || m.match || '')}</li>`).join('')}</ul></div>` : '';
  const fixed = v && v.fpFixed && v.fpFixed.length
    ? `<div class="vb" style="margin-top: 8px"><b>조용히 내려간 오탐</b><ul>${v.fpFixed.slice(0, 5).map((x) => `<li>${esc(x.scenarioId)} ${esc((x.text || '').slice(0, 80))}</li>`).join('')}</ul></div>` : '';
  return `<article class="rule">
    <div class="rule-head"><span class="rule-id">${esc(r.id)}</span><span class="chip ${cls}">${r.status === 'blocked' ? '차단됨' : '활성'}</span><strong>${esc(r.reasonText)}</strong></div>
    <div class="rule-scope">규칙 범위 — ${esc(scopeDesc(r.scope))}</div>
    <div class="why">${from}</div>
    ${stats}${missList}${fixed}
  </article>`;
}

function renderRules() {
  $('#active-count').textContent = `${state.active.length}건`;
  $('#blocked-count').textContent = `${state.blocked.length}건`;
  $('#active-rules').innerHTML = state.active.length ? state.active.map(ruleCard).join('') : `<p class="empty">활성 규칙이 없습니다.</p>`;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  $('#blocked-rules').innerHTML = state.blocked.length ? state.blocked.map(ruleCard).join('') : `<p class="empty">차단된 후보가 없습니다.</p>`;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  const eps = BENCHMARK.learning.episodes;
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#learning-log').innerHTML = eps.map((e) => `<article class="rule">
      <div class="rule-head"><span class="rule-id">${esc(e.scenarioId)}</span><span class="chip ${e.accepted ? 'ok' : 'alert'}">${e.accepted ? '규칙 활성화' : '규칙 차단'}</span><span class="chip neutral">${esc(REJECT_REASONS.find((r) => r.code === e.reasonCode)?.label || e.reasonCode)}</span>${e.ruleId ? `<span class="rule-id">${esc(e.ruleId)}</span>` : ''}<strong>${esc(e.message)}</strong></div>
      <p class="why">${esc(e.why)}</p>
    </article>`).join('');
  const ds = state.decisions.slice().reverse();
  $('#decision-count').textContent = `${state.decisions.length}건`;
  $('#decision-log').innerHTML = ds.length  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
    ? ds.map((d) => `<article class="rule"><div class="rule-head"><span class="rule-id">${esc(d.scenarioId)}</span><span class="chip ${d.decision === 'approve' ? 'ok' : d.accepted === false ? 'alert' : 'warn'}">${d.decision === 'approve' ? '승인' : d.accepted === false ? '거절 · 규칙 차단' : '거절 · 규칙 활성'}</span><strong>${esc(d.title || '')}</strong>${d.ruleId ? `<span class="rule-id">${esc(d.ruleId)}</span>` : ''}</div><p class="why">${esc(d.reasonText || '')} · ${esc((d.at || '').slice(0, 19).replace('T', ' '))}</p></article>`).join('')
    : `<p class="empty">아직 사람이 내린 결정이 없습니다. 선별 화면에서 알림을 승인하거나 거절해 보세요.</p>`;
}

// ────────────────────────────── 벤치마크 화면 ──────────────────────────────

function pct(x) { return `${(x * 100).toFixed(1)}%`; }

function renderBench() {
  const b = BENCHMARK;
  const s = b.systems;
  const sys = [s.baseline, s.agentBase, s.agentLearned];
  const names = { baseline: '단순 Baseline (심각도·키워드)', 'agent-base': '에이전트 · 기본 규칙', 'agent-learned': '에이전트 · 학습 규칙 후' };
  $('#bench-note').textContent = `코퍼스 ${b.corpus.scenarios}개 밤 · 이벤트 ${b.corpus.events}건 · 정답 사건 ${b.corpus.mustWake}건 · 시스템마다 ${b.repeat}회 반복(총 ${b.repeat * b.corpus.scenarios}회/시스템) · ${(b.generatedAt || '').slice(0, 10)} 실측`;
  const rows = sys.map((x) => `<tr class="${x.name === 'agent-learned' ? 'best' : ''}">
      <td><b>${esc(names[x.name])}</b></td>
      <td class="num">${x.precision.toFixed(3)}</td><td class="num">${x.recall.toFixed(3)}</td><td class="num"><b>${x.f1.toFixed(3)}</b></td>
      <td class="num">${x.tp}</td><td class="num">${x.fp}</td><td class="num">${x.fn}</td>
      <td class="num">${pct(x.falseAlarmRate)}</td><td class="num">${x.latencyMs.median.toFixed(2)}</td><td class="num">${x.latencyMs.p95.toFixed(2)}</td>
    </tr>`).join('');
  const bar = (label, value, cls) => `<div class="bar-row"><span>${esc(label)}</span><span class="bar-track"><span class="bar-fill ${cls}" style="display:block;width:${Math.round(value * 100)}%"></span></span><span class="bv">${value.toFixed(3)}</span></div>`;
  const runs = s.agentLearned.perRun.map((r, i) => `<tr><td class="num">${i + 1}</td><td class="num">${r.precision.toFixed(3)}</td><td class="num">${r.recall.toFixed(3)}</td><td class="num">${r.f1.toFixed(3)}</td><td class="num">${r.tp}</td><td class="num">${r.fp}</td><td class="num">${r.fn}</td><td class="num">${r.meanLatencyMs.toFixed(3)}</td></tr>`).join('');
  const ps = (sysName, i) => { const x = s[sysName].perScenario[i]; return `${x.fp}/${x.fn}`; };
  const tableRows = SCENARIOS.map((sc, i) => {
    const cat = CAT_LABEL[sc.category] || sc.category;
    const a = s.agentLearned.perScenario[i];
    const mark = a.fp || a.fn ? ' style="background: var(--warn-soft)"' : '';
    return `<tr${mark}><td class="num">${esc(sc.id)}</td><td class="wrap">${esc(sc.title)}</td><td>${esc(cat)}</td><td class="num">${ps('baseline', i)}</td><td class="num">${ps('agentBase', i)}</td><td class="num">${ps('agentLearned', i)}</td></tr>`;
  }).join('');
  const learnRows = b.learning.episodes.map((e) => `<tr><td class="num">${esc(e.scenarioId)}</td><td class="num">${esc(e.eventId || '')}</td><td>${esc(REJECT_REASONS.find((r) => r.code === e.reasonCode)?.label || e.reasonCode)}</td><td>${e.accepted ? '활성화 ' + esc(e.ruleId || '') : '차단 ' + esc(e.ruleId || '')}</td><td class="wrap">${esc(e.message)}</td></tr>`).join('');
  const catChips = Object.entries(b.corpus.byCategory).map(([k, v]) => `<span class="chip neutral">${esc(CAT_LABEL[k] || k)} ${v}</span>`).join(' ');
  const srcChips = Object.entries(b.corpus.bySource).map(([k, v]) => `<span class="chip neutral">${esc(SOURCE_LABELS[k] || k)} ${v}</span>`).join(' ');
  const lat = s.agentLearned.latencyMs;
  const baseLat = s.baseline.latencyMs;
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#bench-root').innerHTML = `
    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">세 시스템 비교 — 같은 ${b.corpus.scenarios}개 밤, 같은 채점</h2><span class="note">오알람률 = 오탐 / 전체 알림 (불필요한 야간 기상률)</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th>시스템</th><th class="num">정밀도</th><th class="num">재현율</th><th class="num">F1</th><th class="num">TP</th><th class="num">FP</th><th class="num">FN</th><th class="num">오알람률</th><th class="num">지연 중앙(ms)</th><th class="num">p95(ms)</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <div class="bars" style="margin-top: 20px">
        ${bar(names.baseline, s.baseline.f1, 'b1')}
        ${bar(names.agentBase, s.agentBase.f1, 'b2')}
        ${bar(names.agentLearned, s.agentLearned.f1, 'b3')}
      </div>
      <div class="legend"><span><i style="background: var(--accent)"></i>Baseline F1</span><span><i style="background: var(--warn)"></i>에이전트 기본 F1</span><span><i style="background: var(--ok)"></i>에이전트 학습 후 F1</span></div>
      <p class="hint" style="margin-top: 12px">기본 규칙만으로도 정답 사건 ${s.agentBase.tp}건을 모두 잡고(재현율 ${s.agentBase.recall.toFixed(2)}), 남은 오탐 ${s.agentBase.fp}건(판단 갈림)은 사람이 거절한 두 사유가 규칙이 되어 ${s.agentLearned.fp}건으로 줄었습니다. Baseline 은 심각도·키워드만 보느라 진짜 사건 ${s.baseline.fn}건을 놓치고, 자동 복구·봇 스캔·기능 브랜치까지 깨워 오탐 ${s.baseline.fp}건이 남습니다.</p>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">코퍼스 구성</h2><span class="note">이벤트 ${b.corpus.events}건 · 정답 사건 ${b.corpus.mustWake}건 · 아침 요약 ${b.corpus.quietEvents}건 · 판단 갈림 ${b.corpus.grayAlerts}건</span></div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap">${catChips}</div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px">${srcChips}</div>
      <p class="hint" style="margin-top: 12px">정답 사건(mustWake)은 메인 빌드 차단(W1)·운영 서비스 장애(W2)·운영 보안 유출(W3)입니다. 그 밖의 알림 — 판단 갈림을 포함해 — 모두 오탐(FP)으로 셉니다.</p>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">다회 반복 — 에이전트(학습 후) ${b.repeat}회</h2><span class="note">지연 평균 ${lat.mean.toFixed(3)}ms ± ${lat.sd.toFixed(3)}ms · 범위 ${lat.min.toFixed(2)}–${lat.max.toFixed(2)}ms</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th class="num">회차</th><th class="num">정밀도</th><th class="num">재현율</th><th class="num">F1</th><th class="num">TP</th><th class="num">FP</th><th class="num">FN</th><th class="num">시나리오 평균 지연(ms)</th></tr></thead>
        <tbody>${runs}</tbody>
      </table></div>
      <p class="hint" style="margin-top: 12px">판단은 결정적이라 정밀도·재현율은 회차마다 같습니다. 지연만 회차마다 달라집니다. Baseline 지연 중앙 ${baseLat.median.toFixed(2)}ms(±${baseLat.sd.toFixed(3)}) — 에이전트는 약 ${Math.max(1, Math.round(lat.median / Math.max(0.001, baseLat.median)))}배 더 걸리지만 그래도 1ms 아래입니다.</p>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">밤 시나리오별 오탐/미탐 (FP/FN)</h2><span class="note">노란 줄 = 학습 후에도 남은 오탐 1건(운영 워커 메모리 91%)</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th class="num">ID</th><th>밤</th><th>분류</th><th class="num">Baseline</th><th class="num">에이전트 기본</th><th class="num">에이전트 학습 후</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table></div>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">거절 → 규칙 → 회귀시험 기록</h2><span class="note">스크립트 에피소드 ${b.repeat}회 반복에서 매번 같은 결과</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th class="num">밤</th><th class="num">사건</th><th>거절 사유</th><th>판정</th><th>회귀시험 결과</th></tr></thead>
        <tbody>${learnRows}</tbody>
      </table></div>
      <p class="hint" style="margin-top: 12px">세 번째 거절은 main 커밋 개인키 노출 경고를 넘기려 한 시도입니다. 그대로 규칙이 되면 그 밤의 정답 사건(개인키 노출)을 놓치게 되어 미탐 1건으로 차단됩니다.</p>
    </div>`;
}

// ────────────────────────────── 공통 ──────────────────────────────

function updateHeroStats() {
  const s = BENCHMARK.systems;
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#hero-stats').innerHTML = `
    <div class="cell"><div class="v">${s.agentLearned.f1.toFixed(3)}</div><div class="k">에이전트 F1 (학습 규칙 후)</div></div>
    <div class="cell"><div class="v">${s.baseline.f1.toFixed(3)}</div><div class="k">단순 Baseline F1</div></div>
    <div class="cell"><div class="v">${s.agentLearned.tp} / ${BENCHMARK.corpus.mustWake}</div><div class="k">정답 사건 재현 (미탐 ${s.agentLearned.fn})</div></div>
    <div class="cell"><div class="v">${BENCHMARK.repeat}회</div><div class="k">반복 실측 · ${BENCHMARK.corpus.scenarios}개 밤</div></div>`;
}

function showView(name) {
  const views = ['triage', 'replay', 'rules', 'benchmark', 'how'];
  if (!views.includes(name)) name = 'triage';
  state.view = name;
  for (const v of views) {
    const sec = document.getElementById(`view-${v}`);
    if (sec) sec.hidden = v !== name;
  }
  document.querySelectorAll('[data-view-link]').forEach((a) => {
    if (a.dataset.viewLink === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (name === 'replay') renderReplay();
  if (name === 'rules') renderRules();
  if (name === 'benchmark') renderBench();
  if (name !== 'replay') stopPlay();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function onRoute() {
  const h = (location.hash || '#triage').replace('#', '');
  showView(h);
}

// ────────────────────────────── 이벤트 연결 ──────────────────────────────

function bindEvents() {
  $('#scenario-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-scenario]');
    if (!btn) return;
    state.selected = btn.dataset.scenario;
    state.last = null; state.lastValidation = null; state.rejectOpen = null;
    renderScenarioList(); renderScenario();
    $('#result-root').innerHTML = `<div class="panel" style="margin-top: 20px"><p class="hint">밤을 골랐습니다. <b>당직 실행</b>을 누르면 그 밤의 이벤트를 선별합니다.</p></div>`;
  });
  $('#run-btn').addEventListener('click', () => { runSelected(); });
  $('#reset-state-btn').addEventListener('click', () => { resetLearning(); });
  $('#rules-reset-btn').addEventListener('click', () => { resetLearning(); });

  $('#result-root').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'approve') approveFinding(btn.dataset.fid);
    else if (action === 'open-reject') { state.rejectOpen = btn.dataset.fid; renderResult(); }
    else if (action === 'cancel-reject') { state.rejectOpen = null; renderResult(); }
    else if (action === 'submit-reject') submitReject(btn.dataset.fid);
  });

  $('#timeline-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-step]');
    if (!btn) return;
    stopPlay();
    setStep(Number(btn.dataset.step));
  });
  $('#replay-scrub').addEventListener('input', (e) => { stopPlay(); setStep(Number(e.target.value)); });
  $('#replay-play').addEventListener('click', startPlay);
  $('#replay-prev').addEventListener('click', () => { stopPlay(); setStep(state.step - 1); });
  $('#replay-next').addEventListener('click', () => { stopPlay(); setStep(state.step + 1); });

  window.addEventListener('hashchange', onRoute);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.rejectOpen) { state.rejectOpen = null; renderResult(); }
  });
}

function init() {
  loadSaved();
  bindEvents();
  updateHeroStats();
  renderScenarioList();
  const sc = currentScenario();
  state.last = analyzeNight(sc, { rules: state.active });
  state.step = 0;
  renderScenario();
  renderResult();
  renderRules();
  renderBench();
  renderReplay();
  onRoute();
  window.__NO_READY__ = { version: VERSION, scenarios: SCENARIOS.length, activeRules: state.active.length };
}

init();
