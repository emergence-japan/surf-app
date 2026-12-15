import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchPointForecast } from '@/lib/forecast-fetcher';
import { asJstTime, jstTimeMs } from '@/lib/forecast-time';
import { applyBoardType } from '@/lib/board-recompute';
import { computeTideHeight } from '@/lib/tide-predictor';
import type { SurfPoint } from '@/lib/surf-points';

const point: SurfPoint = {
  id: 'point-test', name: 'テストビーチ', lat: 33.5, lon: 134.3,
  beachFacing: 'S', tideStation: 'muroto',
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Open-Meteo の JST 時刻', () => {
  it('実行環境のタイムゾーンに依存せず UTC 時刻へ変換する', () => {
    expect(asJstTime('2026-06-10T12:00')).toBe('2026-06-10T12:00+09:00');
    expect(jstTimeMs('2026-06-10T12:00')).toBe(Date.UTC(2026, 5, 10, 3));
    expect(asJstTime('2026-06-10T03:00Z')).toBe('2026-06-10T03:00Z');
  });

  it('現在値・潮位・週間代表値を正しい同時刻データから作る', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-10T03:00:00Z')); // JST 12:00

    const time = Array.from({ length: 24 }, (_, hour) =>
      `2026-06-10T${String(hour).padStart(2, '0')}:00`);
    const waveHeight = time.map((_, hour) => hour === 11 ? 1.4 : hour === 12 ? 1.2 : 0.1);
    const windSpeed = time.map((_, hour) => hour === 11 ? 32.4 : 7.2);
    const windDirection = time.map((_, hour) => hour === 11 ? 180 : 0);
    const weather = {
      hourly: {
        time,
        wind_speed_10m_jma_msm: windSpeed,
        wind_direction_10m_jma_msm: windDirection,
      },
      daily: {
        time: ['2026-06-10'], wind_speed_10m_max_jma_msm: [32.4],
        wind_direction_10m_dominant_jma_msm: [180], weather_code_jma_msm: [0],
      },
    };
    const marine = {
      hourly: {
        time,
        wave_height_marine_best_match: waveHeight,
        wave_direction_marine_best_match: time.map(() => 180),
        wave_period_marine_best_match: time.map(() => 8),
      },
      daily: {
        time: ['2026-06-10'], wave_height_max_best_match: [1.4],
        wave_direction_dominant_best_match: [180],
      },
    };
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
      json: async () => url.includes('marine-api') ? marine : weather,
    })));

    const result = await fetchPointForecast(point);
    expect(result.rawSwellHeight).toBe(1.2);
    expect(result.hourly[12].time).toBe('2026-06-10T12:00+09:00');
    expect(result.hourly[12].tide).toBe(computeTideHeight(Date.UTC(2026, 5, 10, 3), 'muroto'));
    expect(result.daily[0]).toMatchObject({
      representativeTime: result.hourly[12].time,
      waveHeight: result.hourly[12].waveHeight,
      windSpeed: result.hourly[12].windSpeed,
      windDir: result.hourly[12].windDir,
      quality: result.hourly[12].quality,
    });
    expect(result.daily[0].windSpeedMax).toBe(9); // 最大値は参考値として別に保持
    const displayed = applyBoardType(result, 'short');
    expect(displayed.quality).toBe(result.quality);
    expect(displayed.hourly[12].quality).toBe(result.hourly[12].quality);
    expect(displayed.daily[0].quality).toBe(result.daily[0].quality);
  });
});

describe('沖合サンプリング', () => {
  it('offshoreLat/Lon があれば波だけ沖の座標で取得し、風はビーチの座標のまま', async () => {
    const fetchMock = vi.fn(async (_url: string) => ({ json: async () => ({}) }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchPointForecast({ ...point, offshoreLat: 33.2, offshoreLon: 134.1 }).catch(() => undefined);

    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    const marineUrl = urls.find(url => url.includes('marine-api'));
    const windUrl = urls.find(url => !url.includes('marine-api'));
    expect(marineUrl).toContain('latitude=33.2&longitude=134.1');
    expect(windUrl).toContain('latitude=33.5&longitude=134.3');
  });

  it('offshoreLat/Lon が無ければ波もビーチの座標で取得する', async () => {
    const fetchMock = vi.fn(async (_url: string) => ({ json: async () => ({}) }));
    vi.stubGlobal('fetch', fetchMock);

    await fetchPointForecast(point).catch(() => undefined);

    const marineUrl = fetchMock.mock.calls.map(([url]) => String(url)).find(url => url.includes('marine-api'));
    expect(marineUrl).toContain('latitude=33.5&longitude=134.3');
  });
});

describe('外部 API フェッチのキャッシュ方針', () => {
  it('Next.js の Data Cache を使わず毎回 open-meteo から取得する（古い予報の固定化を防ぐ）', async () => {
    // Data Cache は URL 単位でキャッシュされ、URL に日付が含まれないため
    // 再検証に失敗すると数日前の予報が「新しい取得」として Redis に書き戻されていた。
    const fetchMock = vi.fn().mockRejectedValue(new Error('stop'));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchPointForecast(point)).rejects.toThrow();

    expect(fetchMock).toHaveBeenCalled();
    for (const [, init] of fetchMock.mock.calls) {
      expect(init).toMatchObject({ cache: 'no-store' });
      expect(init?.next).toBeUndefined();
    }
  });
});
