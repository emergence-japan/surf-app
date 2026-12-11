import { describe, it, expect } from 'vitest';
import { calculateSurfScore, scoreToQuality, getScoreBand, type SurfScoreInput } from '@/lib/surf-score';
import type { BreakProfile } from '@/lib/surf-points';

// S向きビーチ・腰〜腹・無風・周期10秒を基準に、条件を1つずつ変えて確かめる
function input(overrides: Partial<SurfScoreInput> = {}): SurfScoreInput {
  return {
    effectiveHeight: 1.0,
    period: 10,
    windSpeed: 3,
    windDir: 'E', // S向きに対して真横
    beachFacing: 'S',
    isBestSwell: false,
    isSwellDominant: true,
    ...overrides,
  };
}

const score = (overrides: Partial<SurfScoreInput> = {}) => calculateSurfScore(input(overrides)).score;

describe('scoreToQuality / getScoreBand', () => {
  it('20点刻みで S〜D に対応する', () => {
    expect(scoreToQuality(80)).toBe('S');
    expect(scoreToQuality(79)).toBe('A');
    expect(scoreToQuality(60)).toBe('A');
    expect(scoreToQuality(40)).toBe('B');
    expect(scoreToQuality(20)).toBe('C');
    expect(scoreToQuality(19)).toBe('D');
  });

  it('点数帯ごとの一言ラベルを返す', () => {
    expect(getScoreBand(85).label).toBe('最高');
    expect(getScoreBand(65).label).toBe('良い');
    expect(getScoreBand(45).label).toBe('普通');
    expect(getScoreBand(25).label).toBe('いまひとつ');
    expect(getScoreBand(5).label).toBe('厳しい');
  });
});

describe('calculateSurfScore', () => {
  it('常に 0〜100 の整数を返し、quality は点数と一致する', () => {
    for (const h of [0, 0.1, 0.4, 0.9, 1.4, 2.5, 5]) {
      for (const v of [0, 2, 6, 12, 20]) {
        for (const dir of ['N', 'E', 'S']) {
          const r = calculateSurfScore(input({ effectiveHeight: h, windSpeed: v, windDir: dir, isBestSwell: true, tideScoreEffect: 1 }));
          expect(Number.isInteger(r.score)).toBe(true);
          expect(r.score).toBeGreaterThanOrEqual(0);
          expect(r.score).toBeLessThanOrEqual(100);
          expect(r.quality).toBe(scoreToQuality(r.score));
        }
      }
    }
  });

  it('フラットは方向・風に関わらず厳しい（D）', () => {
    const r = calculateSurfScore(input({ effectiveHeight: 0.1, windDir: 'N', isBestSwell: true, tideScoreEffect: 1 }));
    expect(r.quality).toBe('D');
    expect(r.factors).toEqual([{ label: 'ほぼフラット', delta: 0 }]);
  });

  it('腹〜胸 + オフショア + ベストうねりは最高帯', () => {
    expect(score({ effectiveHeight: 1.4, windDir: 'N', isBestSwell: true })).toBeGreaterThanOrEqual(80);
  });

  it('ショートは腹〜胸、ロングはヒザ〜腰でサイズ点が最大になる', () => {
    expect(score({ effectiveHeight: 1.4 })).toBeGreaterThan(score({ effectiveHeight: 0.7 }));
    expect(score({ effectiveHeight: 0.7, boardType: 'long' })).toBeGreaterThan(score({ effectiveHeight: 1.6, boardType: 'long' }));
  });

  it('波高が少し変わっても点数は段差なく変わる（1cmで3点以上動かない）', () => {
    for (let h = 0.2; h < 3; h += 0.01) {
      const diff = Math.abs(score({ effectiveHeight: h + 0.01, windDir: 'N' }) - score({ effectiveHeight: h, windDir: 'N' }));
      expect(diff).toBeLessThanOrEqual(3);
    }
  });

  it('オンショアは風速が上がるほど連続的に減点される', () => {
    const speeds = [2, 4, 5, 6, 8, 10];
    const scores = speeds.map(v => score({ effectiveHeight: 1.4, windDir: 'S', windSpeed: v }));
    for (let i = 1; i < scores.length; i++) expect(scores[i]).toBeLessThan(scores[i - 1]);
    // 0.1 m/s の差で大きく飛ばない（旧実装は 5.0→5.1 m/s で1ランク落ちていた）
    const jump = Math.abs(score({ effectiveHeight: 1.4, windDir: 'S', windSpeed: 5.1 }) - score({ effectiveHeight: 1.4, windDir: 'S', windSpeed: 5.0 }));
    expect(jump).toBeLessThanOrEqual(2);
  });

  it('風向は生の度数で評価し、数度の違いで点数が飛ばない', () => {
    // S向きビーチ。風向 300°〜360°（斜めオフ〜真オフ）を1°刻みで動かす
    for (let deg = 240; deg < 360; deg++) {
      const a = score({ effectiveHeight: 1.4, windSpeed: 4, windDirDeg: deg });
      const b = score({ effectiveHeight: 1.4, windSpeed: 4, windDirDeg: deg + 1 });
      expect(Math.abs(a - b)).toBeLessThanOrEqual(2);
    }
    // 度数があれば16方位文字列より優先する
    expect(score({ effectiveHeight: 1.4, windDir: 'S', windDirDeg: 0 })).toBe(score({ effectiveHeight: 1.4, windDir: 'N' }));
  });

  it('オフショアは加点、同じ風速のオンショアは減点', () => {
    const off = score({ effectiveHeight: 1.2, windDir: 'N', windSpeed: 5 });
    const side = score({ effectiveHeight: 1.2, windDir: 'E', windSpeed: 5 });
    const on = score({ effectiveHeight: 1.2, windDir: 'S', windSpeed: 5 });
    expect(off).toBeGreaterThan(side);
    expect(side).toBeGreaterThan(on);
  });

  it('強風（10m/s超）はオフショアでも減点になる', () => {
    expect(score({ effectiveHeight: 1.2, windDir: 'N', windSpeed: 12 })).toBeLessThan(score({ effectiveHeight: 1.2, windDir: 'N', windSpeed: 3 }) - 20);
  });

  it('風向が不明なら風の加減点はしない', () => {
    const r = calculateSurfScore(input({ windDir: '-', windSpeed: 9 }));
    expect(r.factors.some(f => f.label.includes('風'))).toBe(false);
  });

  it('短周期ほど減点され、8秒以上は減点なし', () => {
    expect(score({ period: 5 })).toBeLessThan(score({ period: 6.5 }));
    expect(score({ period: 6.5 })).toBeLessThan(score({ period: 8 }));
    expect(score({ period: 8 })).toBe(score({ period: 12 }));
    // 周期データなし(0)は減点しない
    expect(score({ period: 0 })).toBe(score({ period: 12 }));
  });

  it('小さい波は好条件でも点数が頭打ちになる', () => {
    const r = calculateSurfScore(input({ effectiveHeight: 0.4, windDir: 'N', isBestSwell: true, tideScoreEffect: 1 }));
    expect(r.score).toBeLessThan(40);
  });

  it('スポット別プロファイルの短周期・風波ペナルティを反映する', () => {
    const profile: BreakProfile = {
      bottom: 'river_mouth', exposure: 'sheltered_bay', dumperRisk: 'medium', mellowBias: 'low',
      idealPeriodMin: 8, shortPeriodPenalty: 1, windWavePenalty: 1,
    };
    const without = calculateSurfScore(input({ period: 6, isSwellDominant: false }));
    const withProfile = calculateSurfScore(input({ period: 6, isSwellDominant: false, breakProfile: profile }));
    expect(withProfile.score).toBeLessThan(without.score - 20);
    const labels = withProfile.factors.map(f => f.label);
    expect(labels.some(l => l.includes('周期が短い'))).toBe(true);
    expect(labels.some(l => l.includes('風波主体'))).toBe(true);
  });

  it('潮回りの補正とラベルを内訳に出す', () => {
    const r = calculateSurfScore(input({ tideScoreEffect: -1, tidePhaseLabel: '満潮' }));
    expect(r.score).toBe(score() - 20);
    expect(r.factors.some(f => f.label.includes('満潮') && f.delta === -20)).toBe(true);
  });

  it('内訳の合計は（0〜100に収まる範囲で）点数と一致する', () => {
    const cases: Partial<SurfScoreInput>[] = [
      { effectiveHeight: 1.4, windDir: 'N', isBestSwell: true },
      { effectiveHeight: 1.0, period: 5, tideScoreEffect: -1 },
      { effectiveHeight: 1.2, windDir: 'S', windSpeed: 7 },
      { effectiveHeight: 0.5, windDir: 'N', isBestSwell: true },
      // 加点が積み上がって100点・サイズ上限を超えるケース
      { effectiveHeight: 1.1, windDir: 'N', isBestSwell: true, tideScoreEffect: 1 },
      { effectiveHeight: 1.4, windDir: 'N', isBestSwell: true, tideScoreEffect: 1 },
      // 減点が積み上がって0点を下回るケース
      { effectiveHeight: 0.4, windDir: 'S', windSpeed: 12, period: 4, isSwellDominant: false, tideScoreEffect: -1 },
    ];
    for (const c of cases) {
      const r = calculateSurfScore(input(c));
      const sum = r.factors.reduce((acc, f) => acc + f.delta, 0);
      expect(Math.abs(sum - r.score)).toBeLessThanOrEqual(3);
    }
  });
});
