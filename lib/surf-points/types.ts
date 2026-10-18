import type { TidePreference, TideStationKey } from '../tide-predictor';

export interface Obstacle {
  type: 'island' | 'islet' | 'reef';
  bearing: number;       // スポットからの方位（度）
  distanceKm: number;    // スポットからの距離（km）
  name?: string;
}

export interface BayGeometry {
  type: 'open' | 'semi-enclosed' | 'enclosed';
  openingAngle: number;      // 湾口の開き角度（度）: 360=完全オープン, 60=深い湾
  openingDir: number;        // 湾口の向き（度、0=北）
  openingDirStr: string;     // 湾口の向き（16方位）
  diffractionFactor: number; // 回折係数 0.0〜1.0（岬の影でも波が回り込む度合い）
  convergenceFactor: number; // 収束係数（>1.0=湾奥に波が集まる、<1.0=分散）
  headlands: Array<{
    bearing: number;
    distanceKm: number;
    name?: string;
  }>;
  obstacles?: Obstacle[];    // 沖の島・岩礁（スウェルを部分的に遮蔽）
}

export interface BreakProfile {
  bottom: 'shallow_sand' | 'sand' | 'deep_sand' | 'reef' | 'river_mouth';
  exposure: 'sheltered_bay' | 'semi_open' | 'open_ocean';
  dumperRisk: 'low' | 'medium' | 'high';
  mellowBias: 'low' | 'medium' | 'high';
  idealPeriodMin?: number;
  shortPeriodPenalty?: number;
  windWavePenalty?: number;
  shortPeriodHeightFactor?: number;
}

export interface SurfPoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
  // 波予報（marine API）だけを取得する沖合座標。沿岸格子が湾内・陸地混じりで
  // 値が歪むスポット用。未指定なら lat/lon を使う。風はビーチの座標のまま。
  offshoreLat?: number;
  offshoreLon?: number;
  bestSwell?: string;
  note?: string;
  beachFacing: string;
  tideStation: TideStationKey;
  tidePreference?: TidePreference;
  breakProfile?: BreakProfile;
  imageUrl?: string;         // ヒーロー写真。未指定ならデフォルト画像にフォールバック
  bayGeometry?: BayGeometry; // fetch-coastal-geometry.ts で自動取得・確認済みの値
}
