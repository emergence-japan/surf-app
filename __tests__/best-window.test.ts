import { describe, it, expect } from 'vitest';
import { findBestWindow } from '@/lib/best-window';

const hours = (scores: Record<number, number>) =>
  Object.entries(scores).map(([hour, score]) => ({ hour: Number(hour), score }));

describe('findBestWindow', () => {
  it('最高点の前後で、近い点数が続く時間帯を返す', () => {
    const w = findBestWindow(hours({ 5: 58, 6: 78, 7: 82, 8: 86, 9: 66, 10: 52 }));
    // 86点の前後で 8点以内（78以上）が続くのは 6〜8時台 → 6時〜9時
    expect(w).toEqual({ startHour: 6, endHour: 9, peakScore: 86 });
  });

  it('1時間だけ突出していればその1時間', () => {
    expect(findBestWindow(hours({ 6: 40, 7: 70, 8: 45 }))).toEqual({ startHour: 7, endHour: 8, peakScore: 70 });
  });

  it('最高でも40点未満なら良い時間帯なし', () => {
    expect(findBestWindow(hours({ 6: 20, 7: 35, 8: 30 }))).toBeNull();
  });

  it('時刻が飛んでいる（連続していない）ところでは区切る', () => {
    const w = findBestWindow(hours({ 6: 80, 9: 82, 10: 81 }));
    expect(w).toEqual({ startHour: 9, endHour: 11, peakScore: 82 });
  });

  it('空なら null', () => {
    expect(findBestWindow([])).toBeNull();
  });
});
