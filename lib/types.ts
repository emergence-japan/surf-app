// Shared TypeScript type definitions for the Surf Forecast App
import type { BreakProfile } from './surf-points';

export type QualityLevel = 'S' | 'A' | 'B' | 'C' | 'D';

export type BoardType = 'short' | 'long';

// 評価（Quality）の内訳要因。なぜその評価になったかをUIで説明するために使う。
// delta は100点スケールの点数。正なら加点、負なら減点。0 は中立（影響なし）。
export interface QualityFactor {
    label: string;  // 例: '腰〜腹のサイズ' / '短周期の風波' / '満潮（ワイド気味）'
    delta: number;  // 点数への寄与（+60, -20, 0 など）
}

// Basic surf point summary (used in list view)
export interface SurfPointSummary {
    id: string;
    beach: string;
    height: string; // e.g. "hip - chest"
    heightValue: number;
    period?: number;
    windSpeed?: number;
    windDirection: string;
    temperature: number | null; // 水温 [℃]。データ欠損時は null（不明）
    quality: QualityLevel;
    score?: number; // 0〜100 のコンディション点数（旧キャッシュには無い。表示時に再計算される）
}

// Hourly forecast data
export interface HourlyForecastData {
    time: string;
    waveHeight: number;
    rawWaveHeight?: number;
    waveLabel: string;
    waveRange: string;
    period: number;
    windSpeed: number;
    windDir: string;
    windDirDeg?: number; // 風向の生の度数（点数計算用。旧キャッシュには無い）
    quality: QualityLevel;
    score?: number;
    tide?: number;
    // スウェル分離データ
    swellHeight?: number;       // グラウンドスウェル有効波高 [m]
    windWaveHeight?: number;    // 風波有効波高 [m]
    isSwellDominant?: boolean;  // スウェルが風波より支配的か
    isBestSwell?: boolean;
    tideScoreEffect?: number;
}

// Daily forecast data
export interface DailyForecastData {
    time: string;
    waveHeight: number;
    rawWaveHeight: number;
    waveLabel: string;
    windSpeedMax: number;
    windDir: string;
    temperatureMax: number | null; // 水温 [℃]。データ欠損時は null（不明）
    temperatureMin: number | null;
    weatherCode: number;
    quality: QualityLevel;
    score?: number;
    windDirDeg?: number;
    // ボード切替時のクライアント側再計算に必要（旧キャッシュには無いため optional）
    period?: number;       // 代表時刻の周期 [s]
    isBestSwell?: boolean; // 代表時刻のうねりが適しているか
    representativeTime?: string; // 評価に使った時刻（JST オフセット付き）
    windSpeed?: number;          // 評価に使った時刻の風速 [m/s]
    isSwellDominant?: boolean;
    tideScoreEffect?: number;
}

// Detailed surf point data (used in detail view)
export interface SurfPointDetail extends SurfPointSummary {
    heightMeters: number;
    heightRange: string;
    rawSwellHeight: number | null; // 沖合の生波高 [m]。データ欠損時は null（不明）
    waveDirectionStr: string;
    waveDirectionDeg: number;
    windDirectionDeg?: number; // 風向の生の度数（点数計算用。旧キャッシュには無い）
    isBestSwell: boolean;
    beachFacing: string;
    breakProfile?: BreakProfile;
    qualityFactors?: QualityFactor[]; // 現在の評価の内訳（なぜこの評価か）
    tideScoreEffect?: number;
    tidePhaseLabel?: string;
    imageUrl?: string;                // ヒーロー写真URL（未指定ならデフォルト）
    visibility?: number;
    cloudCover?: number;
    conditionSummary: string;
    hourly: HourlyForecastData[];
    daily: DailyForecastData[];
    // スウェル分離データ
    swellHeight?: number;       // グラウンドスウェル有効波高 [m]
    swellDirStr?: string;       // スウェル方向
    swellPeriod?: number;       // スウェル周期 [s]
    windWaveHeight?: number;    // 風波有効波高 [m]
    isSwellDominant?: boolean;  // スウェルが風波より支配的か
}

// Tide chart data point
export interface TideDataPoint {
    time: string;
    height: number;
}

// API: forecast レスポンスの 1 スポット分エンベロープ
export type SpotFetchStatus = 'fresh' | 'stale' | 'error';

export interface SpotForecastEnvelope {
    id: string;
    name: string;
    status: SpotFetchStatus;
    fetchedAt: number | null;  // epoch ms（error 時は null）
    data: SurfPointDetail | null;
    error?: string;
}

export interface ForecastApiResponse {
    spots: SpotForecastEnvelope[];
    meta: {
        total: number;
        fresh: number;
        stale: number;
        error: number;
        servedAt: number; // epoch ms
    };
}
