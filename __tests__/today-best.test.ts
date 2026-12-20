import { describe, it, expect } from 'vitest';
import { pickTodayBest, bestCallout, pickBestForDay, forecastDays, dayLabel, jstDateString } from '@/lib/today-best';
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

describe('jstDateString', () => {
  it('UTC の夜でも日本時間の日付を返す', () => {
    expect(jstDateString(new Date('2026-12-18T16:00:00Z'))).toBe('2026-12-19');
    expect(jstDateString(new Date('2026-12-18T14:59:00Z'))).toBe('2026-12-18');
  });
});

describe('forecastDays', () => {
  const withDaily = (id: string, dates: string[]) =>
    point(id, 50, { daily: dates.map(time => ({ time, score: 50 })) as SurfPointDetail['daily'] });

  it('今日以降の日付を、重複なく並べて最大7日返す', () => {
    const dates = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'];
    const days = forecastDays([withDaily('a', dates), withDaily('b', ['2026-12-19'])], '2026-12-18');
    expect(days).toEqual(dates.slice(1, 8));
  });

  it('日別データが無くても今日は選べる', () => {
    expect(forecastDays([], '2026-12-18')).toEqual(['2026-12-18']);
  });
});

describe('dayLabel', () => {
  it('今日・明日・それ以降は「月/日(曜)」', () => {
    expect(dayLabel('2026-12-18', '2026-12-18')).toBe('今日');
    expect(dayLabel('2026-12-19', '2026-12-18')).toBe('明日');
    expect(dayLabel('2026-12-20', '2026-12-18')).toBe('12/20(日)');
  });
});

describe('pickBestForDay', () => {
  const TODAY = '2026-12-18';
  const daily = (time: string, score: number | undefined, extra: object = {}) =>
    ({ time, score, waveHeight: 1, waveLabel: '腰', windSpeed: 2, representativeTime: `${time}T09:00`, ...extra });

  it('今日は今の点数でいちばん良いスポットを選ぶ', () => {
    const pick = pickBestForDay([point('a', 40, { height: '膝' }), point('b', 80, { height: '腹', windSpeed: 3 })], TODAY, TODAY);
    expect(pick).toEqual({ point: expect.objectContaining({ id: 'b' }), score: 80, height: '腹', windSpeed: 3, bestTime: null });
  });

  it('先の日は、その日の日別点数でいちばん良いスポットを選ぶ', () => {
    const points = [
      point('a', 90, { daily: [daily('2026-12-20', 30)] as SurfPointDetail['daily'] }),
      point('b', 10, { daily: [daily('2026-12-20', 70, { waveLabel: '胸', windSpeed: 1.5, representativeTime: '2026-12-20T07:00' })] as SurfPointDetail['daily'] }),
    ];
    const pick = pickBestForDay(points, '2026-12-20', TODAY);
    expect(pick).toEqual({ point: expect.objectContaining({ id: 'b' }), score: 70, height: '胸', windSpeed: 1.5, bestTime: '07:00' });
  });

  it('同点なら波の高いほうを選ぶ', () => {
    const points = [
      point('low', 0, { daily: [daily('2026-12-20', 60, { waveHeight: 0.8 })] as SurfPointDetail['daily'] }),
      point('high', 0, { daily: [daily('2026-12-20', 60, { waveHeight: 1.2 })] as SurfPointDetail['daily'] }),
    ];
    expect(pickBestForDay(points, '2026-12-20', TODAY)?.point.id).toBe('high');
  });

  it('その日の点数が無いスポットは選ばない。全部無ければ null', () => {
    const points = [point('a', 50, { daily: [daily('2026-12-20', undefined)] as SurfPointDetail['daily'] })];
    expect(pickBestForDay(points, '2026-12-20', TODAY)).toBeNull();
    expect(pickBestForDay(points, '2026-12-21', TODAY)).toBeNull();
  });

  it('今日でも点数のあるスポットが無ければ null', () => {
    expect(pickBestForDay([point('a', undefined)], TODAY, TODAY)).toBeNull();
  });
});

describe('bestCallout（先の日）', () => {
  it('先の日は「今日行け」を出さず、80点以上でも GO にとどめる', () => {
    expect(bestCallout(85, false)).toEqual({ sticker: 'GO', push: false });
    expect(bestCallout(59, false)).toEqual({ sticker: null, push: false });
  });
});
