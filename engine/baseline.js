// 단순 규칙 Baseline — "심각도 임계값 + 키워드" 만 쓰는 흔한 첫 당직 봇
// critical/high 는 무조건 깨우고, 제목·본문에 장애/실패/유출 같은 낱말이 있으면 깨운다.
// 환경·브랜치·자동 복구·중복·봇 스캔을 구분하지 못해 밤새 불려 나가고,
// 중간 심각도로 조용히 올라온 진짜 장애(5xx 상승·키 노출)는 놓친다.

import { nfc } from './text.js';

export const KEYWORD_RE = /(장애|다운|유출|실패|긴급|중단|error|failed|down|critical|crash)/i;
const SEVERE = new Set(['critical', 'high']);

export function baselineAnalyze(input) {
  const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const events = Array.isArray(input && input.events) ? input.events : [];
  const wakes = [];
  for (const ev of events) {
    const text = `${nfc(ev.title || '')} ${nfc(ev.message || '')}`;
    const severe = SEVERE.has(ev.severity);
    const kw = KEYWORD_RE.test(text);
    if (severe || kw) {
      wakes.push({
        eventId: ev.id,
        severity: ev.severity || 'medium',
        reason: severe ? 'severity' : 'keyword',
        text: text.trim().slice(0, 160),
      });
    }
  }
  const t1 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  return { wakes, latencyMs: Math.round((t1 - t0) * 100) / 100 };
}
