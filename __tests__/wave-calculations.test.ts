import { describe, it, expect } from 'vitest';
import {
  degreesToDir,
  calculateEffectiveHeight,
  calculateBayEffectiveHeight,
  applyBreakProfileHeightFactor,
  getShoalingFactor,
  applyShoalingFactor,
  getWaveBaseScore,
  summarizeQualityFactors,
  checkBestSwell,
  DIRS,
} from '@/lib/wave-calculations';
import type { BayGeometry } from '@/lib/surf-points';
import type { QualityFactor } from '@/lib/types';

describe('degreesToDir', () => {
  it('北（0°）を N に変換する', () => {
    expect(degreesToDir(0)).toBe('N');
    expect(degreesToDir(360)).toBe('N');
  });

  it('東（90°）を E に変換する', () => {
    expect(degreesToDir(90)).toBe('E');
  });

  it('南（180°）を S に変換する', () => {
    expect(degreesToDir(180)).toBe('S');
  });

  it('西（270°）を W に変換する', () => {
    expect(degreesToDir(270)).toBe('W');
  });

  it('null/undefined は "-" を返す', () => {
    expect(degreesToDir(null)).toBe('-');
    expect(degreesToDir(undefined)).toBe('-');
  });

  it('負の角度を正しく処理する', () => {
    expect(degreesToDir(-90)).toBe('W');
  });

  it('結果は必ず DIRS に含まれる値か "-" である', () => {
    [0, 22.5, 45, 90, 135, 180, 225, 270, 315].forEach(deg => {
      const result = degreesToDir(deg);
      expect([...DIRS, '-']).toContain(result);
    });
  });
});

describe('calculateEffectiveHeight', () => {
  it('null の波高は 0 を返す', () => {
    expect(calculateEffectiveHeight(null, 0, 'N')).toBe(0);
    expect(calculateEffectiveHeight(undefined, 0, 'N')).toBe(0);
  });

  it('正面から来る波（0°差）は減衰なし', () => {
    // ビーチが N 向き、うねりが N（0°）から来る → 完全に正面
    const result = calculateEffectiveHeight(1.0, 0, 'N');
    expect(result).toBeCloseTo(1.0, 2);
  });

  it('真横（90°差）は大きく減衰する', () => {
    // ビーチが N 向き、うねりが E（90°）から来る
    const result = calculateEffectiveHeight(1.0, 90, 'N');
    expect(result).toBeLessThan(0.1);
  });

  it('45°差は約 70% 程度に減衰', () => {
    // ビーチが N 向き、うねりが NE（45°）から来る
    const result = calculateEffectiveHeight(1.0, 45, 'N');
    expect(result).toBeGreaterThan(0.6);
    expect(result).toBeLessThan(0.8);
  });

  it('背後から来る波（180°差）は最小減衰（0.05）を下回らない', () => {
    // ビーチが N 向き、うねりが S（180°）から来る（真後ろ）
    const result = calculateEffectiveHeight(1.0, 180, 'N');
    expect(result).toBeGreaterThanOrEqual(0.05);
  });

  it('長周期（14s+）は角度減衰が緩和される', () => {
    // 同じ 45° 差でも長周期の方が波高が高くなる
    const shortPeriod = calculateEffectiveHeight(1.0, 45, 'N', 5);
    const longPeriod = calculateEffectiveHeight(1.0, 45, 'N', 15);
    expect(longPeriod).toBeGreaterThan(shortPeriod);
  });

  it('方向情報がない場合は生の波高をそのまま返す', () => {
    expect(calculateEffectiveHeight(1.5, null, 'N')).toBe(1.5);
    expect(calculateEffectiveHeight(1.5, undefined, 'N')).toBe(1.5);
  });

  it('生の度数で減衰計算する（16方位に量子化しない）', () => {
    // 12° は旧実装だと NNE（22.5°）に丸められ cos(22.5°)≈0.92 だった。
    // 生角度なら cos(12°)≈0.98 になるはず。
    const result = calculateEffectiveHeight(1.0, 12, 'N');
    expect(result).toBeCloseTo(Math.cos((12 * Math.PI) / 180), 2);
    expect(result).toBeGreaterThan(0.97);
  });

  it('350° と N 向きビーチの角度差は 10°（360° をまたぐ）', () => {
    const result = calculateEffectiveHeight(1.0, 350, 'N');
    expect(result).toBeCloseTo(Math.cos((10 * Math.PI) / 180), 2);
  });
});

describe('calculateBayEffectiveHeight', () => {
  const bay: BayGeometry = {
    type: 'semi-enclosed',
    openingAngle: 90,
    openingDir: 180,
    openingDirStr: 'S',
    diffractionFactor: 0.3,
    convergenceFactor: 1.0,
    headlands: [{ bearing: 135, distanceKm: 2 }],
  };

  it('湾口の中心から来るうねりは減衰しない（収束係数1.0）', () => {
    expect(calculateBayEffectiveHeight(1.0, 180, 'S', null, bay)).toBeCloseTo(1.0, 2);
  });

  it('湾口の外から来るうねりは回折係数で大きく減衰する', () => {
    // E(90°) は湾口(180°±45°)の外 → 端から45°超過 → 0.3 * cos(45°) ≈ 0.21
    const result = calculateBayEffectiveHeight(1.0, 90, 'S', null, bay);
    expect(result).toBeCloseTo(0.3 * Math.cos((45 * Math.PI) / 180), 2);
  });

  it('方向情報がない場合は生の波高をそのまま返す', () => {
    expect(calculateBayEffectiveHeight(1.5, null, 'S', null, bay)).toBe(1.5);
  });

  it('生の度数で計算する（16方位に量子化しない）', () => {
    // 湾口中心 180° から 10° ずれ（170°）: 湾口内なので収束係数と cos の補間
    // 旧実装は 170° を SSE ではなく S(180°) 側に丸めて差 0° 扱いになり得た
    const centered = calculateBayEffectiveHeight(1.0, 180, 'S', null, bay);
    const offCenter = calculateBayEffectiveHeight(1.0, 170, 'S', null, bay);
    expect(offCenter).toBeLessThan(centered);
    expect(offCenter).toBeGreaterThan(0.8);
  });

  it('湾口の境界をまたいでも有効波高が跳ね上がらない', () => {
    // 国府の浜と同じ、ESE 向き・160°の開口・回折係数0.7の条件。
    // 旧式では189°→191°で 0.18m→0.70m と不連続に増えていた。
    const kounominato: BayGeometry = {
      type: 'semi-enclosed',
      openingAngle: 160,
      openingDir: 110,
      openingDirStr: 'ESE',
      diffractionFactor: 0.7,
      convergenceFactor: 1.0,
      headlands: [{ bearing: 0, distanceKm: 4 }],
    };
    const inside = calculateBayEffectiveHeight(1, 189, 'ESE', null, kounominato);
    const edge = calculateBayEffectiveHeight(1, 190, 'ESE', null, kounominato);
    const outside = calculateBayEffectiveHeight(1, 191, 'ESE', null, kounominato);

    expect(inside).toBeGreaterThanOrEqual(edge);
    expect(edge).toBeGreaterThanOrEqual(outside);
    expect(Math.abs(inside - outside)).toBeLessThan(0.03);
  });
});

describe('getShoalingFactor / applyShoalingFactor', () => {
  it('基準周期（8秒）以下は 1.0（従来挙動を維持）', () => {
    expect(getShoalingFactor(8)).toBe(1.0);
    expect(getShoalingFactor(6)).toBe(1.0);
    expect(getShoalingFactor(0)).toBe(1.0);
    expect(getShoalingFactor(null)).toBe(1.0);
    expect(getShoalingFactor(undefined)).toBe(1.0);
  });

  it('長周期ほど砕波時の増幅が大きい（(T/8)^0.4）', () => {
    expect(getShoalingFactor(12)).toBeCloseTo(Math.pow(12 / 8, 0.4), 3);
    expect(getShoalingFactor(15)).toBeCloseTo(Math.pow(15 / 8, 0.4), 3);
    expect(getShoalingFactor(15)).toBeGreaterThan(getShoalingFactor(12));
  });

  it('増幅は 1.35 で頭打ち', () => {
    expect(getShoalingFactor(20)).toBe(1.35);
    expect(getShoalingFactor(25)).toBe(1.35);
  });

  it('applyShoalingFactor は増幅後の波高を小数2桁に丸める', () => {
    expect(applyShoalingFactor(1.0, 15)).toBeCloseTo(1.29, 2);
    expect(applyShoalingFactor(1.0, 8)).toBe(1.0);
  });

  it('沖1.0mでも周期15秒ならサイズラベルが1段上がる', () => {
    expect(getWaveBaseScore(1.0).label).toBe('腰〜腹');
    expect(getWaveBaseScore(applyShoalingFactor(1.0, 15)).label).toBe('腹〜胸');
  });
});

describe('applyBreakProfileHeightFactor', () => {
  it('短周期の湾内・河口ポイントでは体感サイズ用の有効波高を下げる', () => {
    const adjusted = applyBreakProfileHeightFactor(0.84, 5.5, {
      bottom: 'river_mouth',
      exposure: 'sheltered_bay',
      dumperRisk: 'medium',
      mellowBias: 'low',
      idealPeriodMin: 8,
      shortPeriodHeightFactor: 0.45,
    });

    expect(adjusted).toBeCloseTo(0.38, 2);
    expect(getWaveBaseScore(adjusted).label).toBe('スネ〜ヒザ');
  });

  it('長周期または補正なしのポイントでは波高を変えない', () => {
    expect(applyBreakProfileHeightFactor(0.84, 8, undefined)).toBe(0.84);
    expect(applyBreakProfileHeightFactor(0.84, 9, {
      bottom: 'river_mouth',
      exposure: 'sheltered_bay',
      dumperRisk: 'medium',
      mellowBias: 'low',
      idealPeriodMin: 8,
      shortPeriodHeightFactor: 0.45,
    })).toBe(0.84);
  });

  it('国府の浜の短周期補正で実測のひざ相当まで反映する', () => {
    // 2026-09-28 09:00: モデル補正前0.17m、現地観測はひざ。
    const adjusted = applyBreakProfileHeightFactor(0.17, 5.4, {
      bottom: 'shallow_sand',
      exposure: 'open_ocean',
      dumperRisk: 'low',
      mellowBias: 'high',
      idealPeriodMin: 7,
      shortPeriodHeightFactor: 1.2,
    });

    expect(adjusted).toBe(0.2);
    expect(getWaveBaseScore(adjusted).label).toBe('スネ〜ヒザ');
  });
});

describe('getWaveBaseScore', () => {
  it('フラット（0.1m）は score=1', () => {
    const result = getWaveBaseScore(0.1);
    expect(result.score).toBe(1);
    expect(result.label).toBe('フラット');
  });

  it('腹〜胸（1.4m）は最高スコア score=5', () => {
    const result = getWaveBaseScore(1.4);
    expect(result.score).toBe(5);
    expect(result.label).toBe('腹〜胸');
  });

  it('頭オーバー（3.0m）は score=2', () => {
    const result = getWaveBaseScore(3.0);
    expect(result.score).toBe(2);
    expect(result.label).toBe('頭オーバー');
  });

  it('null/undefined は score=1 を返す', () => {
    expect(getWaveBaseScore(null).score).toBe(1);
    expect(getWaveBaseScore(undefined).score).toBe(1);
  });

  it('範囲文字列を含む', () => {
    const result = getWaveBaseScore(1.0);
    expect(result.range).toMatch(/m/);
  });
});

describe('checkBestSwell', () => {
  it('ベストうねり方向と一致する場合 true', () => {
    expect(checkBestSwell('NE, NNE, N', 'N', 10)).toBe(true);
    expect(checkBestSwell('NE, NNE, N', 'NE', 10)).toBe(true);
  });

  it('ベストうねり方向と一致しない場合 false', () => {
    expect(checkBestSwell('NE, NNE, N', 'S', 10)).toBe(false);
    expect(checkBestSwell('NE, NNE, N', 'SW', 10)).toBe(false);
  });

  it('周期が 8 秒未満の場合は false（風波はベストうねりとみなさない）', () => {
    expect(checkBestSwell('N', 'N', 5)).toBe(false);
    expect(checkBestSwell('N', 'N', 7)).toBe(false);
    expect(checkBestSwell('N', 'N', 8)).toBe(true);
  });

  it('bestSwell が undefined の場合は false', () => {
    expect(checkBestSwell(undefined, 'N', 10)).toBe(false);
  });

  it('currentDirStr が "-" の場合は false', () => {
    expect(checkBestSwell('N', '-', 10)).toBe(false);
  });

  it('大文字小文字を区別しない', () => {
    expect(checkBestSwell('ne, nne, n', 'N', 10)).toBe(true);
  });

  it('様々な区切り文字に対応する', () => {
    expect(checkBestSwell('NE NNE N', 'NNE', 10)).toBe(true);
    expect(checkBestSwell('NE・NNE・N', 'N', 10)).toBe(true);
    expect(checkBestSwell('NE、NNE、N', 'NE', 10)).toBe(true);
  });
});

describe('summarizeQualityFactors', () => {
  it('空なら空文字を返す', () => {
    expect(summarizeQualityFactors([])).toBe('');
  });

  it('フラット単独要因はそのラベルを返す', () => {
    expect(summarizeQualityFactors([{ label: 'ほぼフラット', delta: 0 }])).toBe('ほぼフラット');
  });

  it('減点があると「土台はあるが主犯で下がる」形にする', () => {
    const factors: QualityFactor[] = [
      { label: 'ヒザ〜腰のサイズ', delta: 40 },
      { label: '短周期の風波', delta: -20 },
      { label: '下げ潮（好条件）', delta: 20 },
    ];
    const s = summarizeQualityFactors(factors);
    expect(s).toContain('ヒザ〜腰のサイズ'); // 最大の加点が土台として入る
    expect(s).toContain('短周期の風波');     // 最大の減点が主犯として入る
  });

  it('減点合計が-30以下なら「大きく」を含む', () => {
    const factors: QualityFactor[] = [
      { label: '腰〜腹のサイズ', delta: 60 },
      { label: '短周期の風波', delta: -20 },
      { label: '風波主体', delta: -20 },
    ];
    expect(summarizeQualityFactors(factors)).toContain('大きく');
  });

  it('減点なしなら good 系のポジティブな文にする', () => {
    const factors: QualityFactor[] = [
      { label: '腹〜胸のサイズ', delta: 80 },
      { label: 'オフショア（面が整う）', delta: 20 },
    ];
    const s = summarizeQualityFactors(factors);
    expect(s).toContain('good');
    expect(s).not.toContain('下がって');
  });
});
