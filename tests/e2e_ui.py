#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""e2e_ui.py — 야간 당직관 화면을 실제 Chromium 으로 몰고 HITL·규칙·재생 흐름을 확인한다.

    python3 tests/e2e_ui.py --base http://127.0.0.1:8787 [--shots docs/screenshots]

확인 항목 (검사마다 PASS/FAIL 출력, 실패 시 종료코드 1):
  1) 첫 화면: h1 하나 · 콘솔 오류 0 · 밤 32개 목록 · 기본 N25 자동 선별(깨울 1 + 아침 요약 3)
  2) 승인(HITL): N28 의 알림을 승인하면 "승인한 대응" 목록으로 옮겨진다
  3) 거절 → 규칙 활성화: N24 의 남은 판단 갈림(메모리 91%)을 "이 사건만 넘어감" 으로 거절하면
     회귀시험을 통과해 규칙이 활성화되고 알림이 0건이 된다
  4) 거절 → 규칙 차단: N11 의 개인키 노출 알림을 "이 사건만 넘어감" 으로 거절하면
     과거 정답 사건을 놓치게 되어(미탐 1건) 규칙이 차단된다
  5) 재생 화면: 9단계 타임라인 · 다음 단계로 이동 · 스테이지 갱신
  6) 규칙 화면 · 벤치마크 화면 렌더
  7) 390px 좁은 화면 가로 넘침 없음
  8) 측정할 때마다 종료 상태를 원래대로 되돌린다(localStorage 초기화)
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default=os.environ.get("BASE", "http://127.0.0.1:8787"))
    ap.add_argument("--shots", default="")
    ap.add_argument("--json", default="")
    args = ap.parse_args()
    base = args.base.rstrip("/")
    shots = Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    results = []

    def note(ok: bool, name: str, detail: str = ""):
        results.append({"ok": bool(ok), "name": name, "detail": detail})
        print(("PASS  " if ok else "FAIL  ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"])
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()
        console_errors = []
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: console_errors.append("pageerror: " + str(e)))

        page.goto(base + "/#triage", wait_until="networkidle")
        page.wait_for_function("window.__NO_READY__ && window.__NO_READY__.scenarios === 32", timeout=15000)
        page.evaluate("localStorage.removeItem('night-oncall-state-v1')")
        page.reload(wait_until="networkidle")
        page.wait_for_function("window.__NO_READY__ && window.__NO_READY__.scenarios === 32", timeout=15000)
        page.wait_for_timeout(300)

        # 1) 첫 화면 — 기본 N25 자동 선별
        note(page.locator("h1").count() == 1, "단일 h1", f"h1={page.locator('h1').count()}")
        note(len(console_errors) == 0, "콘솔 오류 없음", "; ".join(console_errors[:3]))
        note(page.evaluate("window.__NO_READY__.scenarios") == 32, "코퍼스 32개 밤 로드")
        note(page.evaluate("window.__NO_READY__.activeRules") == 2, "초기 학습 규칙 2건 활성", str(page.evaluate("window.__NO_READY__.activeRules")))
        note(page.locator(".scenario-item").count() == 32, "밤 목록 32개")
        note(page.locator(".event").count() == 4, "N25 이벤트 카드 4건", str(page.locator(".event").count()))
        note(page.locator("#result-root .finding").count() == 4, "기본 N25: 깨울 1 + 아침 요약 3", str(page.locator("#result-root .finding").count()))
        note(page.locator("#result-root .finding:not(.quiet-item)").count() == 1, "N25 알림 카드 1건")
        note("main 브랜치 빌드 실패" in page.inner_text("#result-root .finding:not(.quiet-item)"), "깨울 후보 카드에 main 빌드 실패")
        if shots:
            page.screenshot(path=str(shots / "01-triage-desktop.png"), full_page=True)

        # 2) 승인(HITL): N28 (2건 깨움)
        page.click('[data-scenario="N28"]')
        page.click("#run-btn")
        page.wait_for_timeout(150)
        note(page.locator("#result-root .finding:not(.quiet-item)").count() == 2, "N28 알림 2건(빌드 차단 + 응답 지연)", str(page.locator("#result-root .finding:not(.quiet-item)").count()))
        page.click('#result-root [data-action="approve"]')
        page.wait_for_timeout(120)
        txt = page.inner_text("#result-root")
        note("승인한 대응" in txt and "승인됨" in txt, "승인하면 승인 목록으로 이동")
        note(page.locator('#result-root [data-action="approve"]').count() == 1, "승인 후 남은 알림 1건", str(page.locator('#result-root [data-action="approve"]').count()))
        if shots:
            page.screenshot(path=str(shots / "02-hitl-approved.png"), full_page=True)

        # 3) 거절 → 규칙 활성화: N24 남은 메모리 91% (R-1·R-2 는 초기 규칙)
        page.click('[data-scenario="N24"]')
        page.click("#run-btn")
        page.wait_for_timeout(150)
        note(page.locator("#result-root .finding:not(.quiet-item)").count() == 1, "N24 남은 알림 1건(메모리 91%)", str(page.locator("#result-root .finding:not(.quiet-item)").count()))
        body24 = page.inner_text("#result-root")
        note("R-2" in body24 and "학습 규칙" in body24, "N24 디스크 88% 는 R-2 로 조용히")
        target = page.locator("#result-root .finding:not(.quiet-item)").first
        target.locator('[data-action="open-reject"]').click()
        page.wait_for_timeout(120)
        if shots:
            page.screenshot(path=str(shots / "03-reject-reasons.png"), full_page=True)
        box = page.locator(".reject-box").first
        box.locator('input[type="radio"][value="this_only"]').check()
        box.locator('input[type="text"]').fill("메모리 경고 한 건만 넘어감")
        box.locator('[data-action="submit-reject"]').click()
        page.wait_for_timeout(200)
        body = page.inner_text("#result-root")
        note("규칙 활성화" in body and "미탐 0" in body, "N24 거절 → 회귀시험 통과 · 규칙 활성화", body[body.find("과거"):body.find("과거") + 60].replace("\n", " "))
        note(page.locator("#result-root .finding:not(.quiet-item)").count() == 0, "N24 활성화 후 알림 0건")
        note("학습 규칙" in body and "R-4" in body, "조용히 내려간 카드에 학습 규칙 R-4 표시")
        if shots:
            page.screenshot(path=str(shots / "04-rule-activated.png"), full_page=True)

        # 4) 거절 → 규칙 차단: N11 (개인키 노출 — 진짜 사건)
        page.click('[data-scenario="N11"]')
        page.click("#run-btn")
        page.wait_for_timeout(150)
        note(page.locator("#result-root .finding:not(.quiet-item)").count() == 1, "N11 알림 1건(개인키 노출)")
        page.locator('#result-root .finding:not(.quiet-item) [data-action="open-reject"]').first.click()
        page.wait_for_timeout(120)
        box = page.locator(".reject-box").first
        box.locator('input[type="radio"][value="this_only"]').check()
        box.locator('[data-action="submit-reject"]').click()
        page.wait_for_timeout(200)
        body = page.inner_text("#result-root")
        note("규칙 차단" in body and "미탐 1" in body, "N11 개인키 노출 거절 → 미탐 발생으로 규칙 차단")
        note("개인키" in body and "N11" in body, "차단 사유에 놓친 사건 표시")
        if shots:
            page.screenshot(path=str(shots / "05-rule-blocked.png"), full_page=True)

        # 5) 재생 화면 — N25 결과로 재생
        page.click('[data-scenario="N25"]')
        page.click("#run-btn")
        page.wait_for_timeout(150)
        page.click('[data-view-link="replay"]')
        page.wait_for_timeout(200)
        note(page.locator(".tl-step").count() == 9, "재생 타임라인 9단계", str(page.locator(".tl-step").count()))
        page.locator('[data-step="5"]').click()
        page.wait_for_timeout(100)
        note("match_runbook" in page.inner_text("#replay-stage"), "6번째 단계(런북 매칭) 스테이지 표시")
        page.click("#replay-next")
        page.wait_for_timeout(100)
        note("classify_event" in page.inner_text("#replay-stage"), "다음 단계(classify_event) 이동")
        if shots:
            page.screenshot(path=str(shots / "06-replay.png"), full_page=True)

        # 6) 규칙 · 벤치마크 화면
        page.click('[data-view-link="rules"]')
        page.wait_for_timeout(200)
        rules_txt = page.inner_text("#view-rules")
        note("R-1" in rules_txt and "R-4" in rules_txt and "R-3" in rules_txt and "R-5" in rules_txt, "규칙 화면: 활성 R-1·R-2·R-4 + 차단 R-3·R-5")
        note(page.locator("#active-rules .rule").count() == 3, "활성 규칙 3건", str(page.locator("#active-rules .rule").count()))
        note(page.locator("#blocked-rules .rule").count() == 2, "차단 후보 2건", str(page.locator("#blocked-rules .rule").count()))
        note(page.locator("#learning-log .rule").count() == 3, "스크립트 학습 기록 3건")
        if shots:
            page.screenshot(path=str(shots / "07-rules.png"), full_page=True)

        page.click('[data-view-link="benchmark"]')
        page.wait_for_timeout(200)
        bench_txt = page.inner_text("#view-benchmark")
        note("0.980" in bench_txt and "0.415" in bench_txt, "벤치마크 표: F1 0.980 vs 0.415")
        note(page.locator("#bench-root table").first.locator("tbody tr").count() == 3, "벤치마크 비교표 3개 시스템")
        if shots:
            page.screenshot(path=str(shots / "08-benchmark.png"), full_page=True)

        page.click('[data-view-link="how"]')
        page.wait_for_timeout(150)
        note(page.locator("#view-how .step-card").count() == 5, "작동 방식 카드 5개")
        note(page.locator("#view-how .kv li").count() == 14, "파이프라인 9단계 + 읽는 법 5줄")
        if shots:
            page.screenshot(path=str(shots / "09-how.png"), full_page=True)

        # 7) 390px 좁은 화면
        page.click('[data-view-link="triage"]')
        page.click('[data-scenario="N25"]')
        page.click("#run-btn")
        page.wait_for_timeout(200)
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(250)
        ov = page.evaluate("({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})")
        note(ov["sw"] <= ov["cw"] + 1, "390px 가로 넘침 없음", json.dumps(ov))
        if shots:
            page.screenshot(path=str(shots / "10-triage-390.png"), full_page=True)
        page.set_viewport_size({"width": 1440, "height": 900})
        page.wait_for_timeout(100)
        ov2 = page.evaluate("({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})")
        note(ov2["sw"] <= ov2["cw"] + 1, "1440px 가로 넘침 없음", json.dumps(ov2))

        note(len(console_errors) == 0, "전체 흐름 콘솔 오류 없음", "; ".join(console_errors[:3]))

        # 8) 초기화
        page.evaluate("localStorage.removeItem('night-oncall-state-v1')")
        page.reload(wait_until="networkidle")
        page.wait_for_function("window.__NO_READY__ && window.__NO_READY__.activeRules === 2", timeout=15000)
        note(page.evaluate("window.__NO_READY__.activeRules") == 2, "초기화 후 학습 규칙 2건으로 복귀")

        browser.close()

    if args.json:
        Path(args.json).write_text(json.dumps({"base": base, "results": results, "passed": sum(r["ok"] for r in results), "total": len(results)}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    failed = [r for r in results if not r["ok"]]
    print(f"\n{len(results) - len(failed)}/{len(results)} 통과")
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
