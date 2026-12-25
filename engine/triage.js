// 야간 당직관 — 야간 이벤트 선별 에이전트 핵심 (브라우저·Node 공용, 의존성 0)
// 한 밤의 CI·보안·서버 이벤트를 받아 ① 지금 깨워야 할 사건 ② 아침 요약으로 묶을 사건
// ③ 판단이 갈리는 사건을 가르고, 상태 머신 파이프라인의 판단 과정을 trace 로 남긴다.

import { nfc, squeeze } from './text.js';
import {
  KIND_LABELS, SOURCE_LABELS, REASON_LABELS, GRAY_LABELS, GRAY_REASONS, QUIET_REASONS,
} from './lexicon.js';

export const VERSION = '1.0.0';

const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const round = (x) => Math.round(x * 100) / 100;

// ───────────────────────────── 상태 머신 ─────────────────────────────
// 이벤트 하나가 거치는 상태 전이. 파이프라인은 이 표에 있는 전이만 허용한다.

export const STATE_MACHINE = {
  initial: 'ingested',
  states: ['ingested', 'normalized', 'signalized', 'scored', 'triaged', 'policy_checked', 'wake_pending', 'digest', 'approved', 'rejected'],
  transitions: {
    ingested: ['normalized'],
    normalized: ['signalized'],
    signalized: ['scored'],
    scored: ['triaged'],
    triaged: ['policy_checked'],
    policy_checked: ['wake_pending', 'digest'],
    wake_pending: ['approved', 'rejected'],
    digest: [],
    approved: [],
    rejected: [],
  },
};

function walkStates(steps) {
  let cur = STATE_MACHINE.initial;
  const path = [cur];
  for (const next of steps) {
    const allowed = STATE_MACHINE.transitions[cur] || [];
    if (!allowed.includes(next)) throw new Error(`invalid state transition ${cur} → ${next}`);
    cur = next;
    path.push(cur);
  }
  return path;
}

// ───────────────────────────── 런북 규칙표 ─────────────────────────────

export const RUNBOOK = [
  { id: 'Q1', kind: 'quiet', quietClass: 'duplicate', name: '중복 알림', when: '이미 알린 사건의 재알림(duplicateOf)' },
  { id: 'Q2', kind: 'quiet', quietClass: 'transient', name: '일시 장애·자동 복구', when: '재시도·자동 복구 통과 또는 status recovered/resolved' },
  { id: 'Q3', kind: 'quiet', quietClass: 'bot_scan', name: '외부 봇 스캔·차단', when: '외부 스캔·WAF 차단, 성공 없음' },
  { id: 'Q4', kind: 'quiet', quietClass: 'non_main_branch', name: '메인 배포 무관 브랜치', when: 'CI 실패지만 branch 가 main 이 아님' },
  { id: 'Q5', kind: 'quiet', quietClass: 'advisory', name: '권고·비차단 알림', when: '의존성 알림·중간 취약점·린트 경고·인증서(7일 초과)·비운영 백업' },
  { id: 'Q6', kind: 'quiet', quietClass: 'low_severity', name: '낮은 위험·정보성', when: 'severity low/info' },
  { id: 'W1', kind: 'wake', reasonType: 'mainblock', name: '메인 빌드 차단', when: 'main 브랜치 build/test/deploy 실패, 자동 복구 아님' },
  { id: 'W2', kind: 'wake', reasonType: 'outage', name: '운영 서비스 장애', when: '운영 서버 장애 종류 + 사용자 영향 + 자동 복구 아님' },
  { id: 'W3', kind: 'wake', reasonType: 'security', name: '운영 보안 유출', when: '운영 비밀·데이터 노출, 비인가 접근, 실제 악용된 치명 취약점' },
  { id: 'G1', kind: 'gray', reasonType: 'gray', name: '판단 갈림', when: '런북에 걸리지 않았지만 조용히 넘기기도 이른 사건' },
];

export const OUTAGE_KINDS = ['service_down', 'error_rate_spike', 'latency_degraded', 'health_check_failed', 'db_connection'];
export const MAINBLOCK_KINDS = ['build_failed', 'test_failed', 'deploy_failed'];
export const SECURITY_KINDS = ['secret_leak', 'data_exfil', 'unauthorized_access'];
export const ADVISORY_KINDS = ['dependency_alert', 'vuln_medium', 'lint_failed'];
export const CAPACITY_KINDS = ['disk_full', 'memory_pressure', 'cpu_spike'];

// ───────────────────────────── 신호 추출 ─────────────────────────────

export function deriveSignals(ev) {
  const s = ev.signals || {};
  const history = Array.isArray(ev.history) ? ev.history : [];
  const recoveredInHistory = history.some((h) => h.outcome === 'passed' || h.outcome === 'recovered');
  const statusRecovered = ev.status === 'recovered' || ev.status === 'resolved';
  const autoRecovered = s.autoRecovered === true || statusRecovered || recoveredInHistory;
  const transient = s.transient === true || autoRecovered;
  const botScan = s.externalScan === true || s.blockedByWaf === true || ev.kind === 'bot_scan' || ev.kind === 'waf_block';
  const prod = ev.env === 'production';
  const userImpact = s.userImpact === true
    || ev.kind === 'service_down'
    || (typeof s.http5xxRate === 'number' && s.http5xxRate >= 0.05)
    || (typeof s.affectedUsers === 'number' && s.affectedUsers > 0);
  const exposure = s.dataExposure === true
    || (SECURITY_KINDS.includes(ev.kind) && ev.status !== 'blocked' && !botScan);
  const blockRelease = s.blockRelease === true
    || (ev.source === 'ci' && ev.branch === 'main' && ev.status === 'failing' && MAINBLOCK_KINDS.includes(ev.kind));
  const duplicate = Boolean(s.duplicateOf);
  const expiryDays = typeof s.expiryDays === 'number' ? s.expiryDays : null;
  const activeExploit = s.activeExploit === true;
  return {
    prod, mainBranch: ev.branch === 'main', userImpact, exposure, botScan,
    autoRecovered, transient, blockRelease, duplicate, expiryDays, activeExploit,
    historyCount: history.length, recoveredInHistory,
  };
}

export function impactOf(ev, sig) {
  const reasons = [];
  let level = 'low';
  if (sig.blockRelease) { reasons.push('메인 배포 차단'); level = 'high'; }
  if (sig.prod && sig.userImpact && !sig.autoRecovered) { reasons.push('운영 사용자 영향'); level = 'high'; }
  if (sig.exposure && !sig.botScan) { reasons.push('운영 비밀·데이터 노출'); level = 'high'; }
  if (sig.autoRecovered) reasons.push('자동 복구됨');
  if (sig.botScan) reasons.push('차단된 외부 스캔');
  if (sig.duplicate) reasons.push('이미 알린 사건');
  if (ev.source === 'server' && !sig.prod) reasons.push('운영 환경 아님');
  if (sig.prod && !sig.userImpact && !sig.blockRelease && !(sig.exposure && !sig.botScan)) {
    reasons.push('사용자 영향 없음');
    if (level === 'low') level = 'medium';
  }
  if (!reasons.length) reasons.push('영향 신호 없음');
  return { level, reasons };
}

// ───────────────────────────── 이벤트 분류 ─────────────────────────────

function kindLabel(ev) {
  return KIND_LABELS[ev.kind] || ev.kind || '알 수 없는 이벤트';
}

/**
 * 한 이벤트를 런북(Q1..Q6 → W1..W3 → G1)에 태워 disposition·분류를 정한다.
 * @returns {{disposition:'quiet'|'alert', reasonType:string|null, quietClass:string|null, grayClass:string|null, runbookId:string, confidence:string|null, detail:string}}
 */
export function classifyEvent(ev) {
  const sig = deriveSignals(ev);
  const k = kindLabel(ev);
  const svc = ev.service ? ` ${ev.service}` : '';

  if (sig.duplicate) {
    return {
      disposition: 'quiet', reasonType: null, quietClass: 'duplicate', grayClass: null, runbookId: 'Q1', confidence: null,
      detail: `이미 알린 사건의 재알림입니다(${ev.signals.duplicateOf}) — 아침 요약에 합칩니다.`,
    };
  }
  if (sig.transient) {
    return {
      disposition: 'quiet', reasonType: null, quietClass: 'transient', grayClass: null, runbookId: 'Q2', confidence: null,
      detail: '재시도·자동 복구로 이미 정상입니다 — 아침 요약으로 묶습니다.',
    };
  }
  if (sig.botScan) {
    return {
      disposition: 'quiet', reasonType: null, quietClass: 'bot_scan', grayClass: null, runbookId: 'Q3', confidence: null,
      detail: '외부 봇 스캔·차단된 접근입니다(성공 없음) — 아침 요약으로 묶습니다.',
    };
  }
  if (ev.source === 'ci' && ev.branch && ev.branch !== 'main') {
    return {
      disposition: 'quiet', reasonType: null, quietClass: 'non_main_branch', grayClass: null, runbookId: 'Q4', confidence: null,
      detail: `메인 배포를 막지 않는 브랜치(${ev.branch})입니다 — 아침 요약으로 묶습니다.`,
    };
  }
  const advisory = ADVISORY_KINDS.includes(ev.kind)
    || (ev.kind === 'cert_expiring' && (sig.expiryDays == null || sig.expiryDays > 7))
    || (ev.kind === 'backup_failed' && ev.env !== 'production');
  if (advisory) {
    return {
      disposition: 'quiet', reasonType: null, quietClass: 'advisory', grayClass: null, runbookId: 'Q5', confidence: null,
      detail: '권고·비차단 알림입니다 — 아침 요약으로 묶습니다.',
    };
  }
  if (ev.severity === 'low' || ev.severity === 'info') {
    return {
      disposition: 'quiet', reasonType: null, quietClass: 'low_severity', grayClass: null, runbookId: 'Q6', confidence: null,
      detail: '낮은 위험·정보성 이벤트입니다 — 아침 요약으로 묶습니다.',
    };
  }
  if (ev.source === 'ci' && sig.mainBranch && ev.status === 'failing' && MAINBLOCK_KINDS.includes(ev.kind) && !sig.autoRecovered) {
    return {
      disposition: 'alert', reasonType: 'mainblock', quietClass: null, grayClass: null, runbookId: 'W1', confidence: 'high',
      detail: `main 브랜치 ${k} — 배포·릴리스가 막혀 지금 깨워야 합니다.`,
    };
  }
  if (ev.source === 'server' && sig.prod && OUTAGE_KINDS.includes(ev.kind) && sig.userImpact && !sig.autoRecovered) {
    return {
      disposition: 'alert', reasonType: 'outage', quietClass: null, grayClass: null, runbookId: 'W2', confidence: 'high',
      detail: `운영${svc} ${k} — 사용자 영향이 확인돼 지금 깨워야 합니다.`,
    };
  }
  if (ev.source === 'security'
    && (SECURITY_KINDS.includes(ev.kind) || (ev.kind === 'vuln_critical' && sig.activeExploit))
    && sig.exposure && !sig.botScan) {
    return {
      disposition: 'alert', reasonType: 'security', quietClass: null, grayClass: null, runbookId: 'W3', confidence: 'high',
      detail: `${k} — 운영 비밀·데이터 노출 위험이 있어 지금 깨워야 합니다.`,
    };
  }

  // 런북에 걸리지 않았다 → 판단 갈림(사람에게 묻는다)
  let grayClass = 'unclassified';
  if (ev.source === 'server' && ev.env !== 'production' && OUTAGE_KINDS.includes(ev.kind)) grayClass = 'staging_incident';
  else if (ev.source === 'server' && sig.prod && CAPACITY_KINDS.includes(ev.kind)) grayClass = 'capacity_warning';
  else if (ev.source === 'security') grayClass = 'security_watch';
  else if (ev.source === 'ci' && sig.mainBranch) grayClass = 'flaky_main';
  return {
    disposition: 'alert', reasonType: 'gray', quietClass: null, grayClass, runbookId: 'G1', confidence: 'low',
    detail: `${GRAY_LABELS[grayClass] || grayClass} — ${GRAY_REASONS[grayClass] || GRAY_REASONS.unclassified}`,
  };
}

// ───────────────────────────── 규칙 매칭 ─────────────────────────────

export function ruleMatches(rule, finding, scenarioId) {
  const s = rule.scope || {};
  if (s.scenarioId && s.scenarioId !== scenarioId) return false;
  if (s.reasonType && s.reasonType !== finding.reasonType) return false;
  if (s.grayClass && s.grayClass !== (finding.grayClass || null)) return false;
  if (s.severity && s.severity !== finding.severity) return false;
  if (s.quoteSq && squeeze(finding.quote || '') !== s.quoteSq) return false;
  return true;
}

// ───────────────────────────── 메인 ─────────────────────────────

export function analyzeNight(input, opts = {}) {
  const started = now();
  const rawEvents = Array.isArray(input && input.events) ? input.events : [];
  const id = (input && input.id) || 'adhoc';
  const title = (input && input.title) || '';
  const rules = (opts.rules || []).filter((r) => r && r.status !== 'blocked');
  const trace = [];
  let seq = 0;
  const step = (tool, label, detail, data, ms) => {
    trace.push({ seq: ++seq, tool, label, detail, data, ms: round(ms || 0) });
  };

  // 1) 이벤트 정규화
  const events = rawEvents.map((e, i) => ({
    ...e,
    id: e.id || `E${i + 1}`,
    at: e.at || null,
    source: e.source || 'server',
    kind: e.kind || 'unknown',
    env: e.env || null,
    branch: e.branch || null,
    service: e.service || null,
    severity: e.severity || 'medium',
    status: e.status || 'open',
    title: nfc(e.title || e.kind || '이벤트'),
    message: nfc(e.message || ''),
    signals: e.signals || {},
    history: Array.isArray(e.history) ? e.history : [],
  }));
  {
    const t = now();
    const bySource = { ci: 0, security: 0, server: 0 };
    events.forEach((e) => { bySource[e.source] = (bySource[e.source] || 0) + 1; });
    step('normalize_events', '야간 이벤트 정규화',
      `이벤트 ${events.length}건 정규화 — CI ${bySource.ci || 0} · 보안 ${bySource.security || 0} · 서버 ${bySource.server || 0}`,
      { count: events.length, bySource, events: events.map((e) => ({ id: e.id, at: e.at, source: e.source, kind: e.kind })) }, now() - t);
  }

  // 2) 출처·유형 분류
  {
    const t = now();
    const kinds = events.map((e) => ({ eventId: e.id, source: e.source, kind: e.kind, label: kindLabel(e) }));
    const counts = {};
    events.forEach((e) => { counts[e.source] = (counts[e.source] || 0) + 1; });
    step('classify_source', '출처·유형 분류',
      `유형 ${[...new Set(events.map((e) => e.kind))].length}종 — ${Object.entries(counts).map(([k, v]) => `${SOURCE_LABELS[k] || k} ${v}`).join(' · ')}`,
      { kinds }, now() - t);
  }

  // 3) 신호 추출
  const signalsById = {};
  {
    const t = now();
    const rows = [];
    events.forEach((e) => {
      const sig = deriveSignals(e);
      signalsById[e.id] = sig;
      rows.push({
        eventId: e.id, prod: sig.prod, mainBranch: sig.mainBranch, userImpact: sig.userImpact,
        exposure: sig.exposure, botScan: sig.botScan, autoRecovered: sig.autoRecovered,
        duplicate: sig.duplicate, blockRelease: sig.blockRelease, expiryDays: sig.expiryDays,
        historyCount: sig.historyCount,
      });
    });
    const n = (k) => rows.filter((r) => r[k]).length;
    step('extract_signals', '영향 신호 추출',
      `운영 ${n('prod')}건 · 메인 브랜치 ${n('mainBranch')}건 · 사용자 영향 ${n('userImpact')}건 · 노출 위험 ${n('exposure')}건 · 자동 복구 ${n('autoRecovered')}건 · 차단된 스캔 ${n('botScan')}건`,
      { signals: rows }, now() - t);
  }

  // 4) 영향 평가
  {
    const t = now();
    const impact = events.map((e) => ({ eventId: e.id, ...impactOf(e, signalsById[e.id]) }));
    const c = { high: 0, medium: 0, low: 0 };
    impact.forEach((x) => { c[x.level]++; });
    step('assess_impact', '영향 평가',
      `깨울 수준 ${c.high}건 · 지켜볼 수준 ${c.medium}건 · 낮음 ${c.low}건`,
      { impact }, now() - t);
  }

  // 5) flake·중복·자동 복구 확인
  {
    const t = now();
    const rows = events.map((e) => {
      const s = signalsById[e.id];
      return {
        eventId: e.id, autoRecovered: s.autoRecovered, recoveredInHistory: s.recoveredInHistory,
        duplicate: s.duplicate, botScan: s.botScan, historyCount: s.historyCount,
      };
    });
    const n = (k) => rows.filter((r) => r[k]).length;
    step('check_flake', '일시 장애·중복·자동 복구 확인',
      `자동 복구·재시도 통과 ${n('autoRecovered')}건 · 차단된 스캔 ${n('botScan')}건 · 중복 ${n('duplicate')}건`,
      { flake: rows }, now() - t);
  }

  // 6) 런북 규칙 매칭 → 7) Quiet vs Alert 분류
  const findings = [];
  let findingSeq = 0;
  {
    const t = now();
    const hits = [];
    for (const e of events) {
      const cls = classifyEvent(e);
      const sig = signalsById[e.id];
      const isAlert = cls.disposition === 'alert';
      const stepsToFinal = ['normalized', 'signalized', 'scored', 'triaged', 'policy_checked', isAlert ? 'wake_pending' : 'digest'];
      const path = walkStates(stepsToFinal);
      const f = {
        id: `F-${String(++findingSeq).padStart(2, '0')}`,
        eventId: e.id,
        at: e.at,
        source: e.source,
        kind: e.kind,
        env: e.env,
        branch: e.branch,
        service: e.service,
        severity: e.severity,
        status: e.status,
        reasonType: isAlert ? cls.reasonType : null,
        grayClass: isAlert && cls.reasonType === 'gray' ? cls.grayClass : null,
        quietClass: isAlert ? null : cls.quietClass,
        runbookId: cls.runbookId,
        disposition: cls.disposition,
        confidence: cls.confidence,
        hitl: isAlert,
        decision: isAlert ? 'pending' : null,
        ruleId: null,
        quietReason: isAlert ? null : QUIET_REASONS[cls.quietClass] || cls.quietClass,
        title: e.title,
        detail: cls.detail,
        quote: `${e.title} — ${e.message}`,
        evidence: {
          event: {
            id: e.id, at: e.at, source: e.source, kind: e.kind, label: kindLabel(e), env: e.env,
            branch: e.branch, service: e.service, severity: e.severity, status: e.status,
            title: e.title, message: e.message,
          },
          signals: {
            prod: sig.prod, userImpact: sig.userImpact, exposure: sig.exposure, botScan: sig.botScan,
            autoRecovered: sig.autoRecovered, duplicate: sig.duplicate, blockRelease: sig.blockRelease,
            expiryDays: sig.expiryDays, historyCount: sig.historyCount,
            http5xxRate: e.signals.http5xxRate ?? null, p95Ms: e.signals.p95Ms ?? null,
            affectedUsers: e.signals.affectedUsers ?? null, durationMin: e.signals.durationMin ?? null,
            diskPct: e.signals.diskPct ?? null, memPct: e.signals.memPct ?? null,
          },
          history: e.history,
        },
        states: path,
        state: path[path.length - 1],
      };
      findings.push(f);
      hits.push({ eventId: e.id, ruleId: cls.runbookId, disposition: cls.disposition, reasonType: f.reasonType, quietClass: f.quietClass, grayClass: f.grayClass });
    }
    const rc = {};
    hits.forEach((h) => { rc[h.ruleId] = (rc[h.ruleId] || 0) + 1; });
    step('match_runbook', '런북 규칙 매칭',
      `런북 ${RUNBOOK.length}종 중 ${Object.keys(rc).length}종 적중 — ${Object.entries(rc).map(([k, v]) => `${k} ${v}`).join(' · ')}`,
      { hits, runbook: RUNBOOK.map((r) => ({ id: r.id, name: r.name, kind: r.kind })) }, now() - t);
  }
  {
    const t = now();
    const alerts = findings.filter((f) => f.disposition === 'alert');
    const quies = findings.filter((f) => f.disposition === 'quiet');
    const byReason = {};
    alerts.forEach((f) => { byReason[f.reasonType] = (byReason[f.reasonType] || 0) + 1; });
    const byQuiet = {};
    quies.forEach((f) => { byQuiet[f.quietClass] = (byQuiet[f.quietClass] || 0) + 1; });
    step('classify_event', 'Quiet vs Alert 분류',
      `깨울 후보 ${alerts.length}건(높은 확신 ${alerts.filter((f) => f.confidence === 'high').length} · 판단 갈림 ${alerts.filter((f) => f.reasonType === 'gray').length}) · 아침 요약 ${quies.length}건(${Object.entries(byQuiet).map(([k, v]) => `${k} ${v}`).join(' · ') || '없음'})`,
      { alerts: alerts.map((f) => ({ id: f.id, eventId: f.eventId, reasonType: f.reasonType, grayClass: f.grayClass, runbookId: f.runbookId })), quiet: quies.map((f) => ({ id: f.id, eventId: f.eventId, quietClass: f.quietClass, runbookId: f.runbookId })), byReason, byQuiet }, now() - t);
  }

  // 8) 학습 규칙 적용
  {
    const t = now();
    const hits = [];
    for (const f of findings) {
      if (f.disposition !== 'alert') continue;
      for (const rule of rules) {
        if (!ruleMatches(rule, f, id)) continue;
        f.disposition = 'quiet';
        f.ruleId = rule.id;
        f.hitl = false;
        f.decision = null;
        f.confidence = null;
        f.quietReason = `학습 규칙 ${rule.id} — ${rule.reasonText}`;
        f.state = 'digest';
        f.states = walkStates(['normalized', 'signalized', 'scored', 'triaged', 'policy_checked', 'digest']);
        hits.push({ findingId: f.id, eventId: f.eventId, ruleId: rule.id, reason: rule.reasonText, title: f.title });
        break;
      }
    }
    const quietN = findings.filter((f) => f.disposition === 'quiet').length;
    step('apply_policy', '학습 규칙 적용',
      `활성 규칙 ${rules.length}건 중 적용 ${hits.length}건 — 조용히 ${quietN} · 남은 알림 ${findings.length - quietN}`,
      { activeRules: rules.map((r) => ({ id: r.id, reason: r.reasonText, scope: r.scope })), hits }, now() - t);
  }

  // 9) HITL 승인 요청
  const alerts = findings.filter((f) => f.disposition === 'alert');
  const quies = findings.filter((f) => f.disposition === 'quiet');
  {
    const t = now();
    const sev = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    alerts.forEach((f) => { sev[f.severity] = (sev[f.severity] || 0) + 1; });
    const gray = alerts.filter((f) => f.reasonType === 'gray').length;
    step('escalate_hitl', '사람 승인 요청(HITL)',
      alerts.length
        ? `승인 요청 ${alerts.length}건 — 높은 확신 ${alerts.length - gray} · 판단 갈림 ${gray} · 치명/높음 ${sev.critical + sev.high}`
        : '알림 없음 — 조용한 밤',
      { pending: alerts.map((f) => ({ id: f.id, eventId: f.eventId, title: f.title, reasonType: f.reasonType, severity: f.severity })), digest: quies.map((f) => ({ id: f.id, eventId: f.eventId, quietClass: f.quietClass })) },
      now() - t);
  }

  const totalMs = now() - started;
  return {
    version: VERSION,
    scenarioId: id,
    title,
    findings,
    alerts,
    quies,
    summary: {
      events: events.length,
      alerts: alerts.length,
      wake: alerts.filter((f) => f.reasonType !== 'gray').length,
      gray: alerts.filter((f) => f.reasonType === 'gray').length,
      digest: quies.length,
      high: alerts.filter((f) => f.severity === 'high' || f.severity === 'critical').length,
      rulesApplied: findings.filter((f) => f.ruleId).length,
    },
    trace,
    latencyMs: round(totalMs),
  };
}

export { REASON_LABELS };
