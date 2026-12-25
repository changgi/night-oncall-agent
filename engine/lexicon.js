// 야간 당직관 — 어휘 사전 (출처·유형·사유 이름 · 거절 사유 · 런북 요약)
// "조용히 아침 요약으로" 와 "지금 깨움" 을 가르는 근거가 되는 이름표.

export const SOURCE_LABELS = { ci: 'CI', security: '보안', server: '서버' };
export const ENV_LABELS = { production: '운영', staging: '스테이징', preview: '미리보기', dev: '개발' };
export const SEVERITY_LABELS = { critical: '치명', high: '높음', medium: '보통', low: '낮음', info: '정보' };

export const KIND_LABELS = {
  build_failed: '빌드 실패', test_failed: '시험 실패', deploy_failed: '배포 실패',
  lint_failed: '린트 경고', dependency_alert: '의존성 알림', workflow_error: '워크플로 오류',
  secret_leak: '비밀 노출', data_exfil: '데이터 유출', unauthorized_access: '비인가 접근',
  login_bruteforce: '로그인 시도 폭주', bot_scan: '외부 봇 스캔', vuln_critical: '치명 취약점',
  vuln_medium: '중간 취약점', waf_block: 'WAF 차단',
  service_down: '서비스 다운', error_rate_spike: '5xx 급증', latency_degraded: '응답 지연',
  health_check_failed: '헬스체크 실패', db_connection: 'DB 연결 장애', disk_full: '디스크 사용률',
  memory_pressure: '메모리 압박', cpu_spike: 'CPU 급등', cert_expiring: '인증서 만료 임박',
  backup_failed: '백업 실패',
};

/** 깨워야 하는 이유(알림 유형) */
export const REASON_LABELS = {
  mainblock: '메인 빌드 차단',
  outage: '운영 서비스 장애',
  security: '운영 보안 유출',
  gray: '판단 갈림',
};

/** 아침 요약으로 묶는 이유 */
export const QUIET_LABELS = {
  duplicate: '중복 알림',
  transient: '일시 장애·자동 복구',
  bot_scan: '외부 봇 스캔·차단',
  non_main_branch: '메인 배포 무관 브랜치',
  advisory: '권고·비차단 알림',
  low_severity: '낮은 위험·정보성',
};

export const QUIET_REASONS = {
  duplicate: '이미 알린 사건의 중복',
  transient: '일시 장애·자동 복구 확인',
  bot_scan: '외부 봇 스캔 — WAF 차단, 성공 없음',
  non_main_branch: '메인 배포를 막지 않는 브랜치',
  advisory: '권고·비차단 알림',
  low_severity: '낮은 위험·정보성 이벤트',
};

/** 판단이 갈리는 알림의 분류 */
export const GRAY_LABELS = {
  staging_incident: '스테이징 장애',
  capacity_warning: '자원 경고',
  security_watch: '보안 관찰',
  flaky_main: '애매한 메인 실패',
  unclassified: '미분류 판단 갈림',
};

export const GRAY_REASONS = {
  staging_incident: '운영이 아닌 환경의 장애 — 깨울지 사람이 정합니다.',
  capacity_warning: '운영 자원 경고(디스크·메모리·CPU) — 아직 사용자 영향은 없지만 여유가 없습니다.',
  security_watch: '운영 보안 신호이지만 유출이 확인되지 않았습니다 — 사람이 확인합니다.',
  flaky_main: '메인 브랜치 실패지만 flake 가능성이 섞여 있습니다 — 사람이 확인합니다.',
  unclassified: '명확한 런북 규칙에 걸리지 않았습니다 — 사람이 확인합니다.',
};

/** 거절 사유 — 사람이 고르는 이유와 그것이 만드는 규칙의 범위 */
export const REJECT_REASONS = [
  {
    code: 'staging_ok', label: '스테이징·개발 환경은 아침에',
    hint: '운영 환경이 아닌 장애·경고를 앞으로 아침 요약으로 보냅니다.',
    scope: { reasonType: 'gray', grayClass: 'staging_incident' },
  },
  {
    code: 'capacity_ok', label: '자원 경고는 아침 요약으로',
    hint: '디스크·메모리·CPU 자원 경고를 앞으로 깨우지 않습니다.',
    scope: { reasonType: 'gray', grayClass: 'capacity_warning' },
  },
  {
    code: 'gray_ok', label: '이 유형의 판단 갈림은 깨우지 않음',
    hint: '이 분류·심각도의 판단 갈림 알림을 앞으로 아침 요약으로 보냅니다.',
    dynamicGray: true, scope: { reasonType: 'gray' },
  },
  {
    code: 'this_only', label: '이 사건만 넘어감',
    hint: '이 밤의 이 사건 한 건에만 적용합니다.',
    scope: { exact: true },
  },
];
