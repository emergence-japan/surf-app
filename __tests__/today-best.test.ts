import { describe, it, expect } from 'vitest';
import { pickTodayBest, bestCallout } from '@/lib/today-best';
import type { SurfPointDetail } from '@/lib/types';

// 選定に使う項目だけを持つテスト用スポット
function point(id: string, score: number | undefined, extra: Partial<SurfPointDetail> = {}): SurfPointDetail {
  return {
    id,
    beach: `鳥取 ${id}`,
    score,
    quality: 'B',
    heightMeters: 1,
    ...extra,
  } as SurfPointDetail;
}

describe('pickTodayBest', () => {
  it('スポットが無ければ null', () => {
    expect(pickTodayBest([])).toBeNull();
  });

  it('いちばん点数の高いスポットを選ぶ', () => {
    const best = pickTodayBest([point('a', 40), point('b', 80), point('c', 62)]);
    expect(best?.id).toBe('b');
  });

  it('同点なら一覧の並びと同じく、評価・波の高さの順で決める', () => {
    const best = pickTodayBest([
      point('low', 80, { quality: 'A', heightMeters: 1.0 }),
      point('high', 80, { quality: 'A', heightMeters: 1.4 }),
    ]);
    expect(best?.id).toBe('high');
  });

  it('点数の無いスポットは点数のあるスポットより後ろ', () => {
    const best = pickTodayBest([point('none', undefined), point('some', 5)]);
    expect(best?.id).toBe('some');
  });

  it('入力の配列を並べ替えない', () => {
    const input = [point('a', 10), point('b', 90)];
    pickTodayBest(input);
    expect(input.map(p => p.id)).toEqual(['a', 'b']);
  });
});

describe('bestCallout', () => {
  it('80点以上は GO NOW と「今日行け」の一言を出す', () => {
    expect(bestCallout(80)).toEqual({ sticker: 'GO NOW', push: true });
  });

  it('60〜79点は GO と一言を出す', () => {
    expect(bestCallout(60)).toEqual({ sticker: 'GO', push: true });
    expect(bestCallout(79)).toEqual({ sticker: 'GO', push: true });
  });

  it('60点未満はステッカーも一言も出さない', () => {
    expect(bestCallout(59)).toEqual({ sticker: null, push: false });
    expect(bestCallout(0)).toEqual({ sticker: null, push: false });
  });
});
