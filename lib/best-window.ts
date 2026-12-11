export interface HourScore {
  hour: number;   // 0〜23
  score: number;  // 0〜100
}

export interface BestWindow {
  startHour: number;  // この時刻から
  endHour: number;    // この時刻まで（最後の1時間の終わり）
  peakScore: number;
}

const MIN_WORTHWHILE_SCORE = 40; // これ未満（いまひとつ以下）しかない日は「良い時間帯なし」
const NEAR_PEAK_MARGIN = 8;      // 最高点からこの点数以内なら同じ時間帯とみなす

/** その日の時間別点数から、いちばん良い連続した時間帯を選ぶ。 */
export function findBestWindow(hours: HourScore[]): BestWindow | null {
  if (hours.length === 0) return null;
  const sorted = [...hours].sort((a, b) => a.hour - b.hour);
  const peakIndex = sorted.reduce((best, h, i) => (h.score > sorted[best].score ? i : best), 0);
  const peak = sorted[peakIndex];
  if (peak.score < MIN_WORTHWHILE_SCORE) return null;

  const nearPeak = (h: HourScore) => h.score >= peak.score - NEAR_PEAK_MARGIN && h.score >= MIN_WORTHWHILE_SCORE;
  let start = peakIndex;
  while (start > 0 && sorted[start - 1].hour === sorted[start].hour - 1 && nearPeak(sorted[start - 1])) start--;
  let end = peakIndex;
  while (end < sorted.length - 1 && sorted[end + 1].hour === sorted[end].hour + 1 && nearPeak(sorted[end + 1])) end++;

  return { startHour: sorted[start].hour, endHour: sorted[end].hour + 1, peakScore: peak.score };
}
