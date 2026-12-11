import { describe, expect, it } from 'vitest';
import { surfPoints } from '@/lib/surf-points';

describe('surf point calibration', () => {
  it('国府の浜は短周期のうねりを過小評価しないよう実測で補正する', () => {
    const kounominato = surfPoints.find(point => point.id === 'point-6');

    expect(kounominato?.breakProfile?.shortPeriodHeightFactor).toBe(1.2);
  });

  it('市後浜はドン深でダンパーになりやすい外洋ビーチとして扱う', () => {
    const ichigohama = surfPoints.find(point => point.id === 'point-20');

    expect(ichigohama?.breakProfile).toEqual({
      bottom: 'deep_sand',
      exposure: 'open_ocean',
      dumperRisk: 'high',
      mellowBias: 'low',
      idealPeriodMin: 8,
      shortPeriodPenalty: 1,
      windWavePenalty: 1,
    });
  });

  it('磯ノ浦は湾内格子での二重減衰を避けるため紀伊水道北部の沖合で波を取得する', () => {
    const isonoura = surfPoints.find(point => point.id === 'point-7');

    expect(isonoura?.offshoreLat).toBe(34.125);
    expect(isonoura?.offshoreLon).toBe(134.96);
  });
});

describe('offshore sampling', () => {
  it('仁淀川河口は陸混じりの粗い格子を避けるため真南の外洋セルで波を取得する', () => {
    const niyodo = surfPoints.find(point => point.id === 'point-26');

    expect(niyodo?.offshoreLat).toBe(33.36);
    expect(niyodo?.offshoreLon).toBe(133.481);
  });
});
