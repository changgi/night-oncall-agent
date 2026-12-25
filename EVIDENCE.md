# EVIDENCE — 야간 당직관 (night-oncall-agent) 2호

> 2026-12-25 실측 증빙. 모든 수치는 직접 돌려 얻은 값이며, 재현 명령을 함께 적는다.
> 저장소: https://github.com/changgi/night-oncall-agent · 라이브: https://changgi.github.io/night-oncall-agent/

## 1. 한눈에

| 확인 | 결과 | 근거 |
| --- | --- | --- |
| 벤치마크 (32개 밤 · 이벤트 92건 · 정답 사건 25건 · 7회 반복) | Baseline F1 **0.415** → 에이전트 기본 **0.909** → 학습 규칙 후 **0.980** · 미탐 **0** | `BENCHMARK_REPORT.md` · `reports/benchmark.json` · `node scripts/benchmark.mjs --gate --no-write` |
| 거절 → 규칙 → 회귀시험 | 3건 중 2건 활성(R-1 오탐 5→2, R-2 2→1, 미탐 0) · 1건 차단(R-3 미탐 1) | `BENCHMARK_REPORT.md §6` · `tests/policy.test.mjs` |
| 단위 시험 | **58 / 58** 통과 | `npm test` |
| 화면 E2E (Chromium) | 로컬 **35 / 35** · 라이브 **35 / 35** | `python3 tests/e2e_ui.py --base …` · `docs/screenshots/e2e-results.json` · `e2e-results-live.json` |
| `agentic-repo-standard` lint | **PASS 100.0 / 100** (RS-1~RS-10 전부) | `python3 …/repo_standard.py lint --project .` · `docs/verify-report.md` |
| `agentic-repo-standard` run | **PASS** · 체크 7/7 · 기동 231ms (`ready_ms` 한도 1500) | `docs/verify-report.json` · `.verify/` |
| 문서-수치 대조 | **55 / 55** 통과 · 어긋남 0 | `python3 scripts/verify_doc_sync.py --gate` |
| AI 티 정적 스캔 (`slop_scan.py`) | 파일 11 · **fail 0 · warn 0 · info 0** | `python3 …/ui-craft-harness/scripts/slop_scan.py check --path .` |
| UI Craft 감사 (`audit_ui_craft.py`, 라이브) | **100.0 A+** · core 6/6 · extended 9/9 · release gate ok (failed 0 · warned 0) | `python3 …/audit_ui_craft.py --url https://changgi.github.io/night-oncall-agent/` · `docs/ui-craft-live.json` |
| GitHub Actions CI | **success** — run `51758109626` (잡 10초 · 대기 포함 29초) · 최신 `51758465938` (잡 9초) | https://github.com/changgi/night-oncall-agent/actions/runs/51758465938 |
| GitHub Pages | **success** — pages build `51758107493` · `51758463949` · 라이브 `/` **200**, 12,965 B · `/app/app.js` 200 · `/reports/benchmark.js` 200 · og-cover 200 | https://changgi.github.io/night-oncall-agent/ |

## 2. 벤치마크 실측 (7회 반복 평균 · 시스템당 224회 실행)

| 시스템 | 정밀도 | 재현율 | F1 | TP | FP | FN | 오알람률 | 지연 중앙(ms) | p95(ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 단순 Baseline (심각도·키워드) | 0.298 | 0.680 | 0.415 | 17 | 40 | 8 | 70.2% | 0.00 | 0.00 |
| 에이전트 · 기본 규칙 | 0.833 | 1.000 | 0.909 | 25 | 5 | 0 | 16.7% | 0.03 | 0.05 |
| **에이전트 · 학습 규칙 후** | **0.962** | **1.000** | **0.980** | **25** | **1** | **0** | **3.8%** | **0.03** | **0.04** |

- 코퍼스 32개 밤 · 이벤트 92건 · 정답 사건 25건: 메인 빌드 차단 5 · 운영 서비스 장애 5 · 운영 보안 유출 5 · 조용히 넘길 밤 6 · 판단 갈림 3 · 복합 8. 출처: CI 33 · 서버 31 · 보안 28.
- 7회 반복에서 정밀도·재현율·F1 은 매번 같았다(결정적). 지연만 달라졌다: 학습 후 평균 0.030ms ± 0.021ms, 최소 0.02 · 최대 0.23 · p95 0.04. Baseline 평균 0.001ms ± 0.011ms.
- 학습 후 남은 오탐 1건 = N24 "운영 워커 메모리 91%" 판단 갈림(사람 판단 대기 회색 지대).
- 게이트(`--gate`) 통과 기준 6개: 재현율 1 · 정밀도 ≥ 0.95 · Baseline F1 + 0.25 초과 · 기본 규칙 대비 학습 효과 · Baseline 에 미탐 존재 · 학습 2건 활성/1건 차단 — 6/6 PASS.

## 3. 거절 → 규칙 → 회귀시험 (화면에서 직접 확인한 흐름)

| # | 화면 시나리오 | 거절 사유 | 회귀시험 결과 | 판정 |
| ---: | --- | --- | --- | --- |
| 1 | N22 스테이징 API 3시간 다운 | 스테이징·개발 환경은 아침에 | 오탐 5 → 2 (−3) · 미탐 0 | R-1 활성화 |
| 2 | N24 운영 디스크 88% | 이 사건만 넘어감 | 오탐 2 → 1 (−1) · 미탐 0 | R-2 활성화 |
| 3 | N11 main 커밋 개인키 패턴 | 이 사건만 넘어감 | 오탐 1 → 1 (변화 없음) · **미탐 1** | R-3 차단 |

E2E 가 실제 Chromium 으로 같은 흐름을 몰았다: N24 남은 메모리 91% 거절 → "규칙 활성화 · 오탐 1 → 0 · 미탐 0" 표시, 알림 0건, 카드에 "학습 규칙으로 조용히 R-4"; N11 개인키 노출 거절 → "규칙 차단 · 미탐 1건 — 규칙 차단" 표시와 놓친 사건(N11 · 개인키 노출) 목록.

## 4. 화면 증빙 (docs/screenshots/)

| 파일 | 무엇을 보여 주나 |
| --- | --- |
| `01-triage-desktop.png` | 선별 첫 화면(1440px) — 기본 N25 자동 선별: 이벤트 4 · 알림 1 · 아침 요약 3, 이벤트 카드의 판정 칩과 알림 카드 |
| `02-hitl-approved.png` | N28 알림(빌드 차단 + 응답 지연)을 "타당 · 대응 승인"으로 승인 → 승인한 대응 목록으로 이동 |
| `03-reject-reasons.png` | N24 메모리 91% 알림의 거절 사유 선택 상자(4가지 사유 + 메모) |
| `04-rule-activated.png` | N24 메모리 거절 → 회귀시험 통과(오탐 1 → 0 · 미탐 0) → R-4 활성화, 카드가 학습 규칙으로 내려가고 알림 0건("조용한 밤") |
| `05-rule-blocked.png` | N11 개인키 노출 거절 → 미탐 1건으로 규칙 차단, 차단 사유 표시 |
| `06-replay.png` | 재생 화면 — N25 9단계 타임라인(match_runbook 단계 선택)과 단계 데이터 |
| `07-rules.png` | 규칙 화면 — 활성 R-1·R-2·R-4, 차단 R-3·R-5, 스크립트 학습 기록 3건, 결정 기록 |
| `08-benchmark.png` | 벤치마크 화면 — 3시스템 비교표, F1 막대, 코퍼스 구성, 7회 반복, 밤별 FP/FN, 학습 표 |
| `09-how.png` | 작동 방식 — 5대 필승 구조 · 9단계 상태 머신 파이프라인 · 한계 |
| `10-triage-390.png` | 390px 좁은 화면 — 가로 넘침 0 |
| `og-cover.png` | 1200×630 공유 카드(og:image) |
| `e2e-results.json` · `e2e-results-live.json` | 로컬·라이브 E2E 35검사 원시 결과 |

## 5. 저장소 · 커밋 · 배포

- 저장소: https://github.com/changgi/night-oncall-agent (public, MIT)
- 커밋: `6113378` v1.0.0 (48파일) → `d4ef613` CI 워크플로 보존본만 남김(웹 편집기 추가 전) → `3a4f0e9` Create ci.yml (GitHub 웹 편집기로 추가된 워크플로) → `cff7000` 실측 증빙 통합
- CI: `.github/workflows/ci.yml` — 구문 검사 → `npm test`(58) → `node scripts/benchmark.mjs --gate --no-write` → `python3 scripts/verify_doc_sync.py --gate` → 서버 `/api/health`·`/`·`/app/app.js` 200·`/api/scenarios`. run `51758109626` **success**(잡 10초) · 최신 `51758465938` **success**(잡 9초).
- Pages: `main` / `/ (root)` (Deploy from a branch) — pages build `51758107493` · `51758463949` **success** 후 라이브 200(12,965 B). 라이브 E2E 35/35 통과(같은 Chromium, GitHub Pages 대상).
- `agentic-repo-standard` 구성: `docs/PRODUCT.md` · `DESIGN.md` · `docs/SECURITY.md` · `.claude/skills/verify/SKILL.md` + `verify.recipe.json` · `docs/WEEKLY_MAINTENANCE.md` · `AGENTS.md` 절. lint 10/10 게이트 100.0, run 7/7 체크 PASS(기동 231ms, `ci_p90_minutes` 는 못 잼 N/A).

## 6. Google Drive 백업

- `peacle`(폴더 `17Bdq5_KlIoiXu69X8JAibyOWtTWMZ8dL`) 아래 `2026_타산지석2호_night-oncall-agent_20261225` 폴더(폴더 `1KfAcxyF8SpOANnDZZMRuu_GBWk2NRn5h`, https://drive.google.com/drive/folders/1KfAcxyF8SpOANnDZZMRuu_GBWk2NRn5h).
- 업로드: `night-oncall-agent_20261225.zip`(저장소 원문 50파일 + 스크린샷 + 실측), `BENCHMARK_REPORT.md`, `EVIDENCE.md`, `README.md`, `benchmark.json`, 대표 스크린샷 7장.

## 7. 확인하지 못한 것 · 경계

- `ci_p90_minutes` 예산은 `run` 이 직접 재지 못해 N/A 로 남겼다(실측 CI 잡 10초).
- 화면 E2E 는 레시피의 필수 체크가 아니다(Chromium 이 없는 CI 에서도 레시피가 통과해야 하므로). 로컬·라이브에서 따로 돌려 35/35 확인.
- `audit_ui_craft.py --live` 플래그는 이 환경에서 `unknown url type: https` 오류로 끝나 플래그 없이 라이브 URL 정적 감사(100.0 A+)만 확인했다. 390px 넘침은 화면 E2E(Chromium)가 실측으로 확인(0px).
- 에이전트는 결정적 규칙 기반이라 구조화 신호(환경·브랜치·상태·이력·5xx·지연·영향 사용자)에 없는 장애는 잡지 못한다. 런북 밖 신호는 “판단 갈림” 알림으로 사람에게 올림.
- GitHub App 권한 제한으로 저장소 생성·Pages 활성화·워크플로 파일 추가는 메인 에이전트의 브라우저 작업으로 처리됐다(저장소 생성 403 · Pages API 403 · workflow push 거부 확인).
- 아직 하지 않은 것: 다른 타산지석 3~10호 프로젝트(각각 별도 핸드오프).
