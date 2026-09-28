import type { BoardType, SurfPointDetail, HourlyForecastData, DailyForecastData } from './types';
import { getWaveBaseScore, calculateQuality, explainQuality, getWindEffect } from './wave-calculations';
import { selectDailyRepresentative } from './daily-forecast';

interface RecomputeContext {
  beachFacing: string;
  isBestSwell: boolean;
  tideScoreEffect?: number;
  breakProfile?: SurfPointDetail['breakProfile'];
}

export function recomputeQualityForBoard(
  effectiveHeight: number,
  windDirStr: string,
  windSpeed: number,
  period: number,
  isSwellDominant: boolean | undefined,
  ctx: RecomputeContext,
  boardType: BoardType
) {
  const base = getWaveBaseScore(effectiveHeight, boardType);
  const windEffect = getWindEffect(ctx.beachFacing, windDirStr, windSpeed);
  const quality = calculateQuality(
    base.score,
    windEffect,
    ctx.isBestSwell,
    effectiveHeight,
    period,
    isSwellDominant,
    ctx.tideScoreEffect,
    boardType,
    ctx.breakProfile
  );
  return { quality, label: base.label, range: base.range };
}

// 詳細データ全体をボード切替後の値で書き換える
export function applyBoardType(point: SurfPointDetail, boardType: BoardType): SurfPointDetail {
  const ctx = { beachFacing: point.beachFacing, isBestSwell: point.isBestSwell, tideScoreEffect: point.tideScoreEffect, breakProfile: point.breakProfile };
  const cur = recomputeQualityForBoard(
    point.heightMeters,
    point.windDirection,
    point.windSpeed ?? 0,
    point.period ?? 0,
    point.isSwellDominant,
    ctx,
    boardType
  );

  const hourly: HourlyForecastData[] = point.hourly.map(h => {
    const r = recomputeQualityForBoard(
      h.waveHeight,
      h.windDir,
      h.windSpeed,
      h.period,
      h.isSwellDominant,
      { ...ctx, isBestSwell: h.isBestSwell ?? false, tideScoreEffect: h.tideScoreEffect },
      boardType
    );
    return { ...h, quality: r.quality, waveLabel: r.label, waveRange: r.range };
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
        quality: best.quality,
        period: best.period,
        isBestSwell: best.isBestSwell,
        isSwellDominant: best.isSwellDominant,
        tideScoreEffect: best.tideScoreEffect,
        representativeTime: best.time,
      };
    }
    const r = recomputeQualityForBoard(
      d.waveHeight,
      d.windDir,
      d.windSpeed ?? d.windSpeedMax,
      d.period ?? 0,
      d.isSwellDominant,
      { ...ctx, isBestSwell: d.isBestSwell ?? false, tideScoreEffect: d.tideScoreEffect },
      boardType
    );
    return { ...d, quality: r.quality, waveLabel: r.label };
  });

  return {
    ...point,
    quality: cur.quality,
    qualityFactors: explainQuality(
      getWaveBaseScore(point.heightMeters, boardType).score,
      getWindEffect(point.beachFacing, point.windDirection, point.windSpeed ?? 0),
      point.isBestSwell,
      point.heightMeters,
      point.period ?? 0,
      point.isSwellDominant,
      point.tideScoreEffect,
      boardType,
      point.breakProfile,
      point.tidePhaseLabel
    ),
    height: cur.label,
    heightRange: cur.range,
    hourly,
    daily,
  };
}
