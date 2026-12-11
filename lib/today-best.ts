import type { SurfPointDetail } from './types';
import { comparePoints } from './regions';

const GO_NOW_SCORE = 80;
const GO_SCORE = 60;

// トップに出す「今日のベスト」。一覧の並び順で先頭になるスポットを選ぶ。
export function pickTodayBest(points: readonly SurfPointDetail[]): SurfPointDetail | null {
  if (points.length === 0) return null;
  return [...points].sort(comparePoints)[0];
}

export interface BestCallout {
  sticker: 'GO NOW' | 'GO' | null; // 丸いステッカーの文言（無ければ出さない）
  push: boolean;                   // 「明日 → 今日行け！」の一言を出すか
}

// 点数に応じて、背中を押すステッカーと一言を出すかを決める
export function bestCallout(score: number): BestCallout {
  if (score >= GO_NOW_SCORE) return { sticker: 'GO NOW', push: true };
  if (score >= GO_SCORE) return { sticker: 'GO', push: true };
  return { sticker: null, push: false };
}
