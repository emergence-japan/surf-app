// 波のサイズを「人の横に立つ波」で見せるアイコン。
// 点線は波のてっぺんが体のどこに来るかを示す（ヒザ・腰・胸・頭…）。

// getWaveBaseScore のサイズ区分と同じ境界 [m] と、身長に対する波の高さの割合
const LEVELS: ReadonlyArray<{ below: number; ratio: number }> = [
  { below: 0.2, ratio: 0.06 }, // フラット
  { below: 0.5, ratio: 0.22 }, // スネ〜ヒザ
  { below: 0.8, ratio: 0.4 },  // ヒザ〜腰
  { below: 1.2, ratio: 0.56 }, // 腰〜腹
  { below: 1.6, ratio: 0.68 }, // 腹〜胸
  { below: 2.0, ratio: 0.8 },  // 胸〜肩
  { below: 2.5, ratio: 0.94 }, // 肩〜頭
  { below: Infinity, ratio: 1.25 }, // 頭オーバー
];

const VIEW_W = 56;
const VIEW_H = 48;
const GROUND_Y = 46;
const BODY_HEIGHT = 34;
const WAVE_X = 22;
const WAVE_W = 32;

// 単位正方形（左下が岸側の水面、上が波頭）で描いた砕ける波の輪郭
const WAVE_SHAPE: ReadonlyArray<readonly [string, ReadonlyArray<readonly [number, number]>]> = [
  ['M', [[0, 1]]],
  ['C', [[0.25, 1], [0.4, 0.15], [0.62, 0.02]]],
  ['C', [[0.8, -0.08], [0.98, 0.1], [0.9, 0.32]]],
  ['C', [[0.86, 0.2], [0.76, 0.18], [0.7, 0.28]]],
  ['C', [[0.6, 0.45], [0.72, 0.82], [1, 1]]],
];

function wavePath(waveHeight: number): string {
  const top = GROUND_Y - waveHeight;
  const segments = WAVE_SHAPE.map(([cmd, pts]) =>
    cmd + pts.map(([u, v]) => `${(WAVE_X + u * WAVE_W).toFixed(1)},${(top + v * waveHeight).toFixed(1)}`).join(' '));
  return `${segments.join(' ')} Z`;
}

interface Props {
  heightMeters: number | null | undefined;
  label: string;   // 'ヒザ〜腰' など（読み上げ用）
  size?: number;   // 表示幅 [px]
}

export function SizeIcon({ heightMeters, label, size = 44 }: Props) {
  const h = heightMeters ?? 0;
  const level = LEVELS.find(l => h < l.below) ?? LEVELS[LEVELS.length - 1];
  const waveHeight = level.ratio * BODY_HEIGHT;
  const top = GROUND_Y - waveHeight;

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      width={size}
      height={Math.round((size * VIEW_H) / VIEW_W)}
      role="img"
      aria-label={`波のサイズ ${label}`}
      className="shrink-0"
    >
      <g fill="var(--ink)">
        <circle cx="12" cy="15.5" r="3.5" />
        <rect x="8.5" y="20" width="7" height="14" rx="3.5" />
        <rect x="8.8" y="31" width="2.8" height="15" rx="1.4" />
        <rect x="12.4" y="31" width="2.8" height="15" rx="1.4" />
      </g>
      <path d={wavePath(waveHeight)} fill="var(--teal)" />
      <line x1="4" x2="24" y1={top} y2={top} stroke="var(--teal)" strokeWidth="1.2" strokeDasharray="2 2" />
      <line x1="2" x2="54" y1={GROUND_Y + 0.6} y2={GROUND_Y + 0.6} stroke="var(--line)" strokeWidth="1.2" />
    </svg>
  );
}
