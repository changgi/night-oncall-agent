# AGENTS.md — night-oncall-agent

야간 당직관(Night Oncall). 한 밤의 CI 실패·보안 경고·서버 장애 이벤트 중 지금 깨워야 할 사건(운영 장애·보안 유출·메인 빌드 차단)만 알림으로 올리고, 자고 일어나서 봐도 되는 일은 이유와 함께 아침 요약으로 묶고, 판단 갈림은 사람에게 묻는다.

## 빠른 명령

```bash
npm test                                        # 단위 시험 58개 (node:test)
node scripts/benchmark.mjs --gate --no-write    # 벤치마크 게이트 (재고 쓰지 않음)
node scripts/benchmark.mjs                      # 벤치마크 7회 반복 → reports/benchmark.json · .js
python3 scripts/verify_doc_sync.py --gate       # 문서 수치 ↔ 실측 대조
HOST=127.0.0.1 PORT=8787 node server/server.mjs # 로컬 서버 + 정적 화면
python3 tests/e2e_ui.py --base http://127.0.0.1:8787 --shots docs/screenshots
```

## 작업 규칙

- 판단 로직은 `engine/` 안에서만 바꾼다. 브라우저(`app/app.js`)와 서버(`server/server.mjs`)는 같은 `engine/` 을 부른다 — 한쪽에만 로직을 두지 않는다.
- 코퍼스(`data/scenarios.js`)의 `mustWake` 를 바꾸면 `node scripts/benchmark.mjs` 로 다시 재고 `BENCHMARK_REPORT.md` · `README.md` · `docs/PRODUCT.md` 수치를 함께 고친 뒤 `verify_doc_sync.py --gate` 로 확인한다.
- 의존성 0 을 지킨다(Node 20+ 표준 라이브러리, 브라우저 표준 API). 외부 요청·LLM 호출을 추가하지 않는다.
- 새 억제 규칙(Q)·깨움 규칙(W)·판단 갈림 분류(G)나 거절 사유를 넣으면 `engine/lexicon.js` · `engine/triage.js` 의 `RUNBOOK` 에 근거를 남기고 단위 시험을 더한다.
- 상태 전이는 `STATE_MACHINE` 표에만 추가한다. 표에 없는 전이는 `walkStates` 가 거부한다.
- 커밋 전 `npm test` · `benchmark --gate` · `doc-sync` 를 돌린다. 화면을 고쳤으면 E2E 35검사도 돌린다.

<!-- agentic-repo-standard:start -->
## 원칙 문서와 verify (먼저 읽을 것)

판단이 갈리면 아래 문서가 기준이다. 새 기능 · 버그 수정 전에 읽는다.

- `docs/PRODUCT.md` — 무엇을 왜 만드는가, 하지 않는 것, 성공 지표
- `DESIGN.md` — 색 · 글꼴 · 간격 · 컴포넌트 · 접근성 규칙 (`design-md` 스킬)
- `docs/SECURITY.md` — 자산 · 행위자 · 신뢰 경계 · 위협(STRIDE) · 비밀 관리
- `.claude/skills/verify/SKILL.md` — 끝내기 전에 `verify.recipe.json` 대로 **실제로 실행**해 확인한다. 건너뜀은 통과가 아니다.
<!-- agentic-repo-standard:end -->
