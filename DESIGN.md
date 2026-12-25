# night-oncall-agent — 디자인 규칙 (DESIGN.md)

> 화면의 색 · 글꼴 · 간격 · 컴포넌트를 이 문서의 토큰만으로 정한다. 토큰은 `app/styles.css` 의 `:root` 에 있다.
> 최종 갱신: 2026-12-25

## 색 (Color)

- 밤 당직 데스크 팔레트: 깊은 밤 남색 바탕 `--bg #10141c` · `--surface #171d29` · `--surface-2 #1e2635`, 크림 글자 `--ink #ece7da`, 보조 글자 `--muted #9aa5b8`, 헤어라인 `--line #2c3648` · `--line-strong #3d4a63`.
- 강조는 등잔(램프) 호박색 하나: `--accent #e2a13a` / 밝은 강조 글자 `--accent-ink #f3bd6a` / 어두운 강조 바탕 `--accent-soft #33280f`.
- 상태색: 깨움 `--alert #ff8a7a`(옅은 바탕 `--alert-soft #351a19`), 주의·판단 갈림 `--warn #e8b95a`(`--warn-soft #2c2412`), 통과·학습 후 `--ok #7fd1a2`(`--ok-soft #13291f`), 아침 요약 `--quiet #93b8cd`(`--quiet-soft #172833`).
- 상단 바는 더 어두운 밤 `--header-bg #0b0e14` · 크림 글자 `--header-ink #f2ede0`. 그라데이션·번지는 그림자·유리 효과는 쓰지 않는다.

## 글꼴 (Font)

- 제목: `--serif` (Noto Serif KR → Nanum Myeongjo → Apple SD Gothic Neo → Georgia). 굵기 600, 자간 −0.01em, `word-break: keep-all`.
- 본문: `--sans` (Apple SD Gothic Neo → Malgun Gothic → Noto Sans KR → system). 15px / 줄 높이 1.6 / 굵기 400.
- 코드·도구 이름: `--mono` (ui-monospace 계열). 12–13px.
- 크기 단계: h1 `clamp(28px, 4.2vw, 46px)`, 화면 제목 34px, 섹션 20–24px, 본문 15px, 보조 13px, 라벨 12px. 굵기 800/900·자간 넓은 대문자·이탤릭은 쓰지 않는다.

## 간격 (Spacing)

- 4px 눈금: 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 · 64px. 카드 안 여백 16–24px, 카드 사이 12–20px, 섹션 사이 28–32px.
- 본문 폭 최대 1240px, 좌우 여백 24px(640px 이하 16px). 960px 이하에서 두 단 → 한 단, 390px 에서 가로 넘침 0.
- 모서리: 작은 요소 8px, 카드 12px, 패널 16px. 알약(999px) 반지름은 쓰지 않는다.

## 컴포넌트 (Component)

- **버튼** `.btn` — 최소 높이 40px(작은 버튼 32px), 10px 모서리, 1px 헤어라인. 변형: `primary`(크림 — 대응 승인), `accent`(호박 — 당직 실행·거절 검증), `danger`(깨움 글자), `ghost`. 호버는 색·테두리만 바뀐다(0.16s).
- **패널** `.panel` — 남색 종이 바탕 + 1px 헤어라인 + 16px 모서리, 안 여백 24px.
- **이벤트 카드** `.event` — 밤에 들어온 이벤트 한 건: 번호(E1)·출처 칩·유형 칩·위험 칩·시각, 제목(세리프 17px), 본문, 환경/브랜치/서비스 메타, 신호 칩(5xx·p95·영향 사용자·디스크·자동 복구 등), 이력 줄, 판정 칩(깨울 후보 W1 / 아침 요약 Q3 / 학습 규칙 R-2).
- **요약 띠** `.summary-bar` — 1px 간격의 셀 5개(받은 이벤트·사람에게 묻는 알림·판단 갈림·아침 요약·학습 규칙 적용), 숫자는 세리프 24px.
- **알림 카드** `.finding` — 왼쪽 4px 띠(깨움 알림·판단 갈림 주의·아침 요약 회색), 배지 칩, 제목(세리프 17px), 설명, 사건 스냅샷 상자, 사건 번호·시각, 승인/거절 버튼. 거절 상자는 사유 라디오 4개 + 메모 + 회귀시험 버튼.
- **회귀시험 결과** `.validation.pass|fail` — 규칙 번호·사유·오탐 전/후·미탐·차단 사유 목록.
- **재생 타임라인** `.tl-step` — 번호·도구 이름(모노)·설명·ms. 현재 단계는 호박 테두리와 옅은 바탕. 스테이지는 단계 데이터 JSON 을 보여 준다.
- **표** — 헤어라인만, 숫자 칸은 모노 오른쪽 정렬. 가장 좋은 행은 `--ok-soft` 바탕.
- 상태 칩 `.chip` — ok / warn / alert / quiet / neutral 5종. 8px 모서리, 12px 굵기 600.

## 접근성 (Accessibility)

- 본문 대비 4.5:1 이상(`--ink #ece7da` on `--surface #171d29` 약 13:1, `--muted #9aa5b8` on `--surface` 약 6.8:1, `--accent-ink` on `--accent-soft` 약 8.5:1, `--accent` 위 어두운 글자 약 8:1).
- 키보드 초점 표시 `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`, 본문 건너뛰기 링크, `aria-pressed`(밤 목록), `aria-current`(내비게이션·재생 단계), `aria-live="polite"`(결과 영역).
- `<h1>` 은 화면에 하나(선별), 나머지 화면 제목은 `<h2 class="h-lg">`. 모든 입력에 `aria-label` 또는 연결된 라벨.
- `prefers-reduced-motion: reduce` 에서 모든 전환·스크롤 애니메이션을 끈다. 터치 요소 `touch-action: manipulation`, 최소 높이 32–40px. 이미지 없음(alt 이슈 없음).
