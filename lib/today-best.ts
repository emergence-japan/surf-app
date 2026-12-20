import type { SurfPointDetail } from './types';
import { comparePoints } from './regions';

const GO_NOW_SCORE = 80;
const GO_SCORE = 60;
const MAX_FORECAST_DAYS = 7;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'] as const;

// トップに出す「今日のベスト」。一覧の並び順で先頭になるスポットを選ぶ。
export function pickTodayBest(points: readonly SurfPointDetail[]): SurfPointDetail | null {
  if (points.length === 0) return null;
  return [...points].sort(comparePoints)[0];
}

// 日本時間の日付（YYYY-MM-DD）。日別予報の time と同じ形式。
export function jstDateString(now: Date): string {
  return new Date(now.getTime() + JST_OFFSET_MS).toISOString().slice(0, 10);
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  return new Date(d.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

// 選べる日付。今日（データが無くても必ず含める）から、日別予報がある日を最大7日。
export function forecastDays(points: readonly SurfPointDetail[], today: string): string[] {
  const dates = new Set([today]);
  for (const point of points) {
    for (const day of point.daily ?? []) {
      if (day.time >= today) dates.add(day.time);
    }
  }
  return [...dates].sort().slice(0, MAX_FORECAST_DAYS);
}

// 日付ボタンの表示名：今日 / 明日 / 12/20(日)
export function dayLabel(date: string, today: string): string {
  if (date === today) return '今日';
  if (date === addDays(today, 1)) return '明日';
  const d = new Date(`${date}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WEEKDAYS[d.getUTCDay()]})`;
}

export interface BestPick {
  point: SurfPointDetail;
  score: number;
  height: string;          // 波のサイズ表記（例: 腰〜腹）
  windSpeed?: number;      // [m/s]
  bestTime: string | null; // 先の日の、いちばん良い時間（HH:MM）。今日は null（今の波）
}

// 選んだ日のベスト。今日は今の波、先の日はその日の日中でいちばん良い時間の点数で選ぶ。
export function pickBestForDay(points: readonly SurfPointDetail[], date: string, today: string): BestPick | null {
  if (date === today) {
    const best = pickTodayBest(points.filter(p => p.score != null));
    if (!best || best.score == null) return null;
    return { point: best, score: best.score, height: best.height, windSpeed: best.windSpeed, bestTime: null };
  }

  const candidates = points.flatMap(point => {
    const day = point.daily?.find(d => d.time === date);
    return day && day.score != null ? [{ point, day, score: day.score }] : [];
  });
  if (candidates.length === 0) return null;

  const [best] = [...candidates].sort((a, b) => (b.score - a.score) || (b.day.waveHeight - a.day.waveHeight));
  return {
    point: best.point,
    score: best.score,
    height: best.day.waveLabel,
    windSpeed: best.day.windSpeed ?? best.day.windSpeedMax,
    bestTime: best.day.representativeTime?.slice(11, 16) ?? null,
  };
}

export interface BestCallout {
  sticker: 'GO NOW' | 'GO' | null; // 丸いステッカーの文言（無ければ出さない）
  push: boolean;                   // 「明日 → 今日行け！」の一言を出すか
}

// 点数に応じて、背中を押すステッカーと一言を出すかを決める。
// 先の日（isToday=false）は「今すぐ」「今日行け」とは言わない。
export function bestCallout(score: number, isToday = true): BestCallout {
  if (!isToday) return { sticker: score >= GO_SCORE ? 'GO' : null, push: false };
  if (score >= GO_NOW_SCORE) return { sticker: 'GO NOW', push: true };
  if (score >= GO_SCORE) return { sticker: 'GO', push: true };
  return { sticker: null, push: false };
}
