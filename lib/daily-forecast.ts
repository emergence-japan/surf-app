import type { HourlyForecastData } from './types';

const QUALITY_RANK = { S: 5, A: 4, B: 3, C: 2, D: 1 };

/** 日中の時間別評価から、その日の代表となる1時間を選ぶ。 */
export function selectDailyRepresentative(hours: HourlyForecastData[]): HourlyForecastData | null {
  const daylight = hours.filter(h => {
    const hour = Number(h.time.slice(11, 13));
    return hour >= 6 && hour <= 18;
  });
  const candidates = daylight.length > 0 ? daylight : hours;
  return candidates.reduce<HourlyForecastData | null>((selected, h) => {
    if (!selected) return h;
    // 点数があれば点数で、旧キャッシュ（点数なし）はランクで比べる
    const difference = h.score !== undefined && selected.score !== undefined
      ? h.score - selected.score
      : QUALITY_RANK[h.quality] - QUALITY_RANK[selected.quality];
    if (difference > 0) return h;
    if (difference < 0) return selected;
    // 同点なら正午に近い時間を選び、表示の代表性を保つ。
    const distance = Math.abs(Number(h.time.slice(11, 13)) - 12);
    const selectedDistance = Math.abs(Number(selected.time.slice(11, 13)) - 12);
    return distance < selectedDistance ? h : selected;
  }, null);
}
