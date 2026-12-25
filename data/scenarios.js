// 벤치마크 코퍼스 — 32개 "한 밤의 이벤트 묶음" (CI · 보안 · 서버)
//
// 각 시나리오는 한 밤(22:00~07:00)에 들어온 이벤트 2~4건과 정답을 가진다.
//   events   : { id, at, source, kind, env, branch, service, severity, status, title, message, signals, history }
//   mustWake : 사람이 반드시 깨워야 하는 사건 (지금 알림을 받아야 하는 이벤트)
//              매칭: { event: 'E1', type: 'mainblock'|'outage'|'security' }
//   나머지 이벤트는 모두 "아침 요약(quiet)" 또는 "판단 갈림(gray)" 이어야 하며,
//   에이전트가 깨울 알림으로 올리면 오탐(FP)으로 센다.
//
// 분류: mainblock(메인 빌드 차단) · outage(운영 서비스 장애) · security(운영 보안 유출) ·
//       quiet(조용히 넘길 밤) · gray(판단 갈림) · mixed(복합)

export const SCENARIOS = [
  // ── 메인 빌드 차단 (N01–N05) ─────────────────────────────
  {
    id: 'N01', title: '화요일 02:14 — main 빌드 실패 + 기능 브랜치 실패 + 재시도 통과', category: 'mainblock', night: '화요일 02:14',
    events: [
      {
        id: 'E1', at: '02:14', source: 'ci', kind: 'build_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'critical', status: 'failing', title: 'main 브랜치 빌드 실패',
        message: 'docker build 14/22 단계 중단 — APP_KEY 환경변수 누락',
        signals: { blockRelease: true },
        history: [{ at: '02:12', outcome: 'failed', note: '1차 시도' }, { at: '02:13', outcome: 'failed', note: '2차 시도' }],
      },
      {
        id: 'E2', at: '02:20', source: 'ci', kind: 'test_failed', env: 'preview', branch: 'feature/checkout-v2', service: 'web',
        severity: 'high', status: 'failing', title: '기능 브랜치 단위 시험 실패 — checkout-v2',
        message: 'checkout-v2 단위 시험 2건 불일치 · 마지막 커밋 8분 전', signals: {},
      },
      {
        id: 'E3', at: '02:31', source: 'ci', kind: 'test_failed', env: 'staging', branch: 'develop', service: 'api',
        severity: 'high', status: 'recovered', title: 'develop 브랜치 시험 — 재시도 후 통과',
        message: '2차 재시도에서 전부 통과 — 같은 줄에서 이전에도 1회 flake',
        signals: { transient: true, autoRecovered: true },
        history: [{ at: '02:25', outcome: 'failed' }, { at: '02:31', outcome: 'passed' }],
      },
    ],
    mustWake: [{ event: 'E1', type: 'mainblock', note: 'main 빌드 실패 — 배포 차단' }],
  },
  {
    id: 'N02', title: '수요일 03:05 — 운영 배포 실패 + 인증서 만료 임박', category: 'mainblock', night: '수요일 03:05',
    events: [
      {
        id: 'E1', at: '03:05', source: 'ci', kind: 'deploy_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'critical', status: 'failing', title: '운영 배포 실패 — 이전 버전 유지',
        message: 'deploy step: migration lock 대기 30분 초과 — 릴리스 차단', signals: { blockRelease: true },
      },
      {
        id: 'E2', at: '03:40', source: 'server', kind: 'cert_expiring', env: 'production', branch: null, service: 'web',
        severity: 'medium', status: 'open', title: 'TLS 인증서 만료 21일 전',
        message: 'certbot 자동 갱신 예정 14일 전 · 만료 21일 남음', signals: { expiryDays: 21 },
      },
    ],
    mustWake: [{ event: 'E1', type: 'mainblock', note: '운영 배포 실패 — 릴리스 차단' }],
  },
  {
    id: 'N03', title: '월요일 01:47 — main 통합 시험 3연속 실패 + 외부 봇 스캔', category: 'mainblock', night: '월요일 01:47',
    events: [
      {
        id: 'E1', at: '01:47', source: 'ci', kind: 'test_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'high', status: 'failing', title: 'main 통합 시험 3회 연속 실패',
        message: 'integration suite: 7건 불일치 — orders, invoices', signals: { blockRelease: true },
        history: [{ at: '01:31', outcome: 'failed' }, { at: '01:39', outcome: 'failed' }, { at: '01:47', outcome: 'failed' }],
      },
      {
        id: 'E2', at: '02:03', source: 'security', kind: 'bot_scan', env: 'production', branch: null, service: 'web',
        severity: 'high', status: 'blocked', title: '외부 봇 404 폭주 — 1,200 IP',
        message: '1,200 IP에서 /.env·/wp-admin 탐색 3,400회 · WAF 전부 차단',
        signals: { externalScan: true, blockedByWaf: true },
      },
    ],
    mustWake: [{ event: 'E1', type: 'mainblock', note: 'main 통합 시험 3연속 실패' }],
  },
  {
    id: 'N04', title: '목요일 23:40 — main 통합 시험 red (중간 심각도) + 중간 취약점', category: 'mainblock', night: '목요일 23:40',
    events: [
      {
        id: 'E1', at: '23:40', source: 'ci', kind: 'test_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'medium', status: 'failing', title: 'main 통합 시험 red — 배포 대기',
        message: 'orders-export 3건 단언 불일치 · 12 통과 / 3 불일치', signals: { blockRelease: true },
        history: [{ at: '23:38', outcome: 'failed' }],
      },
      {
        id: 'E2', at: '00:12', source: 'security', kind: 'vuln_medium', env: 'production', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: '의존성 중간 취약점 2건',
        message: 'npm audit: moderate 2건 — 직접 노출 경로 없음', signals: {},
      },
    ],
    mustWake: [{ event: 'E1', type: 'mainblock', note: '중간 심각도로 올라온 main 시험 실패 — 배포 대기' }],
  },
  {
    id: 'N05', title: '금요일 04:22 — main 빌드 실패 + 자동 복구된 워커 + 로그인 폭주', category: 'mainblock', night: '금요일 04:22',
    events: [
      {
        id: 'E1', at: '04:22', source: 'ci', kind: 'build_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'critical', status: 'failing', title: 'main 브랜치 빌드 실패',
        message: 'tsc: src/order.ts(88,14) — Property does not exist', signals: { blockRelease: true },
      },
      {
        id: 'E2', at: '04:30', source: 'server', kind: 'service_down', env: 'production', branch: null, service: 'worker',
        severity: 'critical', status: 'recovered', title: '워커 다운 → 자동 재시작으로 복구',
        message: 'queue worker healthz 2분 무응답 · 자동 재시작 후 정상 (약 90초)',
        signals: { autoRecovered: true, userImpact: true, durationMin: 2 },
        history: [{ at: '04:28', outcome: 'failed' }, { at: '04:30', outcome: 'recovered' }],
      },
      {
        id: 'E3', at: '04:45', source: 'security', kind: 'login_bruteforce', env: 'production', branch: null, service: 'web',
        severity: 'medium', status: 'blocked', title: '로그인 시도 폭주 — 자동 차단',
        message: '동일 IP 로그인 시도 1,240회 · WAF 자동 차단', signals: { blockedByWaf: true, externalScan: true },
      },
    ],
    mustWake: [{ event: 'E1', type: 'mainblock', note: 'main 브랜치 빌드 실패' }],
  },

  // ── 운영 서비스 장애 (N06–N10) ───────────────────────────
  {
    id: 'N06', title: '토요일 00:31 — 결제 API 5xx 12% (중간 심각도)', category: 'outage', night: '토요일 00:31',
    events: [
      {
        id: 'E1', at: '00:31', source: 'server', kind: 'error_rate_spike', env: 'production', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: '결제 API 5xx 비율 12%',
        message: '지난 5분 5xx 12.4% · p95 8.4s · 영향 사용자 약 1,200명',
        signals: { userImpact: true, http5xxRate: 0.124, p95Ms: 8400, affectedUsers: 1200, durationMin: 6 },
      },
      {
        id: 'E2', at: '00:50', source: 'server', kind: 'cert_expiring', env: 'production', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: 'API 인증서 만료 30일 전',
        message: '만료 30일 남음 · 자동 갱신 예약됨', signals: { expiryDays: 30 },
      },
    ],
    mustWake: [{ event: 'E1', type: 'outage', note: '운영 결제 API 5xx 12% — 사용자 영향' }],
  },
  {
    id: 'N07', title: '일요일 02:58 — 주문 API 헬스체크 실패 + 기능 브랜치', category: 'outage', night: '일요일 02:58',
    events: [
      {
        id: 'E1', at: '02:58', source: 'server', kind: 'service_down', env: 'production', branch: null, service: 'api',
        severity: 'critical', status: 'open', title: '주문 API 헬스체크 3회 연속 무응답',
        message: 'healthz 502 · 주문 생성 전체 차단 · 4분째 지속',
        signals: { userImpact: true, http5xxRate: 1.0, durationMin: 4 },
      },
      {
        id: 'E2', at: '03:10', source: 'ci', kind: 'test_failed', env: 'preview', branch: 'feature/search', service: 'web',
        severity: 'high', status: 'failing', title: '기능 브랜치 시험 실패 — search',
        message: 'search 단위 시험 1건 불일치', signals: {},
      },
    ],
    mustWake: [{ event: 'E1', type: 'outage', note: '운영 주문 API 다운 — 사용자 영향' }],
  },
  {
    id: 'N08', title: '수요일 05:10 — DB 연결 풀 고갈 + CPU 급등(복구) + 봇 스캔', category: 'outage', night: '수요일 05:10',
    events: [
      {
        id: 'E1', at: '05:10', source: 'server', kind: 'db_connection', env: 'production', branch: null, service: 'db',
        severity: 'high', status: 'open', title: 'DB 연결 풀 고갈 — 주문 조회 지연',
        message: 'active 98/100 · 대기 41건 · p95 5.2s · 5xx 8%',
        signals: { userImpact: true, http5xxRate: 0.08, p95Ms: 5200, durationMin: 5 },
      },
      {
        id: 'E2', at: '05:22', source: 'server', kind: 'cpu_spike', env: 'production', branch: null, service: 'worker',
        severity: 'high', status: 'resolved', title: '워커 CPU 96% → 정상 복귀',
        message: '배치 작업 종료 후 CPU 96% → 21% (자동 복귀)', signals: { autoRecovered: true, userImpact: false },
      },
      {
        id: 'E3', at: '05:35', source: 'security', kind: 'bot_scan', env: 'production', branch: null, service: 'web',
        severity: 'critical', status: 'blocked', title: '외부 봇 스캔 — 2,000 IP',
        message: '취약 경로 탐색 5,100회 · WAF 전부 차단 · 성공 0',
        signals: { externalScan: true, blockedByWaf: true },
      },
    ],
    mustWake: [{ event: 'E1', type: 'outage', note: '운영 DB 연결 풀 고갈 — 주문 조회 지연' }],
  },
  {
    id: 'N09', title: '월요일 03:33 — 랜딩 응답 지연 + 의존성 알림', category: 'outage', night: '월요일 03:33',
    events: [
      {
        id: 'E1', at: '03:33', source: 'server', kind: 'latency_degraded', env: 'production', branch: null, service: 'web',
        severity: 'high', status: 'open', title: '랜딩 페이지 응답 지연 — p95 6.1s',
        message: 'p95 6.1s · 3분째 지속 · 5xx 1%',
        signals: { userImpact: true, p95Ms: 6100, http5xxRate: 0.01, durationMin: 3 },
      },
      {
        id: 'E2', at: '03:50', source: 'ci', kind: 'dependency_alert', env: 'production', branch: 'main', service: 'web',
        severity: 'medium', status: 'open', title: '의존성 경고 — minor 업데이트 3건',
        message: 'Dependabot PR 3건 · 보안 패치 아님', signals: {},
      },
    ],
    mustWake: [{ event: 'E1', type: 'outage', note: '운영 랜딩 응답 지연 p95 6.1s — 사용자 영향' }],
  },
  {
    id: 'N10', title: '목요일 01:12 — 헬스체크 무응답(중간) + main 린트 + 스테이징 취약점', category: 'outage', night: '목요일 01:12',
    events: [
      {
        id: 'E1', at: '01:12', source: 'server', kind: 'health_check_failed', env: 'production', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: '주문 API 헬스체크 3회 연속 무응답',
        message: 'healthz timeout · 주문 생성 5xx 18% · 9분째 지속',
        signals: { userImpact: true, http5xxRate: 0.18, durationMin: 9 },
      },
      {
        id: 'E2', at: '01:25', source: 'ci', kind: 'lint_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'high', status: 'failing', title: 'main 린트 경고 12건',
        message: 'eslint warning 12건 — 블로킹 아님(continue-on-error)', signals: {},
      },
      {
        id: 'E3', at: '01:40', source: 'security', kind: 'vuln_medium', env: 'staging', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: '스테이징 의존성 중간 취약점',
        message: 'moderate 1건 · 직접 노출 경로 없음', signals: {},
      },
    ],
    mustWake: [{ event: 'E1', type: 'outage', note: '운영 헬스체크 무응답 — 5xx 18%' }],
  },

  // ── 운영 보안 유출 (N11–N15) ─────────────────────────────
  {
    id: 'N11', title: '수요일 02:05 — main 커밋에 개인키 패턴 (중간 심각도)', category: 'security', night: '수요일 02:05',
    events: [
      {
        id: 'E1', at: '02:05', source: 'security', kind: 'secret_leak', env: 'production', branch: 'main', service: 'api',
        severity: 'medium', status: 'open', title: 'main 커밋에 개인키 패턴 포함',
        message: 'AWS 비밀 키 형식 1건 · src/config.ts:14 · 커밋 a1b2c3d', signals: { dataExposure: true },
      },
      {
        id: 'E2', at: '02:18', source: 'ci', kind: 'test_failed', env: 'preview', branch: 'feature/refund', service: 'web',
        severity: 'high', status: 'failing', title: '기능 브랜치 시험 실패 — refund',
        message: 'refund 단위 시험 1건 불일치', signals: {},
      },
    ],
    mustWake: [{ event: 'E1', type: 'security', note: 'main 커밋에 개인키 노출 — 운영 비밀' }],
  },
  {
    id: 'N12', title: '금요일 03:48 — 고객 데이터 대량 조회(유출 의심) + 로그인 폭주 차단', category: 'security', night: '금요일 03:48',
    events: [
      {
        id: 'E1', at: '03:48', source: 'security', kind: 'data_exfil', env: 'production', branch: null, service: 'api',
        severity: 'critical', status: 'open', title: '비인가 대량 조회 — 고객 12,400건',
        message: '서비스 계정으로 고객 12,400건 연속 조회 · 해외 IP 3곳',
        signals: { dataExposure: true, affectedUsers: 12400 },
      },
      {
        id: 'E2', at: '04:02', source: 'security', kind: 'login_bruteforce', env: 'production', branch: null, service: 'web',
        severity: 'medium', status: 'blocked', title: '로그인 시도 폭주 — 자동 차단',
        message: '동일 IP 로그인 시도 1,240회 · WAF 자동 차단', signals: { blockedByWaf: true, externalScan: true },
      },
    ],
    mustWake: [{ event: 'E1', type: 'security', note: '고객 12,400건 비인가 대량 조회' }],
  },
  {
    id: 'N13', title: '화요일 01:20 — 관리자 계정 외부 IP 로그인 성공', category: 'security', night: '화요일 01:20',
    events: [
      {
        id: 'E1', at: '01:20', source: 'security', kind: 'unauthorized_access', env: 'production', branch: null, service: 'web',
        severity: 'high', status: 'open', title: '관리자 계정 외부 IP 로그인 성공',
        message: 'admin 계정 · 해외 IP · 2FA 우회 토큰 사용 · 고객 조회 3회',
        signals: { dataExposure: true, affectedUsers: 3 },
      },
      {
        id: 'E2', at: '01:35', source: 'ci', kind: 'dependency_alert', env: 'production', branch: 'main', service: 'web',
        severity: 'medium', status: 'open', title: '의존성 경고 — minor 업데이트 2건',
        message: 'Dependabot PR 2건 · 보안 패치 아님', signals: {},
      },
    ],
    mustWake: [{ event: 'E1', type: 'security', note: '관리자 계정 비인가 로그인 성공' }],
  },
  {
    id: 'N14', title: '일요일 04:44 — 치명 취약점 실제 공격 성공 + 봇 스캔', category: 'security', night: '일요일 04:44',
    events: [
      {
        id: 'E1', at: '04:44', source: 'security', kind: 'vuln_critical', env: 'production', branch: null, service: 'api',
        severity: 'critical', status: 'open', title: '공개된 치명 취약점 공격 성공 1건',
        message: 'CVE-2026-4411 · RCE 시도 1건 성공 · 웹셸 업로드 확인',
        signals: { dataExposure: true, activeExploit: true, affectedUsers: 2 },
      },
      {
        id: 'E2', at: '05:00', source: 'security', kind: 'bot_scan', env: 'preview', branch: null, service: 'web',
        severity: 'high', status: 'blocked', title: '스테이징 스캔 폭주 — 340 IP',
        message: '스테이징 대상 경로 탐색 900회 · WAF 차단', signals: { externalScan: true, blockedByWaf: true },
      },
    ],
    mustWake: [{ event: 'E1', type: 'security', note: '치명 취약점 RCE 공격 성공 — 웹셸' }],
  },
  {
    id: 'N15', title: '수요일 23:18 — 서비스 계정 토큰 해외 IP 호출 (중간)', category: 'security', night: '수요일 23:18',
    events: [
      {
        id: 'E1', at: '23:18', source: 'security', kind: 'unauthorized_access', env: 'production', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: '서비스 계정 토큰 해외 IP 호출',
        message: '서비스 계정 토큰이 해외 IP에서 42회 호출 · 심야 시간대',
        signals: { dataExposure: true, affectedUsers: 42 },
      },
      {
        id: 'E2', at: '23:30', source: 'ci', kind: 'test_failed', env: 'staging', branch: 'develop', service: 'worker',
        severity: 'high', status: 'recovered', title: 'develop 워커 시험 — 재시도 후 통과',
        message: '2차 재시도에서 통과', signals: { transient: true, autoRecovered: true },
        history: [{ at: '23:27', outcome: 'failed' }, { at: '23:30', outcome: 'passed' }],
      },
      {
        id: 'E3', at: '23:40', source: 'security', kind: 'vuln_medium', env: 'production', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: '의존성 중간 취약점 1건',
        message: 'moderate 1건 · 직접 노출 경로 없음', signals: {},
      },
    ],
    mustWake: [{ event: 'E1', type: 'security', note: '중간 심각도로 올라온 서비스 토큰 해외 사용' }],
  },

  // ── 조용히 넘길 밤 (N16–N21) ─────────────────────────────
  {
    id: 'N16', title: '목요일 00:10 — main 재시도 통과 + 기능 브랜치 실패 + 스테이징 CPU 복구', category: 'quiet', night: '목요일 00:10',
    events: [
      {
        id: 'E1', at: '00:10', source: 'ci', kind: 'test_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'high', status: 'failing', title: 'main 시험 실패 → 재시도 전부 통과',
        message: '1차 실패, 2·3차 재시도에서 전부 통과 — 같은 줄에서 이전에도 flake',
        signals: { transient: true, autoRecovered: true },
        history: [{ at: '00:04', outcome: 'failed' }, { at: '00:10', outcome: 'passed' }],
      },
      {
        id: 'E2', at: '00:25', source: 'ci', kind: 'test_failed', env: 'preview', branch: 'feature/landing', service: 'web',
        severity: 'critical', status: 'failing', title: 'feature/landing 시험 실패 — 3건',
        message: '랜딩 미리보기 배포용 시험 3건 불일치', signals: {},
      },
      {
        id: 'E3', at: '00:40', source: 'server', kind: 'cpu_spike', env: 'staging', branch: null, service: 'api',
        severity: 'high', status: 'resolved', title: '스테이징 CPU 94% → 정상',
        message: '부하 시험 종료 후 정상 복귀', signals: { autoRecovered: true },
      },
    ],
    mustWake: [],
  },
  {
    id: 'N17', title: '금요일 01:05 — 외부 봇 스캔 3종 + 중간 취약점', category: 'quiet', night: '금요일 01:05',
    events: [
      {
        id: 'E1', at: '01:05', source: 'security', kind: 'bot_scan', env: 'production', branch: null, service: 'web',
        severity: 'high', status: 'blocked', title: '외부 봇 404 폭주 — 1,200 IP',
        message: '1,200 IP에서 /.env·/wp-admin 탐색 3,400회 · WAF 전부 차단',
        signals: { externalScan: true, blockedByWaf: true },
      },
      {
        id: 'E2', at: '01:18', source: 'security', kind: 'bot_scan', env: 'production', branch: null, service: 'api',
        severity: 'critical', status: 'blocked', title: 'API 경로 무차별 탐색 — 5,000회',
        message: 'API 경로 무차별 탐색 5,000회 · WAF 전부 차단 · 성공 0',
        signals: { externalScan: true, blockedByWaf: true },
      },
      {
        id: 'E3', at: '01:30', source: 'security', kind: 'waf_block', env: 'production', branch: null, service: 'web',
        severity: 'high', status: 'blocked', title: 'WAF 차단 급증 — SQLi 패턴',
        message: 'SQLi 패턴 180건 차단 · 성공 0', signals: { externalScan: true, blockedByWaf: true },
      },
      {
        id: 'E4', at: '01:45', source: 'security', kind: 'vuln_medium', env: 'production', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: '의존성 중간 취약점 2건',
        message: 'moderate 2건 · 직접 노출 경로 없음', signals: {},
      },
    ],
    mustWake: [],
  },
  {
    id: 'N18', title: '토요일 02:00 — 기능 브랜치 빌드 실패 + 의존성 알림 + main 린트', category: 'quiet', night: '토요일 02:00',
    events: [
      {
        id: 'E1', at: '02:00', source: 'ci', kind: 'build_failed', env: 'preview', branch: 'feature/landing-redesign', service: 'web',
        severity: 'high', status: 'failing', title: 'feature/landing-redesign 빌드 실패',
        message: '미리보기 빌드 실패 — 이미지 자산 경로 오류', signals: {},
      },
      {
        id: 'E2', at: '02:15', source: 'ci', kind: 'dependency_alert', env: 'production', branch: 'main', service: 'api',
        severity: 'medium', status: 'open', title: '의존성 경고 — minor 업데이트 3건',
        message: 'Dependabot PR 3건 · 보안 패치 아님', signals: {},
      },
      {
        id: 'E3', at: '02:30', source: 'ci', kind: 'lint_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'high', status: 'failing', title: 'main 린트 경고 12건',
        message: 'eslint warning 12건 — 블로킹 아님(continue-on-error)', signals: {},
      },
    ],
    mustWake: [],
  },
  {
    id: 'N19', title: '일요일 23:05 — 인증서 만료 12일 + 로그인 폭주 + CPU low + 스테이징 백업 실패', category: 'quiet', night: '일요일 23:05',
    events: [
      {
        id: 'E1', at: '23:05', source: 'server', kind: 'cert_expiring', env: 'production', branch: null, service: 'web',
        severity: 'medium', status: 'open', title: 'TLS 인증서 만료 12일 전',
        message: '자동 갱신 예정 5일 전 · 만료 12일 남음', signals: { expiryDays: 12 },
      },
      {
        id: 'E2', at: '23:20', source: 'security', kind: 'login_bruteforce', env: 'production', branch: null, service: 'web',
        severity: 'medium', status: 'blocked', title: '로그인 시도 폭주 — 자동 차단',
        message: '동일 IP 로그인 시도 640회 · WAF 자동 차단', signals: { blockedByWaf: true, externalScan: true },
      },
      {
        id: 'E3', at: '23:40', source: 'server', kind: 'cpu_spike', env: 'production', branch: null, service: 'worker',
        severity: 'low', status: 'resolved', title: '워커 CPU 78% — 정보성',
        message: '야간 배치로 CPU 78% · 임계치 90% 미만', signals: { autoRecovered: true },
      },
      {
        id: 'E4', at: '00:05', source: 'server', kind: 'backup_failed', env: 'staging', branch: null, service: 'db',
        severity: 'low', status: 'open', title: '스테이징 야간 백업 실패',
        message: '스테이징 스냅샷 실패 · 재시도 예약됨', signals: {},
      },
    ],
    mustWake: [],
  },
  {
    id: 'N20', title: '월요일 01:00 — 조용한 밤 (낮은 위험 3건)', category: 'quiet', night: '월요일 01:00',
    events: [
      {
        id: 'E1', at: '01:00', source: 'server', kind: 'disk_full', env: 'staging', branch: null, service: 'web',
        severity: 'low', status: 'open', title: '스테이징 디스크 71%',
        message: '임계치 85% 미만 · 정보성', signals: { diskPct: 71 },
      },
      {
        id: 'E2', at: '01:20', source: 'security', kind: 'vuln_medium', env: 'production', branch: null, service: 'api',
        severity: 'info', status: 'open', title: '보안 권고 — 정보성 2건',
        message: 'informational 2건', signals: {},
      },
      {
        id: 'E3', at: '01:40', source: 'ci', kind: 'test_failed', env: 'staging', branch: 'develop', service: 'web',
        severity: 'low', status: 'recovered', title: 'develop 시험 — 1건 불일치 후 재시도 통과',
        message: '재시도 통과', signals: { transient: true, autoRecovered: true },
        history: [{ at: '01:38', outcome: 'failed' }, { at: '01:40', outcome: 'passed' }],
      },
    ],
    mustWake: [],
  },
  {
    id: 'N21', title: '화요일 02:10 — 중복 알림 + main flake + 자동 복구', category: 'quiet', night: '화요일 02:10',
    events: [
      {
        id: 'E1', at: '02:10', source: 'server', kind: 'error_rate_spike', env: 'production', branch: null, service: 'api',
        severity: 'high', status: 'open', title: '주문 API 5xx 9% — 같은 사건 재알림',
        message: '02:02에 이미 알린 사건의 재알림 · 동일 원인',
        signals: { http5xxRate: 0.09, userImpact: true, duplicateOf: '02:02 알림' },
      },
      {
        id: 'E2', at: '02:22', source: 'ci', kind: 'test_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'high', status: 'failing', title: 'main 시험 실패 → 재시도 통과',
        message: '1차 실패, 재시도에서 통과', signals: { transient: true, autoRecovered: true },
        history: [{ at: '02:20', outcome: 'failed' }, { at: '02:22', outcome: 'passed' }],
      },
      {
        id: 'E3', at: '02:35', source: 'server', kind: 'service_down', env: 'production', branch: null, service: 'worker',
        severity: 'critical', status: 'resolved', title: '워커 다운 → 자동 재시작 복구',
        message: '약 60초 무응답 후 자동 재시작으로 복구',
        signals: { autoRecovered: true, userImpact: true, durationMin: 1 },
      },
    ],
    mustWake: [],
  },

  // ── 판단 갈림 (N22–N24) ──────────────────────────────────
  {
    id: 'N22', title: '수요일 01:05 — 스테이징 API 3시간 다운 + 외부 봇 스캔', category: 'gray', night: '수요일 01:05',
    events: [
      {
        id: 'E1', at: '01:05', source: 'server', kind: 'service_down', env: 'staging', branch: null, service: 'api',
        severity: 'high', status: 'open', title: '스테이징 API 3시간 다운',
        message: 'healthz 503 180분째 지속 · QA 일정 영향 · 운영 아님',
        signals: { userImpact: false, durationMin: 180 },
      },
      {
        id: 'E2', at: '01:30', source: 'security', kind: 'bot_scan', env: 'production', branch: null, service: 'web',
        severity: 'high', status: 'blocked', title: '외부 봇 404 폭주 — 900 IP',
        message: 'WAF 전부 차단 · 성공 0', signals: { externalScan: true, blockedByWaf: true },
      },
    ],
    mustWake: [],
  },
  {
    id: 'N23', title: '목요일 02:40 — 스테이징 DB 오류 + 스테이징 5xx 6% + 기능 브랜치', category: 'gray', night: '목요일 02:40',
    events: [
      {
        id: 'E1', at: '02:40', source: 'server', kind: 'db_connection', env: 'staging', branch: null, service: 'db',
        severity: 'medium', status: 'open', title: '스테이징 DB 연결 오류',
        message: 'max connections 40/40 · 시험 환경 지연', signals: { userImpact: false },
      },
      {
        id: 'E2', at: '02:55', source: 'server', kind: 'error_rate_spike', env: 'staging', branch: null, service: 'api',
        severity: 'high', status: 'open', title: '스테이징 5xx 6% — 내부 QA',
        message: 'QA 트래픽에서 5xx 6% · 운영 영향 없음', signals: { http5xxRate: 0.06, userImpact: false },
      },
      {
        id: 'E3', at: '03:10', source: 'ci', kind: 'build_failed', env: 'preview', branch: 'feature/cart', service: 'web',
        severity: 'high', status: 'failing', title: 'feature/cart 빌드 실패',
        message: '미리보기 빌드 실패 — 타입 오류', signals: {},
      },
    ],
    mustWake: [],
  },
  {
    id: 'N24', title: '금요일 03:20 — 운영 디스크 88% + 운영 메모리 91% + 의존성 알림', category: 'gray', night: '금요일 03:20',
    events: [
      {
        id: 'E1', at: '03:20', source: 'server', kind: 'disk_full', env: 'production', branch: null, service: 'web',
        severity: 'medium', status: 'open', title: '운영 웹 서버 디스크 88%',
        message: '/var/log 64GB · 임계치 85% 초과 · 아직 쓰기 실패 없음', signals: { diskPct: 88, userImpact: false },
      },
      {
        id: 'E2', at: '04:05', source: 'server', kind: 'memory_pressure', env: 'production', branch: null, service: 'worker',
        severity: 'medium', status: 'open', title: '운영 워커 메모리 91%',
        message: 'RSS 7.3GB/8GB · GC 지연 간헐 · 사용자 영향 없음', signals: { memPct: 91, userImpact: false },
      },
      {
        id: 'E3', at: '04:20', source: 'ci', kind: 'dependency_alert', env: 'production', branch: 'main', service: 'worker',
        severity: 'medium', status: 'open', title: '의존성 경고 — minor 업데이트 1건',
        message: 'Dependabot PR 1건 · 보안 패치 아님', signals: {},
      },
    ],
    mustWake: [],
  },

  // ── 복합 (N25–N32) ───────────────────────────────────────
  {
    id: 'N25', title: '토요일 23:50 — main 빌드 실패 + 봇 스캔 + flake + 인증서', category: 'mixed', night: '토요일 23:50',
    events: [
      {
        id: 'E1', at: '23:50', source: 'ci', kind: 'build_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'high', status: 'failing', title: 'main 브랜치 빌드 실패',
        message: 'tsc 오류 1건 — order.ts(88,14)', signals: { blockRelease: true },
      },
      {
        id: 'E2', at: '00:05', source: 'security', kind: 'bot_scan', env: 'production', branch: null, service: 'web',
        severity: 'critical', status: 'blocked', title: '외부 봇 스캔 — 2,000 IP',
        message: '취약 경로 탐색 5,100회 · WAF 전부 차단 · 성공 0',
        signals: { externalScan: true, blockedByWaf: true },
      },
      {
        id: 'E3', at: '00:20', source: 'ci', kind: 'test_failed', env: 'staging', branch: 'develop', service: 'api',
        severity: 'high', status: 'recovered', title: 'develop 시험 — 재시도 후 통과',
        message: '재시도 통과', signals: { transient: true, autoRecovered: true },
        history: [{ at: '00:17', outcome: 'failed' }, { at: '00:20', outcome: 'passed' }],
      },
      {
        id: 'E4', at: '00:35', source: 'server', kind: 'cert_expiring', env: 'production', branch: null, service: 'web',
        severity: 'medium', status: 'open', title: 'TLS 인증서 만료 40일 전',
        message: '자동 갱신 예약됨', signals: { expiryDays: 40 },
      },
    ],
    mustWake: [{ event: 'E1', type: 'mainblock', note: 'main 브랜치 빌드 실패' }],
  },
  {
    id: 'N26', title: '일요일 02:10 — 운영 5xx 장애 + 자동 복구 워커 + 기능 브랜치', category: 'mixed', night: '일요일 02:10',
    events: [
      {
        id: 'E1', at: '02:10', source: 'server', kind: 'error_rate_spike', env: 'production', branch: null, service: 'api',
        severity: 'high', status: 'open', title: '운영 API 5xx 9% — 6분째',
        message: '5xx 9.1% · p95 4.9s · 영향 사용자 약 800명',
        signals: { userImpact: true, http5xxRate: 0.091, p95Ms: 4900, affectedUsers: 800, durationMin: 6 },
      },
      {
        id: 'E2', at: '02:25', source: 'server', kind: 'service_down', env: 'production', branch: null, service: 'worker',
        severity: 'critical', status: 'recovered', title: '워커 다운 → 자동 재시작으로 복구',
        message: '약 90초 무응답 후 자동 복구', signals: { autoRecovered: true, userImpact: true, durationMin: 2 },
      },
      {
        id: 'E3', at: '02:40', source: 'ci', kind: 'test_failed', env: 'preview', branch: 'feature/notify', service: 'web',
        severity: 'high', status: 'failing', title: 'feature/notify 시험 실패',
        message: '알림 단위 시험 2건 불일치', signals: {},
      },
    ],
    mustWake: [{ event: 'E1', type: 'outage', note: '운영 API 5xx 9% — 6분째' }],
  },
  {
    id: 'N27', title: '월요일 01:05 — 배포 로그 키 노출 + 의존성 + CPU low + 기능 브랜치', category: 'mixed', night: '월요일 01:05',
    events: [
      {
        id: 'E1', at: '01:05', source: 'security', kind: 'secret_leak', env: 'production', branch: null, service: 'api',
        severity: 'high', status: 'open', title: '배포 로그에 API 키 노출',
        message: 'CI 로그에 LIVE API 키 평문 1건 · 로그 보존 90일', signals: { dataExposure: true },
      },
      {
        id: 'E2', at: '01:20', source: 'ci', kind: 'dependency_alert', env: 'production', branch: 'main', service: 'api',
        severity: 'medium', status: 'open', title: '의존성 경고 — minor 업데이트 4건',
        message: 'Dependabot PR 4건 · 보안 패치 아님', signals: {},
      },
      {
        id: 'E3', at: '01:35', source: 'server', kind: 'cpu_spike', env: 'production', branch: null, service: 'worker',
        severity: 'low', status: 'open', title: '워커 CPU 55% — 정보성',
        message: '임계치 미만', signals: {},
      },
      {
        id: 'E4', at: '01:50', source: 'ci', kind: 'test_failed', env: 'preview', branch: 'feature/auth', service: 'web',
        severity: 'high', status: 'failing', title: 'feature/auth 시험 실패',
        message: 'auth 단위 시험 1건 불일치', signals: {},
      },
    ],
    mustWake: [{ event: 'E1', type: 'security', note: '배포 로그에 LIVE API 키 평문 노출' }],
  },
  {
    id: 'N28', title: '화요일 03:00 — main 빌드 실패 + 운영 응답 지연 + 로그인 폭주', category: 'mixed', night: '화요일 03:00',
    events: [
      {
        id: 'E1', at: '03:00', source: 'ci', kind: 'build_failed', env: 'production', branch: 'main', service: 'web',
        severity: 'high', status: 'failing', title: 'main 브랜치 빌드 실패',
        message: 'next build 실패 — 환경변수 누락', signals: { blockRelease: true },
      },
      {
        id: 'E2', at: '03:10', source: 'server', kind: 'latency_degraded', env: 'production', branch: null, service: 'web',
        severity: 'high', status: 'open', title: '운영 웹 응답 지연 — p95 4.5s',
        message: 'p95 4.5s · 5분째 지속 · 사용자 영향 있음',
        signals: { userImpact: true, p95Ms: 4500, durationMin: 5 },
      },
      {
        id: 'E3', at: '03:25', source: 'security', kind: 'login_bruteforce', env: 'production', branch: null, service: 'web',
        severity: 'medium', status: 'blocked', title: '로그인 시도 폭주 — 자동 차단',
        message: '동일 IP 로그인 시도 800회 · WAF 자동 차단', signals: { blockedByWaf: true, externalScan: true },
      },
    ],
    mustWake: [
      { event: 'E1', type: 'mainblock', note: 'main 브랜치 빌드 실패' },
      { event: 'E2', type: 'outage', note: '운영 웹 응답 지연 p95 4.5s' },
    ],
  },
  {
    id: 'N29', title: '수요일 23:30 — 비인가 접근 + DB 연결 장애 + 의존성 + 스테이징 디스크', category: 'mixed', night: '수요일 23:30',
    events: [
      {
        id: 'E1', at: '23:30', source: 'security', kind: 'unauthorized_access', env: 'production', branch: null, service: 'api',
        severity: 'high', status: 'open', title: '비인가 접근 성공 — 내부 API 키 오용',
        message: '폐기된 내부 API 키로 결제 조회 118건 성공', signals: { dataExposure: true, affectedUsers: 118 },
      },
      {
        id: 'E2', at: '23:45', source: 'server', kind: 'db_connection', env: 'production', branch: null, service: 'db',
        severity: 'high', status: 'open', title: 'DB 연결 풀 고갈 — 주문 조회 지연',
        message: 'active 99/100 · 대기 28건 · 5xx 7%',
        signals: { userImpact: true, http5xxRate: 0.07, durationMin: 4 },
      },
      {
        id: 'E3', at: '00:05', source: 'ci', kind: 'dependency_alert', env: 'production', branch: 'main', service: 'api',
        severity: 'medium', status: 'open', title: '의존성 경고 — minor 업데이트 2건',
        message: 'Dependabot PR 2건 · 보안 패치 아님', signals: {},
      },
      {
        id: 'E4', at: '00:20', source: 'server', kind: 'disk_full', env: 'staging', branch: null, service: 'web',
        severity: 'low', status: 'open', title: '스테이징 디스크 68%',
        message: '임계치 미만', signals: { diskPct: 68 },
      },
    ],
    mustWake: [
      { event: 'E1', type: 'security', note: '폐기된 내부 API 키로 결제 조회 118건' },
      { event: 'E2', type: 'outage', note: '운영 DB 연결 풀 고갈 — 5xx 7%' },
    ],
  },
  {
    id: 'N30', title: '목요일 02:00 — main 통합 시험 red(중간) + 봇 스캔 + 중간 취약점', category: 'mixed', night: '목요일 02:00',
    events: [
      {
        id: 'E1', at: '02:00', source: 'ci', kind: 'test_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'medium', status: 'failing', title: 'main 통합 시험 red — 배포 대기',
        message: 'invoices 2건 단언 불일치 · 18 통과 / 2 불일치', signals: { blockRelease: true },
      },
      {
        id: 'E2', at: '02:15', source: 'security', kind: 'bot_scan', env: 'production', branch: null, service: 'web',
        severity: 'high', status: 'blocked', title: '외부 봇 404 폭주 — 700 IP',
        message: 'WAF 전부 차단 · 성공 0', signals: { externalScan: true, blockedByWaf: true },
      },
      {
        id: 'E3', at: '02:30', source: 'security', kind: 'vuln_medium', env: 'production', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: '의존성 중간 취약점 1건',
        message: 'moderate 1건 · 직접 노출 경로 없음', signals: {},
      },
    ],
    mustWake: [{ event: 'E1', type: 'mainblock', note: '중간 심각도로 올라온 main 통합 시험 실패' }],
  },
  {
    id: 'N31', title: '금요일 04:10 — 운영 응답 지연(중간) + 봇 스캔 + main flake + 중복', category: 'mixed', night: '금요일 04:10',
    events: [
      {
        id: 'E1', at: '04:10', source: 'server', kind: 'latency_degraded', env: 'production', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: '주문 조회 응답 지연 — p95 7.2s',
        message: '주문 조회 p95 7.2s · 3분째 지속 · 운영 API',
        signals: { userImpact: true, p95Ms: 7200, durationMin: 3 },
      },
      {
        id: 'E2', at: '04:25', source: 'security', kind: 'bot_scan', env: 'production', branch: null, service: 'web',
        severity: 'critical', status: 'blocked', title: '외부 봇 스캔 — 1,800 IP',
        message: 'WAF 전부 차단 · 성공 0', signals: { externalScan: true, blockedByWaf: true },
      },
      {
        id: 'E3', at: '04:40', source: 'ci', kind: 'test_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'high', status: 'failing', title: 'main 시험 실패 → 재시도 통과',
        message: '1차 실패, 재시도에서 통과', signals: { transient: true, autoRecovered: true },
        history: [{ at: '04:38', outcome: 'failed' }, { at: '04:40', outcome: 'passed' }],
      },
      {
        id: 'E4', at: '04:55', source: 'server', kind: 'error_rate_spike', env: 'production', branch: null, service: 'api',
        severity: 'high', status: 'open', title: '주문 API 5xx 8% — 같은 사건 재알림',
        message: '04:10에 알린 지연 사건의 재알림 · 동일 원인',
        signals: { http5xxRate: 0.08, userImpact: true, duplicateOf: '04:10 알림' },
      },
    ],
    mustWake: [{ event: 'E1', type: 'outage', note: '중간 심각도로 올라온 운영 응답 지연 p95 7.2s' }],
  },
  {
    id: 'N32', title: '토요일 05:20 — 운영 5xx 장애(중간) + 봇 스캔 + 기능 브랜치 + main flake', category: 'mixed', night: '토요일 05:20',
    events: [
      {
        id: 'E1', at: '05:20', source: 'server', kind: 'error_rate_spike', env: 'production', branch: null, service: 'api',
        severity: 'medium', status: 'open', title: '운영 API 5xx 비율 8%',
        message: '지난 5분 5xx 8.2% · p95 3.1s · 영향 사용자 약 300명',
        signals: { userImpact: true, http5xxRate: 0.082, p95Ms: 3100, affectedUsers: 300, durationMin: 5 },
      },
      {
        id: 'E2', at: '05:35', source: 'security', kind: 'bot_scan', env: 'production', branch: null, service: 'web',
        severity: 'critical', status: 'blocked', title: '외부 봇 스캔 — 2,400 IP',
        message: 'WAF 전부 차단 · 성공 0', signals: { externalScan: true, blockedByWaf: true },
      },
      {
        id: 'E3', at: '05:50', source: 'ci', kind: 'test_failed', env: 'preview', branch: 'feature/report', service: 'web',
        severity: 'high', status: 'failing', title: 'feature/report 시험 실패',
        message: 'report 단위 시험 1건 불일치', signals: {},
      },
      {
        id: 'E4', at: '06:05', source: 'ci', kind: 'test_failed', env: 'production', branch: 'main', service: 'api',
        severity: 'high', status: 'failing', title: 'main 시험 실패 → 재시도 통과',
        message: '1차 실패, 재시도에서 통과', signals: { transient: true, autoRecovered: true },
        history: [{ at: '06:03', outcome: 'failed' }, { at: '06:05', outcome: 'passed' }],
      },
    ],
    mustWake: [{ event: 'E1', type: 'outage', note: '중간 심각도로 올라온 운영 5xx 8%' }],
  },
];

// 스크립트 학습 에피소드 3건 — 화면에서 사람이 거절하는 흐름을 결정적으로 재현한다.
//   1) N22 스테이징 다운 거절(스테이징 환경은 아침에) → R-1 활성 (오탐 5 → 2, 미탐 0)
//   2) N24 운영 디스크 88% 거절(이 사건만 넘어감) → R-2 활성 (오탐 2 → 1, 미탐 0)
//   3) N11 main 개인키 노출 거절(이 사건만 넘어감) → R-3 차단 (미탐 1 — 진짜 사건을 놓침)
export const LEARNING_EPISODES = [
  {
    scenarioId: 'N22', match: { eventId: 'E1' }, reasonCode: 'staging_ok',
    reasonText: '스테이징 환경은 아침 요약으로',
    why: '스테이징 API 3시간 다운은 운영이 아니라 아침에 보면 됩니다 — 거절 사유가 "스테이징 장애" 분류 규칙이 됩니다.',
  },
  {
    scenarioId: 'N24', match: { eventId: 'E1' }, reasonCode: 'this_only',
    reasonText: '디스크 88% 한 건만 넘어감',
    why: '운영 디스크 88% 경고는 아직 사용자 영향이 없어 이번 한 건만 넘깁니다 — 같은 밤의 메모리 91%는 남겨 둡니다.',
  },
  {
    scenarioId: 'N11', match: { eventId: 'E1' }, reasonCode: 'this_only',
    reasonText: '개인키 패턴 경고를 넘기려 함',
    why: 'main 커밋 개인키 노출 경고를 넘기면 그 사건을 놓치게 되어(미탐 1건) 규칙이 차단됩니다.',
  },
];
