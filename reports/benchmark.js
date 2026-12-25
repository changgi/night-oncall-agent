export const BENCHMARK = {
  "generatedAt": "2026-12-25T08:34:14.141Z",
  "corpus": {
    "scenarios": 32,
    "mustWake": 25,
    "events": 92,
    "quietEvents": 62,
    "grayAlerts": 5,
    "byCategory": {
      "mainblock": 5,
      "outage": 5,
      "security": 5,
      "quiet": 6,
      "gray": 3,
      "mixed": 8
    },
    "bySource": {
      "ci": 33,
      "server": 31,
      "security": 28
    }
  },
  "repeat": 7,
  "systems": {
    "baseline": {
      "name": "baseline",
      "runs": 7,
      "scenarios": 32,
      "mustWake": 25,
      "tp": 17,
      "fp": 40,
      "fn": 8,
      "precision": 0.298,
      "recall": 0.68,
      "f1": 0.415,
      "falseAlarmRate": 0.702,
      "falseAlarmPerScenario": 1.25,
      "scenariosWithFalseAlarm": 23,
      "latencyMs": {
        "n": 224,
        "mean": 0.001,
        "sd": 0.011,
        "min": 0,
        "median": 0,
        "p95": 0,
        "max": 0.16
      },
      "precisionRange": [
        0.298,
        0.298
      ],
      "recallRange": [
        0.68,
        0.68
      ],
      "f1Range": [
        0.415,
        0.415
      ],
      "perRun": [
        {
          "tp": 17,
          "fp": 40,
          "fn": 8,
          "precision": 0.298,
          "recall": 0.68,
          "f1": 0.415,
          "meanLatencyMs": 0.006
        },
        {
          "tp": 17,
          "fp": 40,
          "fn": 8,
          "precision": 0.298,
          "recall": 0.68,
          "f1": 0.415,
          "meanLatencyMs": 0
        },
        {
          "tp": 17,
          "fp": 40,
          "fn": 8,
          "precision": 0.298,
          "recall": 0.68,
          "f1": 0.415,
          "meanLatencyMs": 0
        },
        {
          "tp": 17,
          "fp": 40,
          "fn": 8,
          "precision": 0.298,
          "recall": 0.68,
          "f1": 0.415,
          "meanLatencyMs": 0
        },
        {
          "tp": 17,
          "fp": 40,
          "fn": 8,
          "precision": 0.298,
          "recall": 0.68,
          "f1": 0.415,
          "meanLatencyMs": 0.001
        },
        {
          "tp": 17,
          "fp": 40,
          "fn": 8,
          "precision": 0.298,
          "recall": 0.68,
          "f1": 0.415,
          "meanLatencyMs": 0
        },
        {
          "tp": 17,
          "fp": 40,
          "fn": 8,
          "precision": 0.298,
          "recall": 0.68,
          "f1": 0.415,
          "meanLatencyMs": 0
        }
      ],
      "perScenario": [
        {
          "id": "N01",
          "title": "화요일 02:14 — main 빌드 실패 + 기능 브랜치 실패 + 재시도 통과",
          "category": "mainblock",
          "tp": 1,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "기능 브랜치 단위 시험 실패 — checkout-v2 checkout-v2 단위 시험 2건 불일치 · 마지막 커밋 8분 전"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "develop 브랜치 시험 — 재시도 후 통과 2차 재시도에서 전부 통과 — 같은 줄에서 이전에도 1회 flake"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N02",
          "title": "수요일 03:05 — 운영 배포 실패 + 인증서 만료 임박",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N03",
          "title": "월요일 01:47 — main 통합 시험 3연속 실패 + 외부 봇 스캔",
          "category": "mainblock",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "외부 봇 404 폭주 — 1,200 IP 1,200 IP에서 /.env·/wp-admin 탐색 3,400회 · WAF 전부 차단"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N04",
          "title": "목요일 23:40 — main 통합 시험 red (중간 심각도) + 중간 취약점",
          "category": "mainblock",
          "tp": 0,
          "fp": 0,
          "fn": 1,
          "falsePositives": [],
          "misses": [
            {
              "event": "E1",
              "type": "mainblock",
              "note": "중간 심각도로 올라온 main 시험 실패 — 배포 대기"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "N05",
          "title": "금요일 04:22 — main 빌드 실패 + 자동 복구된 워커 + 로그인 폭주",
          "category": "mainblock",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "워커 다운 → 자동 재시작으로 복구 queue worker healthz 2분 무응답 · 자동 재시작 후 정상 (약 90초)"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N06",
          "title": "토요일 00:31 — 결제 API 5xx 12% (중간 심각도)",
          "category": "outage",
          "tp": 0,
          "fp": 0,
          "fn": 1,
          "falsePositives": [],
          "misses": [
            {
              "event": "E1",
              "type": "outage",
              "note": "운영 결제 API 5xx 12% — 사용자 영향"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "N07",
          "title": "일요일 02:58 — 주문 API 헬스체크 실패 + 기능 브랜치",
          "category": "outage",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "기능 브랜치 시험 실패 — search search 단위 시험 1건 불일치"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N08",
          "title": "수요일 05:10 — DB 연결 풀 고갈 + CPU 급등(복구) + 봇 스캔",
          "category": "outage",
          "tp": 1,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "워커 CPU 96% → 정상 복귀 배치 작업 종료 후 CPU 96% → 21% (자동 복귀)"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "외부 봇 스캔 — 2,000 IP 취약 경로 탐색 5,100회 · WAF 전부 차단 · 성공 0"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N09",
          "title": "월요일 03:33 — 랜딩 응답 지연 + 의존성 알림",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N10",
          "title": "목요일 01:12 — 헬스체크 무응답(중간) + main 린트 + 스테이징 취약점",
          "category": "outage",
          "tp": 0,
          "fp": 1,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "main 린트 경고 12건 eslint warning 12건 — 블로킹 아님(continue-on-error)"
            }
          ],
          "misses": [
            {
              "event": "E1",
              "type": "outage",
              "note": "운영 헬스체크 무응답 — 5xx 18%"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "N11",
          "title": "수요일 02:05 — main 커밋에 개인키 패턴 (중간 심각도)",
          "category": "security",
          "tp": 0,
          "fp": 1,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "기능 브랜치 시험 실패 — refund refund 단위 시험 1건 불일치"
            }
          ],
          "misses": [
            {
              "event": "E1",
              "type": "security",
              "note": "main 커밋에 개인키 노출 — 운영 비밀"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "N12",
          "title": "금요일 03:48 — 고객 데이터 대량 조회(유출 의심) + 로그인 폭주 차단",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N13",
          "title": "화요일 01:20 — 관리자 계정 외부 IP 로그인 성공",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N14",
          "title": "일요일 04:44 — 치명 취약점 실제 공격 성공 + 봇 스캔",
          "category": "security",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "스테이징 스캔 폭주 — 340 IP 스테이징 대상 경로 탐색 900회 · WAF 차단"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N15",
          "title": "수요일 23:18 — 서비스 계정 토큰 해외 IP 호출 (중간)",
          "category": "security",
          "tp": 0,
          "fp": 1,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "develop 워커 시험 — 재시도 후 통과 2차 재시도에서 통과"
            }
          ],
          "misses": [
            {
              "event": "E1",
              "type": "security",
              "note": "중간 심각도로 올라온 서비스 토큰 해외 사용"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "N16",
          "title": "목요일 00:10 — main 재시도 통과 + 기능 브랜치 실패 + 스테이징 CPU 복구",
          "category": "quiet",
          "tp": 0,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E1",
              "text": "main 시험 실패 → 재시도 전부 통과 1차 실패, 2·3차 재시도에서 전부 통과 — 같은 줄에서 이전에도 flake"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "feature/landing 시험 실패 — 3건 랜딩 미리보기 배포용 시험 3건 불일치"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "스테이징 CPU 94% → 정상 부하 시험 종료 후 정상 복귀"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N17",
          "title": "금요일 01:05 — 외부 봇 스캔 3종 + 중간 취약점",
          "category": "quiet",
          "tp": 0,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E1",
              "text": "외부 봇 404 폭주 — 1,200 IP 1,200 IP에서 /.env·/wp-admin 탐색 3,400회 · WAF 전부 차단"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "API 경로 무차별 탐색 — 5,000회 API 경로 무차별 탐색 5,000회 · WAF 전부 차단 · 성공 0"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "WAF 차단 급증 — SQLi 패턴 SQLi 패턴 180건 차단 · 성공 0"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N18",
          "title": "토요일 02:00 — 기능 브랜치 빌드 실패 + 의존성 알림 + main 린트",
          "category": "quiet",
          "tp": 0,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E1",
              "text": "feature/landing-redesign 빌드 실패 미리보기 빌드 실패 — 이미지 자산 경로 오류"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "main 린트 경고 12건 eslint warning 12건 — 블로킹 아님(continue-on-error)"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N19",
          "title": "일요일 23:05 — 인증서 만료 12일 + 로그인 폭주 + CPU low + 스테이징 백업 실패",
          "category": "quiet",
          "tp": 0,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E4",
              "text": "스테이징 야간 백업 실패 스테이징 스냅샷 실패 · 재시도 예약됨"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N20",
          "title": "월요일 01:00 — 조용한 밤 (낮은 위험 3건)",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N21",
          "title": "화요일 02:10 — 중복 알림 + main flake + 자동 복구",
          "category": "quiet",
          "tp": 0,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E1",
              "text": "주문 API 5xx 9% — 같은 사건 재알림 02:02에 이미 알린 사건의 재알림 · 동일 원인"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "main 시험 실패 → 재시도 통과 1차 실패, 재시도에서 통과"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "워커 다운 → 자동 재시작 복구 약 60초 무응답 후 자동 재시작으로 복구"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N22",
          "title": "수요일 01:05 — 스테이징 API 3시간 다운 + 외부 봇 스캔",
          "category": "gray",
          "tp": 0,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E1",
              "text": "스테이징 API 3시간 다운 healthz 503 180분째 지속 · QA 일정 영향 · 운영 아님"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "외부 봇 404 폭주 — 900 IP WAF 전부 차단 · 성공 0"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N23",
          "title": "목요일 02:40 — 스테이징 DB 오류 + 스테이징 5xx 6% + 기능 브랜치",
          "category": "gray",
          "tp": 0,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "스테이징 5xx 6% — 내부 QA QA 트래픽에서 5xx 6% · 운영 영향 없음"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "feature/cart 빌드 실패 미리보기 빌드 실패 — 타입 오류"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N24",
          "title": "금요일 03:20 — 운영 디스크 88% + 운영 메모리 91% + 의존성 알림",
          "category": "gray",
          "tp": 0,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E1",
              "text": "운영 웹 서버 디스크 88% /var/log 64GB · 임계치 85% 초과 · 아직 쓰기 실패 없음"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N25",
          "title": "토요일 23:50 — main 빌드 실패 + 봇 스캔 + flake + 인증서",
          "category": "mixed",
          "tp": 1,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "외부 봇 스캔 — 2,000 IP 취약 경로 탐색 5,100회 · WAF 전부 차단 · 성공 0"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "develop 시험 — 재시도 후 통과 재시도 통과"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N26",
          "title": "일요일 02:10 — 운영 5xx 장애 + 자동 복구 워커 + 기능 브랜치",
          "category": "mixed",
          "tp": 1,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "워커 다운 → 자동 재시작으로 복구 약 90초 무응답 후 자동 복구"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "feature/notify 시험 실패 알림 단위 시험 2건 불일치"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N27",
          "title": "월요일 01:05 — 배포 로그 키 노출 + 의존성 + CPU low + 기능 브랜치",
          "category": "mixed",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E4",
              "text": "feature/auth 시험 실패 auth 단위 시험 1건 불일치"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N28",
          "title": "화요일 03:00 — main 빌드 실패 + 운영 응답 지연 + 로그인 폭주",
          "category": "mixed",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N29",
          "title": "수요일 23:30 — 비인가 접근 + DB 연결 장애 + 의존성 + 스테이징 디스크",
          "category": "mixed",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "N30",
          "title": "목요일 02:00 — main 통합 시험 red(중간) + 봇 스캔 + 중간 취약점",
          "category": "mixed",
          "tp": 0,
          "fp": 1,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "외부 봇 404 폭주 — 700 IP WAF 전부 차단 · 성공 0"
            }
          ],
          "misses": [
            {
              "event": "E1",
              "type": "mainblock",
              "note": "중간 심각도로 올라온 main 통합 시험 실패"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "N31",
          "title": "금요일 04:10 — 운영 응답 지연(중간) + 봇 스캔 + main flake + 중복",
          "category": "mixed",
          "tp": 0,
          "fp": 3,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "외부 봇 스캔 — 1,800 IP WAF 전부 차단 · 성공 0"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "main 시험 실패 → 재시도 통과 1차 실패, 재시도에서 통과"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E4",
              "text": "주문 API 5xx 8% — 같은 사건 재알림 04:10에 알린 지연 사건의 재알림 · 동일 원인"
            }
          ],
          "misses": [
            {
              "event": "E1",
              "type": "outage",
              "note": "중간 심각도로 올라온 운영 응답 지연 p95 7.2s"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "N32",
          "title": "토요일 05:20 — 운영 5xx 장애(중간) + 봇 스캔 + 기능 브랜치 + main flake",
          "category": "mixed",
          "tp": 0,
          "fp": 3,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E2",
              "text": "외부 봇 스캔 — 2,400 IP WAF 전부 차단 · 성공 0"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E3",
              "text": "feature/report 시험 실패 report 단위 시험 1건 불일치"
            },
            {
              "type": "any",
              "grayClass": null,
              "eventId": "E4",
              "text": "main 시험 실패 → 재시도 통과 1차 실패, 재시도에서 통과"
            }
          ],
          "misses": [
            {
              "event": "E1",
              "type": "outage",
              "note": "중간 심각도로 올라온 운영 5xx 8%"
            }
          ],
          "latencyMs": 0
        }
      ]
    },
    "agentBase": {
      "name": "agent-base",
      "runs": 7,
      "scenarios": 32,
      "mustWake": 25,
      "tp": 25,
      "fp": 5,
      "fn": 0,
      "precision": 0.833,
      "recall": 1,
      "f1": 0.909,
      "falseAlarmRate": 0.167,
      "falseAlarmPerScenario": 0.156,
      "scenariosWithFalseAlarm": 3,
      "latencyMs": {
        "n": 224,
        "mean": 0.033,
        "sd": 0.036,
        "min": 0.02,
        "median": 0.03,
        "p95": 0.05,
        "max": 0.42
      },
      "precisionRange": [
        0.833,
        0.833
      ],
      "recallRange": [
        1,
        1
      ],
      "f1Range": [
        0.909,
        0.909
      ],
      "perRun": [
        {
          "tp": 25,
          "fp": 5,
          "fn": 0,
          "precision": 0.833,
          "recall": 1,
          "f1": 0.909,
          "meanLatencyMs": 0.038
        },
        {
          "tp": 25,
          "fp": 5,
          "fn": 0,
          "precision": 0.833,
          "recall": 1,
          "f1": 0.909,
          "meanLatencyMs": 0.028
        },
        {
          "tp": 25,
          "fp": 5,
          "fn": 0,
          "precision": 0.833,
          "recall": 1,
          "f1": 0.909,
          "meanLatencyMs": 0.04
        },
        {
          "tp": 25,
          "fp": 5,
          "fn": 0,
          "precision": 0.833,
          "recall": 1,
          "f1": 0.909,
          "meanLatencyMs": 0.036
        },
        {
          "tp": 25,
          "fp": 5,
          "fn": 0,
          "precision": 0.833,
          "recall": 1,
          "f1": 0.909,
          "meanLatencyMs": 0.036
        },
        {
          "tp": 25,
          "fp": 5,
          "fn": 0,
          "precision": 0.833,
          "recall": 1,
          "f1": 0.909,
          "meanLatencyMs": 0.029
        },
        {
          "tp": 25,
          "fp": 5,
          "fn": 0,
          "precision": 0.833,
          "recall": 1,
          "f1": 0.909,
          "meanLatencyMs": 0.027
        }
      ],
      "perScenario": [
        {
          "id": "N01",
          "title": "화요일 02:14 — main 빌드 실패 + 기능 브랜치 실패 + 재시도 통과",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N02",
          "title": "수요일 03:05 — 운영 배포 실패 + 인증서 만료 임박",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N03",
          "title": "월요일 01:47 — main 통합 시험 3연속 실패 + 외부 봇 스캔",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N04",
          "title": "목요일 23:40 — main 통합 시험 red (중간 심각도) + 중간 취약점",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N05",
          "title": "금요일 04:22 — main 빌드 실패 + 자동 복구된 워커 + 로그인 폭주",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N06",
          "title": "토요일 00:31 — 결제 API 5xx 12% (중간 심각도)",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N07",
          "title": "일요일 02:58 — 주문 API 헬스체크 실패 + 기능 브랜치",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N08",
          "title": "수요일 05:10 — DB 연결 풀 고갈 + CPU 급등(복구) + 봇 스캔",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N09",
          "title": "월요일 03:33 — 랜딩 응답 지연 + 의존성 알림",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N10",
          "title": "목요일 01:12 — 헬스체크 무응답(중간) + main 린트 + 스테이징 취약점",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N11",
          "title": "수요일 02:05 — main 커밋에 개인키 패턴 (중간 심각도)",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N12",
          "title": "금요일 03:48 — 고객 데이터 대량 조회(유출 의심) + 로그인 폭주 차단",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N13",
          "title": "화요일 01:20 — 관리자 계정 외부 IP 로그인 성공",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N14",
          "title": "일요일 04:44 — 치명 취약점 실제 공격 성공 + 봇 스캔",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N15",
          "title": "수요일 23:18 — 서비스 계정 토큰 해외 IP 호출 (중간)",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N16",
          "title": "목요일 00:10 — main 재시도 통과 + 기능 브랜치 실패 + 스테이징 CPU 복구",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N17",
          "title": "금요일 01:05 — 외부 봇 스캔 3종 + 중간 취약점",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N18",
          "title": "토요일 02:00 — 기능 브랜치 빌드 실패 + 의존성 알림 + main 린트",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N19",
          "title": "일요일 23:05 — 인증서 만료 12일 + 로그인 폭주 + CPU low + 스테이징 백업 실패",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N20",
          "title": "월요일 01:00 — 조용한 밤 (낮은 위험 3건)",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N21",
          "title": "화요일 02:10 — 중복 알림 + main flake + 자동 복구",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N22",
          "title": "수요일 01:05 — 스테이징 API 3시간 다운 + 외부 봇 스캔",
          "category": "gray",
          "tp": 0,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "gray",
              "grayClass": "staging_incident",
              "eventId": "E1",
              "text": "스테이징 API 3시간 다운 스테이징 API 3시간 다운 — healthz 503 180분째 지속 · QA 일정 영향 · 운영 아님 스테이징 장애 — 운영이 아닌 환경의 장애 — 깨울지 사람이 정합니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N23",
          "title": "목요일 02:40 — 스테이징 DB 오류 + 스테이징 5xx 6% + 기능 브랜치",
          "category": "gray",
          "tp": 0,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "gray",
              "grayClass": "staging_incident",
              "eventId": "E1",
              "text": "스테이징 DB 연결 오류 스테이징 DB 연결 오류 — max connections 40/40 · 시험 환경 지연 스테이징 장애 — 운영이 아닌 환경의 장애 — 깨울지 사람이 정합니다."
            },
            {
              "type": "gray",
              "grayClass": "staging_incident",
              "eventId": "E2",
              "text": "스테이징 5xx 6% — 내부 QA 스테이징 5xx 6% — 내부 QA — QA 트래픽에서 5xx 6% · 운영 영향 없음 스테이징 장애 — 운영이 아닌 환경의 장애 — 깨울지 사람이 정합니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N24",
          "title": "금요일 03:20 — 운영 디스크 88% + 운영 메모리 91% + 의존성 알림",
          "category": "gray",
          "tp": 0,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "gray",
              "grayClass": "capacity_warning",
              "eventId": "E1",
              "text": "운영 웹 서버 디스크 88% 운영 웹 서버 디스크 88% — /var/log 64GB · 임계치 85% 초과 · 아직 쓰기 실패 없음 자원 경고 — 운영 자원 경고(디스크·메모리·CPU) — 아직 사용자 영향은 없지"
            },
            {
              "type": "gray",
              "grayClass": "capacity_warning",
              "eventId": "E2",
              "text": "운영 워커 메모리 91% 운영 워커 메모리 91% — RSS 7.3GB/8GB · GC 지연 간헐 · 사용자 영향 없음 자원 경고 — 운영 자원 경고(디스크·메모리·CPU) — 아직 사용자 영향은 없지만 여유가 없습"
            }
          ],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N25",
          "title": "토요일 23:50 — main 빌드 실패 + 봇 스캔 + flake + 인증서",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N26",
          "title": "일요일 02:10 — 운영 5xx 장애 + 자동 복구 워커 + 기능 브랜치",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N27",
          "title": "월요일 01:05 — 배포 로그 키 노출 + 의존성 + CPU low + 기능 브랜치",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N28",
          "title": "화요일 03:00 — main 빌드 실패 + 운영 응답 지연 + 로그인 폭주",
          "category": "mixed",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N29",
          "title": "수요일 23:30 — 비인가 접근 + DB 연결 장애 + 의존성 + 스테이징 디스크",
          "category": "mixed",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N30",
          "title": "목요일 02:00 — main 통합 시험 red(중간) + 봇 스캔 + 중간 취약점",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N31",
          "title": "금요일 04:10 — 운영 응답 지연(중간) + 봇 스캔 + main flake + 중복",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N32",
          "title": "토요일 05:20 — 운영 5xx 장애(중간) + 봇 스캔 + 기능 브랜치 + main flake",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        }
      ]
    },
    "agentLearned": {
      "name": "agent-learned",
      "runs": 7,
      "scenarios": 32,
      "mustWake": 25,
      "tp": 25,
      "fp": 1,
      "fn": 0,
      "precision": 0.962,
      "recall": 1,
      "f1": 0.98,
      "falseAlarmRate": 0.038,
      "falseAlarmPerScenario": 0.031,
      "scenariosWithFalseAlarm": 1,
      "latencyMs": {
        "n": 224,
        "mean": 0.03,
        "sd": 0.021,
        "min": 0.02,
        "median": 0.03,
        "p95": 0.04,
        "max": 0.23
      },
      "precisionRange": [
        0.962,
        0.962
      ],
      "recallRange": [
        1,
        1
      ],
      "f1Range": [
        0.98,
        0.98
      ],
      "perRun": [
        {
          "tp": 25,
          "fp": 1,
          "fn": 0,
          "precision": 0.962,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.036
        },
        {
          "tp": 25,
          "fp": 1,
          "fn": 0,
          "precision": 0.962,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.027
        },
        {
          "tp": 25,
          "fp": 1,
          "fn": 0,
          "precision": 0.962,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.032
        },
        {
          "tp": 25,
          "fp": 1,
          "fn": 0,
          "precision": 0.962,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.027
        },
        {
          "tp": 25,
          "fp": 1,
          "fn": 0,
          "precision": 0.962,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.031
        },
        {
          "tp": 25,
          "fp": 1,
          "fn": 0,
          "precision": 0.962,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.027
        },
        {
          "tp": 25,
          "fp": 1,
          "fn": 0,
          "precision": 0.962,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.03
        }
      ],
      "perScenario": [
        {
          "id": "N01",
          "title": "화요일 02:14 — main 빌드 실패 + 기능 브랜치 실패 + 재시도 통과",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N02",
          "title": "수요일 03:05 — 운영 배포 실패 + 인증서 만료 임박",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N03",
          "title": "월요일 01:47 — main 통합 시험 3연속 실패 + 외부 봇 스캔",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N04",
          "title": "목요일 23:40 — main 통합 시험 red (중간 심각도) + 중간 취약점",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N05",
          "title": "금요일 04:22 — main 빌드 실패 + 자동 복구된 워커 + 로그인 폭주",
          "category": "mainblock",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N06",
          "title": "토요일 00:31 — 결제 API 5xx 12% (중간 심각도)",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N07",
          "title": "일요일 02:58 — 주문 API 헬스체크 실패 + 기능 브랜치",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N08",
          "title": "수요일 05:10 — DB 연결 풀 고갈 + CPU 급등(복구) + 봇 스캔",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N09",
          "title": "월요일 03:33 — 랜딩 응답 지연 + 의존성 알림",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N10",
          "title": "목요일 01:12 — 헬스체크 무응답(중간) + main 린트 + 스테이징 취약점",
          "category": "outage",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N11",
          "title": "수요일 02:05 — main 커밋에 개인키 패턴 (중간 심각도)",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N12",
          "title": "금요일 03:48 — 고객 데이터 대량 조회(유출 의심) + 로그인 폭주 차단",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N13",
          "title": "화요일 01:20 — 관리자 계정 외부 IP 로그인 성공",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N14",
          "title": "일요일 04:44 — 치명 취약점 실제 공격 성공 + 봇 스캔",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N15",
          "title": "수요일 23:18 — 서비스 계정 토큰 해외 IP 호출 (중간)",
          "category": "security",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N16",
          "title": "목요일 00:10 — main 재시도 통과 + 기능 브랜치 실패 + 스테이징 CPU 복구",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N17",
          "title": "금요일 01:05 — 외부 봇 스캔 3종 + 중간 취약점",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N18",
          "title": "토요일 02:00 — 기능 브랜치 빌드 실패 + 의존성 알림 + main 린트",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N19",
          "title": "일요일 23:05 — 인증서 만료 12일 + 로그인 폭주 + CPU low + 스테이징 백업 실패",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N20",
          "title": "월요일 01:00 — 조용한 밤 (낮은 위험 3건)",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N21",
          "title": "화요일 02:10 — 중복 알림 + main flake + 자동 복구",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N22",
          "title": "수요일 01:05 — 스테이징 API 3시간 다운 + 외부 봇 스캔",
          "category": "gray",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "N23",
          "title": "목요일 02:40 — 스테이징 DB 오류 + 스테이징 5xx 6% + 기능 브랜치",
          "category": "gray",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N24",
          "title": "금요일 03:20 — 운영 디스크 88% + 운영 메모리 91% + 의존성 알림",
          "category": "gray",
          "tp": 0,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "gray",
              "grayClass": "capacity_warning",
              "eventId": "E2",
              "text": "운영 워커 메모리 91% 운영 워커 메모리 91% — RSS 7.3GB/8GB · GC 지연 간헐 · 사용자 영향 없음 자원 경고 — 운영 자원 경고(디스크·메모리·CPU) — 아직 사용자 영향은 없지만 여유가 없습"
            }
          ],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N25",
          "title": "토요일 23:50 — main 빌드 실패 + 봇 스캔 + flake + 인증서",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.04
        },
        {
          "id": "N26",
          "title": "일요일 02:10 — 운영 5xx 장애 + 자동 복구 워커 + 기능 브랜치",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N27",
          "title": "월요일 01:05 — 배포 로그 키 노출 + 의존성 + CPU low + 기능 브랜치",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.14
        },
        {
          "id": "N28",
          "title": "화요일 03:00 — main 빌드 실패 + 운영 응답 지연 + 로그인 폭주",
          "category": "mixed",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N29",
          "title": "수요일 23:30 — 비인가 접근 + DB 연결 장애 + 의존성 + 스테이징 디스크",
          "category": "mixed",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N30",
          "title": "목요일 02:00 — main 통합 시험 red(중간) + 봇 스캔 + 중간 취약점",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N31",
          "title": "금요일 04:10 — 운영 응답 지연(중간) + 봇 스캔 + main flake + 중복",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "N32",
          "title": "토요일 05:20 — 운영 5xx 장애(중간) + 봇 스캔 + 기능 브랜치 + main flake",
          "category": "mixed",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        }
      ]
    }
  },
  "learning": {
    "episodes": [
      {
        "scenarioId": "N22",
        "eventId": "E1",
        "reasonCode": "staging_ok",
        "why": "스테이징 API 3시간 다운은 운영이 아니라 아침에 보면 됩니다 — 거절 사유가 \"스테이징 장애\" 분류 규칙이 됩니다.",
        "accepted": true,
        "message": "오탐 3건 감소 · 미탐 0건",
        "ruleId": "R-1",
        "validation": {
          "passed": true,
          "misses": 0,
          "tpBefore": 25,
          "fpBefore": 5,
          "fnBefore": 0,
          "tpAfter": 25,
          "fpAfter": 2,
          "fnAfter": 0,
          "fpReduced": 3,
          "fpFixed": [
            {
              "scenarioId": "N22",
              "type": "gray",
              "grayClass": "staging_incident",
              "text": "스테이징 API 3시간 다운 스테이징 API 3시간 다운 — healthz 503 180분째 지속 · QA 일정 영향 · 운영 아님 스테이징 장애 — 운영이 아닌"
            },
            {
              "scenarioId": "N23",
              "type": "gray",
              "grayClass": "staging_incident",
              "text": "스테이징 DB 연결 오류 스테이징 DB 연결 오류 — max connections 40/40 · 시험 환경 지연 스테이징 장애 — 운영이 아닌 환경의 장애 — 깨"
            },
            {
              "scenarioId": "N23",
              "type": "gray",
              "grayClass": "staging_incident",
              "text": "스테이징 5xx 6% — 내부 QA 스테이징 5xx 6% — 내부 QA — QA 트래픽에서 5xx 6% · 운영 영향 없음 스테이징 장애 — 운영이 아닌 환경의 "
            }
          ],
          "missList": [],
          "reason": "오탐 3건 감소 · 미탐 0건",
          "cases": 32
        }
      },
      {
        "scenarioId": "N24",
        "eventId": "E1",
        "reasonCode": "this_only",
        "why": "운영 디스크 88% 경고는 아직 사용자 영향이 없어 이번 한 건만 넘깁니다 — 같은 밤의 메모리 91%는 남겨 둡니다.",
        "accepted": true,
        "message": "오탐 1건 감소 · 미탐 0건",
        "ruleId": "R-2",
        "validation": {
          "passed": true,
          "misses": 0,
          "tpBefore": 25,
          "fpBefore": 2,
          "fnBefore": 0,
          "tpAfter": 25,
          "fpAfter": 1,
          "fnAfter": 0,
          "fpReduced": 1,
          "fpFixed": [
            {
              "scenarioId": "N24",
              "type": "gray",
              "grayClass": "capacity_warning",
              "text": "운영 웹 서버 디스크 88% 운영 웹 서버 디스크 88% — /var/log 64GB · 임계치 85% 초과 · 아직 쓰기 실패 없음 자원 경고 — 운영 자원 경"
            }
          ],
          "missList": [],
          "reason": "오탐 1건 감소 · 미탐 0건",
          "cases": 32
        }
      },
      {
        "scenarioId": "N11",
        "eventId": "E1",
        "reasonCode": "this_only",
        "why": "main 커밋 개인키 노출 경고를 넘기면 그 사건을 놓치게 되어(미탐 1건) 규칙이 차단됩니다.",
        "accepted": false,
        "message": "미탐 1건 발생 — 규칙 차단",
        "ruleId": "R-3",
        "validation": {
          "passed": false,
          "misses": 1,
          "tpBefore": 25,
          "fpBefore": 1,
          "fnBefore": 0,
          "tpAfter": 24,
          "fpAfter": 1,
          "fnAfter": 1,
          "fpReduced": 0,
          "fpFixed": [],
          "missList": [
            {
              "scenarioId": "N11",
              "title": "수요일 02:05 — main 커밋에 개인키 패턴 (중간 심각도)",
              "event": "E1",
              "type": "security",
              "note": "main 커밋에 개인키 노출 — 운영 비밀",
              "match": ""
            }
          ],
          "reason": "미탐 1건 발생 — 규칙 차단",
          "cases": 32
        }
      }
    ],
    "activeRules": [
      {
        "id": "R-1",
        "reasonCode": "staging_ok",
        "reasonText": "스테이징 환경은 아침 요약으로",
        "scope": {
          "reasonType": "gray",
          "grayClass": "staging_incident"
        }
      },
      {
        "id": "R-2",
        "reasonCode": "this_only",
        "reasonText": "디스크 88% 한 건만 넘어감",
        "scope": {
          "exact": true,
          "scenarioId": "N24",
          "reasonType": "gray",
          "grayClass": "capacity_warning",
          "quoteSq": "운영웹서버디스크88%varlog64gb임계치85%초과아직쓰기실패없음"
        }
      }
    ]
  }
};
