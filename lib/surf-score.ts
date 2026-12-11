import type { BoardType, QualityLevel, QualityFactor } from './types';
import type { BreakProfile } from './surf-points';
import { DIRS, getWaveBaseScore, type Dir } from './wave-calculations';

/**
 * 100点満点のコンディション評価。
 *
 * 旧実装（整数スコア→S〜D）は、風速 5.0→5.1 m/s や風向が16方位の境目をまたぐだけで
 * 1ランク変わる段差があった。ここでは同じ考え方（サイズを土台に、風・周期・潮・
 * うねり方向で加減点し、小さい波は上限を掛ける）を、区分線形の連続関数で計算する。
 * 旧スコアの1点 = 20点に対応させてあり、80/60/40/20 が S/A/B/C の境目になる。
 */

export interface SurfScoreInput {
  effectiveHeight: number;       // 砕波補正後の体感波高 [m]
  period: number;                // 支配的な周期 [s]。0 は不明
  windSpeed: number;             // [m/s]
  windDir: string;               // 16方位（windDirDeg が無いときに使う）
  windDirDeg?: number | null;    // 風向の生の度数（あれば優先）
  beachFacing: string;           // ビーチが向く方位（16方位）
  isBestSwell: boolean;
  isSwellDominant?: boolean;
  tideScoreEffect?: number;      // 潮汐フェーズ補正（旧スコア単位: ±1 = ±20点）
  tidePhaseLabel?: string;       // 表示用（'満潮' など）
  boardType?: BoardType;
  breakProfile?: BreakProfile;
}

export interface SurfScoreResult {
  score: number;                 // 0〜100 の整数
  quality: QualityLevel;
  factors: QualityFactor[];      // 内訳。delta は点数（100点スケール）
}

type Curve = ReadonlyArray<readonly [number, number]>;

const POINTS_PER_STEP = 20; // 旧スコア1点ぶん
const FLAT_HEIGHT = 0.2;

// サイズの土台点（最大80）。残り20点は風・潮・うねり方向の好条件で積む。
const SIZE_CURVE: Record<BoardType, Curve> = {
  short: [[0, 0], [0.2, 5], [0.35, 20], [0.65, 40], [1.0, 60], [1.3, 80], [1.5, 80], [1.8, 60], [2.25, 40], [3.0, 20], [4.5, 10]],
  long: [[0, 0], [0.2, 5], [0.35, 40], [0.55, 75], [0.65, 80], [1.0, 80], [1.4, 60], [1.8, 40], [2.25, 20], [3.0, 5]],
};

// 小さい波はどれだけ条件が良くても点数に上限がある
const HEIGHT_CAP_CURVE: Record<BoardType, Curve> = {
  short: [[0, 0], [0.2, 12], [0.5, 40], [0.8, 60], [1.0, 80], [1.2, 100]],
  long: [[0, 0], [0.2, 15], [0.3, 40], [0.5, 60], [0.8, 80], [1.0, 100]],
};

// 風速 [m/s] → 減点。オンショアほど弱い風から面が荒れる。
const ONSHORE_PENALTY: Curve = [[3, 0], [4.5, -20], [6.5, -40], [9, -60], [13, -70]];
const SIDESHORE_PENALTY: Curve = [[5, 0], [7, -20], [9, -40], [13, -50]];
const OFFSHORE_PENALTY: Curve = [[8, 0], [10, -20], [14, -40]];
const OFFSHORE_BONUS = 20;

// 周期 [s] → 減点。ロングは弱い波でも乗れるので閾値が緩い。
const SHORT_PERIOD_PENALTY: Record<BoardType, Curve> = {
  short: [[5, -20], [8, 0]],
  long: [[4, -20], [7, 0]],
};
const PROFILE_PERIOD_RAMP_SEC = 1.5;

function interpolate(curve: Curve, x: number): number {
  if (x <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [x1, y1] = curve[i];
    if (x <= x1) {
      const [x0, y0] = curve[i - 1];
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return curve[curve.length - 1][1];
}

// from で 0、to で 1 になる線形ランプ
function ramp(x: number, from: number, to: number): number {
  return Math.max(0, Math.min(1, (x - from) / (to - from)));
}

export function scoreToQuality(score: number): QualityLevel {
  if (score >= 80) return 'S';
  if (score >= 60) return 'A';
  if (score >= 40) return 'B';
  if (score >= 20) return 'C';
  return 'D';
}

export interface ScoreBand {
  quality: QualityLevel;
  label: string;   // 点数に添える一言
}

const SCORE_BAND_LABEL: Record<QualityLevel, string> = {
  S: '最高', A: '良い', B: '普通', C: 'いまひとつ', D: '厳しい',
};

export function getScoreBand(score: number): ScoreBand {
  const quality = scoreToQuality(score);
  return { quality, label: SCORE_BAND_LABEL[quality] };
}

// 風が吹いてくる方位とビーチの向きの角度差（0°=真オンショア、180°=真オフショア）
function windAngleFromOnshore(input: SurfScoreInput): number | null {
  const beachIdx = DIRS.indexOf(input.beachFacing as Dir);
  if (beachIdx === -1) return null;
  const windIdx = DIRS.indexOf(input.windDir as Dir);
  const windDeg = input.windDirDeg ?? (windIdx === -1 ? null : windIdx * 22.5);
  if (windDeg === null) return null;
  const diff = Math.abs((((windDeg - beachIdx * 22.5) % 360) + 360) % 360);
  return diff > 180 ? 360 - diff : diff;
}

function windFactor(input: SurfScoreInput): QualityFactor | null {
  const angle = windAngleFromOnshore(input);
  if (angle === null) return null;
  const speed = input.windSpeed;

  // 旧区分（オン 0〜45° / サイド 67.5〜112.5° / オフ 135°〜）の間を線形につなぐ
  const offshore = ramp(angle, 112.5, 135);
  const onshore = 1 - ramp(angle, 45, 67.5);
  const sideshore = 1 - onshore - offshore;

  // ほぼ無風では風向の値が当てにならないので、向きを問わず半分だけ加点する（面ツル）
  const directionConfidence = ramp(speed, 0.5, 2);
  const bonusShare = offshore * directionConfidence + 0.5 * (1 - directionConfidence);
  const bonus = OFFSHORE_BONUS * (1 - ramp(speed, 6, 8)) * bonusShare;

  const penalty = onshore * interpolate(ONSHORE_PENALTY, speed)
    + sideshore * interpolate(SIDESHORE_PENALTY, speed)
    + offshore * interpolate(OFFSHORE_PENALTY, speed);

  const delta = bonus + penalty;
  let label: string;
  if (delta > 0) label = offshore >= 0.5 ? 'オフショア（面が整う）' : '風が弱く面がきれい';
  else if (speed > 8) label = '強風で波面が荒れ';
  else if (onshore >= 0.5) label = delta > -15 ? 'やや風で乱れ' : 'オンショアで波面が荒れ';
  else label = 'サイドの風でやや乱れ';
  return { label, delta };
}

function periodFactors(input: SurfScoreInput, boardType: BoardType): QualityFactor[] {
  const { period, isSwellDominant, breakProfile } = input;
  const factors: QualityFactor[] = [];

  const shortPeriod = period > 0 ? interpolate(SHORT_PERIOD_PENALTY[boardType], period) : 0;
  const windWave = isSwellDominant === false ? -POINTS_PER_STEP : 0;
  // 短周期と風波優勢は同じ弱さの別表現なので、重ねずに大きい方だけ減点する
  if (shortPeriod < 0 || windWave < 0) {
    factors.push(shortPeriod <= windWave
      ? { label: '短周期の風波', delta: shortPeriod }
      : { label: '風波が優勢', delta: windWave });
  }

  if (breakProfile?.idealPeriodMin !== undefined && breakProfile.shortPeriodPenalty && period > 0 && period < breakProfile.idealPeriodMin) {
    const depth = ramp(breakProfile.idealPeriodMin - period, 0, PROFILE_PERIOD_RAMP_SEC);
    factors.push({ label: 'このポイントには周期が短い', delta: -POINTS_PER_STEP * breakProfile.shortPeriodPenalty * depth });
  }

  if (isSwellDominant === false && breakProfile?.windWavePenalty) {
    factors.push({ label: 'うねりが弱く風波主体', delta: -POINTS_PER_STEP * breakProfile.windWavePenalty });
  }

  return factors;
}

export function calculateSurfScore(input: SurfScoreInput): SurfScoreResult {
  const boardType = input.boardType ?? 'short';
  const height = Math.max(0, input.effectiveHeight);
  const size = interpolate(SIZE_CURVE[boardType], height);
  const cap = interpolate(HEIGHT_CAP_CURVE[boardType], height);

  const raw: QualityFactor[] = [
    { label: `${getWaveBaseScore(height, boardType).label}のサイズ`, delta: size },
  ];

  const wind = windFactor(input);
  if (wind) raw.push(wind);

  raw.push(...periodFactors(input, boardType));

  if (input.tideScoreEffect) {
    const phase = input.tidePhaseLabel ?? '潮回り';
    raw.push({
      label: input.tideScoreEffect > 0 ? `${phase}（好条件）` : `${phase}（ワイド気味）`,
      delta: POINTS_PER_STEP * input.tideScoreEffect,
    });
  }

  if (input.isBestSwell && size >= POINTS_PER_STEP) {
    raw.push({ label: 'ベストうねり', delta: POINTS_PER_STEP });
  }

  const total = raw.reduce((acc, f) => acc + f.delta, 0);
  const limit = Math.min(cap, 100);
  const score = Math.round(Math.max(0, Math.min(total, limit)));

  if (height < FLAT_HEIGHT) {
    return { score, quality: scoreToQuality(score), factors: [{ label: 'ほぼフラット', delta: 0 }] };
  }

  const factors = raw
    .map(f => ({ label: f.label, delta: Math.round(f.delta) }))
    .filter((f, i) => i === 0 || f.delta !== 0);
  // 上限・下限で切った分も内訳に出し、内訳の合計と点数が食い違わないようにする
  if (total > limit + 0.5) {
    factors.push({ label: cap < 100 ? 'サイズが小さく点数は頭打ち' : '100点が上限', delta: Math.round(limit - total) });
  } else if (total < -0.5) {
    factors.push({ label: '0点が下限', delta: Math.round(-total) });
  }

  return { score, quality: scoreToQuality(score), factors };
}
