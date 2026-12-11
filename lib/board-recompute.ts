import type { BoardType, SurfPointDetail, HourlyForecastData, DailyForecastData } from './types';
import { getWaveBaseScore } from './wave-calculations';
import { calculateSurfScore } from './surf-score';
import { selectDailyRepresentative } from './daily-forecast';

interface RecomputeContext {
  beachFacing: string;
  isBestSwell: boolean;
  tideScoreEffect?: number;
  tidePhaseLabel?: string;
  breakProfile?: SurfPointDetail['breakProfile'];
}

interface RecomputeConditions {
  effectiveHeight: number;
  windDir: string;
  windDirDeg?: number;
  windSpeed: number;
  period: number;
  isSwellDominant: boolean | undefined;
}

export function recomputeQualityForBoard(
  conditions: RecomputeConditions,
  ctx: RecomputeContext,
  boardType: BoardType
) {
  const base = getWaveBaseScore(conditions.effectiveHeight, boardType);
  const rated = calculateSurfScore({
    ...conditions,
    beachFacing: ctx.beachFacing,
    isBestSwell: ctx.isBestSwell,
    tideScoreEffect: ctx.tideScoreEffect,
    tidePhaseLabel: ctx.tidePhaseLabel,
    breakProfile: ctx.breakProfile,
    boardType,
  });
  return { quality: rated.quality, score: rated.score, factors: rated.factors, label: base.label, range: base.range };
}

// 詳細データ全体をボード切替後の値で書き換える
export function applyBoardType(point: SurfPointDetail, boardType: BoardType): SurfPointDetail {
  const ctx = { beachFacing: point.beachFacing, isBestSwell: point.isBestSwell, tideScoreEffect: point.tideScoreEffect, breakProfile: point.breakProfile };
  const cur = recomputeQualityForBoard(
    {
      effectiveHeight: point.heightMeters,
      windDir: point.windDirection,
      windDirDeg: point.windDirectionDeg,
      windSpeed: point.windSpeed ?? 0,
      period: point.period ?? 0,
      isSwellDominant: point.isSwellDominant,
    },
    { ...ctx, tidePhaseLabel: point.tidePhaseLabel },
    boardType
  );

  const hourly: HourlyForecastData[] = point.hourly.map(h => {
    const r = recomputeQualityForBoard(
      {
        effectiveHeight: h.waveHeight,
        windDir: h.windDir,
        windDirDeg: h.windDirDeg,
        windSpeed: h.windSpeed,
        period: h.period,
        isSwellDominant: h.isSwellDominant,
      },
      { ...ctx, isBestSwell: h.isBestSwell ?? false, tideScoreEffect: h.tideScoreEffect },
      boardType
    );
    return { ...h, quality: r.quality, score: r.score, waveLabel: r.label, waveRange: r.range };
  });

  // 週間予報も再計算する。isBestSwell は日ごとの値を使う（current の値ではない）。
  // 旧キャッシュには period / isBestSwell が無いため、欠損時は
  // period=0（周期ペナルティなし）・isBestSwell=false で安全側に倒す。
  const daily: DailyForecastData[] = point.daily.map(d => {
    const best = selectDailyRepresentative(hourly.filter(h => h.time.startsWith(`${d.time}T`)));
    if (best) {
      return {
        ...d,
        waveHeight: best.waveHeight,
        rawWaveHeight: best.rawWaveHeight ?? d.rawWaveHeight,
        waveLabel: best.waveLabel,
        windSpeed: best.windSpeed,
        windDir: best.windDir,
        windDirDeg: best.windDirDeg,
        quality: best.quality,
        score: best.score,
        period: best.period,
        isBestSwell: best.isBestSwell,
        isSwellDominant: best.isSwellDominant,
        tideScoreEffect: best.tideScoreEffect,
        representativeTime: best.time,
      };
    }
    const r = recomputeQualityForBoard(
      {
        effectiveHeight: d.waveHeight,
        windDir: d.windDir,
        windDirDeg: d.windDirDeg,
        windSpeed: d.windSpeed ?? d.windSpeedMax,
        period: d.period ?? 0,
        isSwellDominant: d.isSwellDominant,
      },
      { ...ctx, isBestSwell: d.isBestSwell ?? false, tideScoreEffect: d.tideScoreEffect },
      boardType
    );
    return { ...d, quality: r.quality, score: r.score, waveLabel: r.label };
  });

  return {
    ...point,
    quality: cur.quality,
    score: cur.score,
    qualityFactors: cur.factors,
    height: cur.label,
    heightRange: cur.range,
    hourly,
    daily,
  };
}
