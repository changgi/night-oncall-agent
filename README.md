# 야간 당직관 — Night Oncall

**야간에는 깨워야 할 사건만 깨웁니다.**

밤(22:00~07:00)에 CI 실패·보안 경고·서버 장애 알림이 쏟아지는데, 대부분은 봐도 안 되는 알림이고 정작 서비스 장애는 아침에 압니다. 야간 당직관은 한 밤의 이벤트를 받아 ① **지금 깨워야 할 사건**(운영 서비스 장애 · 운영 보안 유출 · 메인 빌드 차단)만 알림으로 올리고 ② 자고 일어나서 봐도 되는 일(일시 flake · 외부 봇 스캔 · 비핵심 브랜치 · 자동 복구 · 권고)은 이유와 함께 **아침 요약**으로 묶으며 ③ 런북 밖의 **판단 갈림**은 지우지 않고 사람에게 묻습니다.

- 라이브 데모: **https://changgi.github.io/night-oncall-agent/** (GitHub Pages, 브라우저 안에서 결정적으로 실행 — 서버 없음)
- 벤치마크 전문: [BENCHMARK_REPORT.md](BENCHMARK_REPORT.md)
- 증빙: [EVIDENCE.md](EVIDENCE.md)

> 2026 LangChain Personal Agent Hackathon 심사 총평(타산지석)의 5대 필승 구조를 그대로 구현한 10대 프로젝트 중 **2호**. 모티브는 2위 “야간 CI·보안·서버 당직 — 깨울 일만 알림 + 거절 학습”과 당번(当番).

---

## 30초 데모 (화면에 그대로 있는 순서)

1. **선별** 탭 — 밤 시나리오 32개(메인 빌드 차단 5 · 운영 서비스 장애 5 · 운영 보안 유출 5 · 조용히 넘길 밤 6 · 판단 갈림 3 · 복합 8). 기본 N25를 열면 이벤트 4건 중 **1건만 깨울 후보**(main 브랜치 빌드 실패 · W1)로 올라오고, 봇 스캔(Q3)·flaky 시험(Q2)·인증서 만료(Q5) 3건은 이유와 함께 아침 요약으로 내려갑니다.
2. **HITL 승인/거절** — 알림 카드의 `타당 · 대응 승인` 또는 `거절…` → 사유 선택(스테이징·개발 환경은 아침에 / 자원 경고는 아침 요약으로 / 이 유형의 판단 갈림은 깨우지 않음 / 이 사건만 넘어감) → `거절하고 회귀시험 돌리기`.
   - N24의 운영 워커 메모리 91%(판단 갈림)를 “이 사건만 넘어감”으로 거절 → 과거 32개 밤 회귀시험 **오탐 1 → 0 · 미탐 0** 통과 → 규칙 `R-4` 활성화, 알림 0건.
   - N11의 main 커밋 개인키 노출 경고를 거절 → 회귀시험에서 **미탐 1건**(진짜 사건을 놓침) → 규칙 **차단**.
3. **재생** 탭 — 이벤트 정규화부터 HITL 승인 요청까지 9단계 도구 호출(`normalize_events` → `classify_source` → `extract_signals` → `assess_impact` → `check_flake` → `match_runbook` → `classify_event` → `apply_policy` → `escalate_hitl`)과 각 단계의 데이터를 타임라인으로 재생합니다.
4. **규칙** 탭 — 활성 규칙, 차단된 후보(놓치게 되는 정답 사건 목록), 스크립트 학습 기록 3건, 내가 내린 결정 기록.
5. **벤치마크** 탭 — Baseline · 에이전트 기본 · 에이전트 학습 후 비교표, 7회 반복 분산, 시나리오별 FP/FN.

---

## 실측 결과 (단순 Baseline 대비 · 같은 32개 밤 · 7회 반복)

| 시스템 | 정밀도 | 재현율 | F1 | TP | FP | FN | 오알람률 | 지연 중앙(ms) | p95(ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 단순 Baseline (심각도·키워드) | 0.298 | 0.680 | 0.415 | 17 | 40 | 8 | 70.2% | 0.00 | 0.00 |
| 에이전트 · 기본 규칙 | 0.833 | 1.000 | 0.909 | 25 | 5 | 0 | 16.7% | 0.03 | 0.05 |
| **에이전트 · 학습 규칙 후** | **0.962** | **1.000** | **0.980** | **25** | **1** | **0** | **3.8%** | **0.03** | **0.04** |

- 코퍼스: **시나리오 32개 · 정답 사건 25건 · 이벤트 92건** · 7회 반복(시스템마다 224회 실행). 판단은 결정적이라 정밀도·재현율은 회차마다 같고 지연만 달라진다.
- 에이전트는 기본 규칙만으로 정답 사건 25건을 모두 잡습니다(미탐 0). 남은 오탐 5건은 모두 **판단 갈림**(스테이징 장애 3 · 운영 자원 경고 2)이고, 사람의 거절 2건이 규칙이 되어 4건이 내려가 **1건**이 남습니다.
- 사람이 거절한 3번째 사유(개인키 노출 경고를 넘기려는 시도)는 회귀시험에서 미탐 1건이 생겨 **차단**되었습니다 — “미탐 0건 + 오탐 감소”를 모두 만족해야만 규칙이 활성화됩니다.
- Baseline은 중간 심각도로 조용히 올라온 진짜 사건(5xx 12% · DB 연결 풀 고갈 · 개인키 패턴 등) 8건을 놓치고, 자동 복구·봇 스캔·기능 브랜치·flake까지 깨워 오탐 40건을 냅니다. 자세한 정의·산식·시나리오별 표는 [BENCHMARK_REPORT.md](BENCHMARK_REPORT.md).

---

## 5대 필승 구조 ↔ 이 저장소

| # | 원칙 | 구현 |
| --- | --- | --- |
| 1 | **초선명 고통 1점** | “야간에 깨울 일만 알림” 하나만. 자동 대응·티켓 생성·수정 코드는 하지 않는다 |
| 2 | **Quiet vs Alert + HITL** | `engine/triage.js` 의 9단계 상태 머신 파이프라인(런북 Q1–Q6 억제 · W1–W3 깨움 · G1 판단 갈림) + 카드별 승인/거절 UI·API(`POST /api/decide`) |
| 3 | **거절 이유 → 규칙화 → 과거 회귀시험** | `engine/policy.js` — `buildRuleCandidate` → `validateCandidate`(32개 밤 전체에 적용해 전/후 비교) → 미탐 0 & 오탐 감소일 때만 `active`, 아니면 `blocked` + 차단 사유 |
| 4 | **Baseline 대비 실측 + 다회 반복** | `engine/baseline.js`(심각도·키워드) vs 에이전트. `scripts/benchmark.mjs` 7회 반복 → `reports/benchmark.json` → [BENCHMARK_REPORT.md](BENCHMARK_REPORT.md) |
| 5 | **Trace + Replay 웹 UI + 표준 100점** | 9단계 trace 를 남기고 재생 화면에서 타임라인·스테이지로 재생. `agentic-repo-standard` lint 100.0 · run PASS |

---

## 판단 파이프라인 (9단계 · 상태 머신)

```
한 밤 이벤트 ─▶ 1 normalize_events ─ 출처·시각·환경·브랜치·상태 정규화      [ingested → normalized]
             ─▶ 2 classify_source  ─ CI 실패·보안 경고·서버 장애 유형 분류
             ─▶ 3 extract_signals  ─ 운영·사용자 영향·노출 위험·자동 복구·봇 스캔·중복 신호
             ─▶ 4 assess_impact    ─ 배포 차단·운영 영향·비밀 노출 → 깨울 수준(high/medium/low)
             ─▶ 5 check_flake      ─ 이력·재시도·자동 복구·중복 확인
             ─▶ 6 match_runbook    ─ Q1 중복 · Q2 일시 flake·자동 복구 · Q3 봇 스캔 · Q4 비핵심 브랜치
                                     Q5 권고·비차단 · Q6 낮은 위험
                                     W1 메인 빌드 차단 · W2 운영 서비스 장애 · W3 운영 보안 유출 · G1 판단 갈림
             ─▶ 7 classify_event   ─ Quiet(아침 요약) vs Alert(깨움) vs 판단 갈림
             ─▶ 8 apply_policy     ─ 학습 규칙으로 알림을 조용히 아침 요약으로
             ─▶ 9 escalate_hitl    ─ 남은 알림을 사람 승인 요청으로         [policy_checked → wake_pending | digest]
```

- **상태 머신**: 이벤트 하나가 `ingested → normalized → signalized → scored → triaged → policy_checked → wake_pending | digest` 로만 전이합니다. 표에 없는 전이는 `walkStates` 가 거부합니다. HITL 승인·거절 뒤에는 `wake_pending → approved | rejected`.
- **판단은 결정적**: 언어 모델을 부르지 않는다. 같은 이벤트·같은 규칙 → 같은 결과. 오프라인에서도, GitHub Pages 에서도 그대로 동작한다.
- **한계**: 모니터링·CI 가 보내는 구조화 신호(환경·브랜치·상태·이력·5xx·지연·영향 사용자)에 없는 장애는 잡지 못한다. 런북 밖 신호는 지우지 않고 “판단 갈림”으로 사람에게 묻는다. 자세한 한계는 [BENCHMARK_REPORT.md §8](BENCHMARK_REPORT.md).

---

## 저장소 구조

```
index.html                  GitHub Pages 진입 (정적, 의존성 0)
app/app.js · app/styles.css 선별 · 재생 · 규칙 · 벤치마크 · 작동 방식 화면
engine/
  triage.js                 야간 당직 에이전트 핵심(9단계 trace · 상태 머신 · 런북 · 분류 · 정책 적용)
  policy.js                 거절 → 규칙 후보 → 회귀시험 → 활성/차단 · 스크립트 학습
  evaluate.js               TP/FP/FN · 정밀도/재현율/F1/오알람률
  baseline.js               단순 심각도·키워드 Baseline
  text.js · lexicon.js      텍스트 정규화 · 유형/사유/거절 사유 사전
data/scenarios.js           32개 밤 + 이벤트 92건 + 학습 에피소드 3건
reports/benchmark.json|js   7회 반복 실측 결과(브라우저용 모듈 사본 포함)
scripts/benchmark.mjs       벤치마크 실행 · --gate
scripts/verify_doc_sync.py  문서 수치 ↔ 실측 대조
server/server.mjs           로컬 서버(정적 + HITL API), 의존성 0
tests/                      단위 시험 58개 + 화면 E2E 35검사(tests/e2e_ui.py)
docs/                       PRODUCT · SECURITY · WEEKLY_MAINTENANCE · screenshots
.claude/skills/verify/      verify 스킬 + verify.recipe.json (빌드→실행→확인→수치)
BENCHMARK_REPORT.md · EVIDENCE.md · DESIGN.md · AGENTS.md
```

## 직접 돌리기

```bash
# Node 20+ · Python 3.9+ (E2E 는 playwright + chromium)
node scripts/benchmark.mjs --verbose          # 벤치마크 7회 반복 → reports/benchmark.json
node scripts/benchmark.mjs --gate             # 통과 기준 검사 (종료코드 0/1)
npm test                                      # 단위 시험 58개
python3 scripts/verify_doc_sync.py --gate     # 문서-수치 대조

HOST=127.0.0.1 PORT=8787 node server/server.mjs      # http://127.0.0.1:8787
python3 tests/e2e_ui.py --base http://127.0.0.1:8787 --shots docs/screenshots

# 에이전트 표준 레시피(빌드→실행→health→확인→수치)
python3 <툴킷>/skills/agentic-repo-standard/scripts/repo_standard.py lint --project .
python3 <툴킷>/skills/agentic-repo-standard/scripts/repo_standard.py run  --project . --out .verify
```

브라우저 화면은 정적 파일만으로 동작하므로 GitHub Pages 에서 서버 없이 열립니다. 학습 규칙과 승인/거절 결정은 브라우저 `localStorage` 에만 저장됩니다.

## HITL API (로컬 서버)

| 메서드 · 경로 | 하는 일 |
| --- | --- |
| `GET /api/health` | `{ok:true, service, version, scenarios:32, activeRules}` |
| `GET /api/scenarios` | 밤 시나리오 32개(이벤트·정답) |
| `POST /api/analyze` | `{scenarioId}` 또는 `{title, events[]}` → 선별 결과 + trace |
| `POST /api/compare` | 같은 입력에 대해 에이전트와 Baseline 을 각각 채점 |
| `POST /api/decide` | `{scenarioId, findingId, decision:'approve'|'reject', reasonCode?, reasonText?}` → 승인 기록 또는 규칙 후보 + 회귀시험 결과(활성/차단) |
| `GET /api/rules` · `POST /api/reset` | 활성·차단 규칙과 결정 기록 조회 / 학습 초기 상태로 |

## 라이선스

MIT — [LICENSE](LICENSE)
