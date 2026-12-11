'use client';

import { scoreTone } from '@/components/score';

interface ForecastChartProps {
  data: Array<{
    id: string;
    time: string;
    heightValue: number;
    score: number;
  }>;
}

// Y軸目盛り（メートル）
const Y_TICKS = [0, 0.5, 1, 1.5, 2];
const Y_MAX = 2; // 絶対スケールの上限

// 棒の高さ = 波の高さ、棒の色 = その時間の点数帯
export default function ForecastChart({ data }: ForecastChartProps) {
  if (!data.length) return null;

  // 絶対スケール（波高がY_MAXを超える場合は動的に拡張）
  const observedMax = Math.max(...data.map(d => d.heightValue));
  const ceilMax = observedMax > Y_MAX ? Math.ceil(observedMax * 2) / 2 : Y_MAX;
  const ticks = Y_TICKS.map(t => (t / Y_MAX) * ceilMax);

  return (
    <div className="flex h-full w-full">
      <div className="flex flex-col justify-between pb-5 pr-2">
        {ticks.slice().reverse().map(t => (
          <span key={t} className="text-[10px] leading-none tabular-nums text-mute">{t}m</span>
        ))}
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-5">
          {ticks.map(t => (
            <div key={t} className="h-0 border-t border-dashed border-line" />
          ))}
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 items-end gap-[3px]">
          {data.map(item => {
            const pct = Math.min(100, (item.heightValue / ceilMax) * 100);
            return (
              <div key={item.id} className="flex h-full flex-1 flex-col items-center justify-end">
                <div className="w-full" style={{ height: `${Math.max(pct, 2)}%`, background: scoreTone(item.score).bar }} />
              </div>
            );
          })}
        </div>

        {/* 3時間刻みなので偶数番目のみ表示。末尾2コマはラベル中央が枠外に出るので省略 */}
        <div className="flex h-5 items-center gap-[3px]">
          {data.map((item, i) => (
            <div key={item.id} className="flex-1 text-center">
              {i % 2 === 0 && i <= data.length - 3 && <span className="text-[10px] tabular-nums text-mute">{item.time}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
