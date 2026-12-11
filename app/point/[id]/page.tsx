'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { ArrowUp, ArrowLeft, Clock } from 'lucide-react';
import Link from 'next/link';
import Header from '@/components/header';
import TideChart from '@/components/tide-chart';
import ForecastChart from '@/components/forecast-chart';
import HourlyForecastTable from '@/components/hourly-forecast-table';
import ScoreFlow from '@/components/score-flow';
import { SizeIcon } from '@/components/size-icon';
import { ScoreRing, scoreTone, scoreVerdict } from '@/components/score';
import { convertWindDirection } from '@/lib/converters';
import { summarizeQualityFactors, DIRS } from '@/lib/wave-calculations';
import FavoriteButton from '@/components/favorites/favorite-button';
import LockedOverlay from '@/components/favorites/locked-overlay';
import { useFavoriteState } from '@/hooks/use-favorite-state';
import { useDailyViewMeter } from '@/hooks/use-daily-view-meter';
import { useForecast } from '@/context/forecast-context';
import type { SurfPointDetail, QualityFactor } from '@/lib/types';

const CHART_STEP_HOURS = 3;
const CHART_POINTS = 16; // 3時間刻みで48時間先まで

function dirToDeg(dir: string): number {
  const index = DIRS.indexOf(dir as typeof DIRS[number]);
  return index === -1 ? 0 : index * 22.5;
}

// 風がビーチに対してどう吹いているかを、言葉とその意味で返す
function describeWind(point: SurfPointDetail): { label: string; hint: string } {
  const bi = DIRS.indexOf(point.beachFacing as typeof DIRS[number]);
  const wi = DIRS.indexOf(point.windDirection as typeof DIRS[number]);
  if (bi === -1 || wi === -1) return { label: '—', hint: '風向きのデータがありません' };
  let diff = Math.abs(bi - wi);
  if (diff > 8) diff = 16 - diff;
  const speed = point.windSpeed ?? 0;
  if (speed < 1.5) return { label: 'ほぼ無風', hint: '波の面がなめらかになりやすい' };
  if (diff >= 6) return { label: speed > 5 ? '強いオフショア' : 'オフショア', hint: '岸から海へ吹く風。波の面が整う' };
  if (diff <= 2) {
    if (speed <= 3) return { label: '弱いオンショア', hint: '海から岸へ吹く風。弱いので影響は小さい' };
    return { label: speed > 5 ? '強いオンショア' : 'オンショア', hint: '海から岸へ吹く風。波の面が荒れやすい' };
  }
  return { label: 'サイドの風', hint: '横から吹く風。強いと面が乱れる' };
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 mt-8 text-sm font-bold text-ink">{children}</h2>;
}

function Stat({ label, value, sub, hint }: { label: string; value: string; sub?: string; hint: string }) {
  return (
    <div className="border-b border-line py-3 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0">
      <dt className="text-[11px] font-bold text-mute">{label}</dt>
      <dd className="mt-0.5 text-[17px] font-bold text-ink">
        {value}{sub && <span className="ml-1.5 text-xs font-normal text-mute">{sub}</span>}
      </dd>
      <dd className="mt-0.5 text-[11.5px] leading-snug text-mute">{hint}</dd>
    </div>
  );
}

function ScoreBreakdown({ factors, score }: { factors: QualityFactor[]; score: number }) {
  if (factors.length === 0) return null;
  const maxAbs = Math.max(1, ...factors.map(f => Math.abs(f.delta)));

  return (
    <section className="panel p-4" aria-labelledby="breakdown-title">
      <h2 id="breakdown-title" className="text-sm font-bold text-ink">なぜ {score}点？</h2>
      <p className="mb-3 mt-1 text-[13.5px] leading-relaxed text-ink">{summarizeQualityFactors(factors)}</p>
      <ul className="flex flex-col gap-2">
        {factors.map(f => {
          const positive = f.delta > 0;
          const negative = f.delta < 0;
          const width = `${(Math.abs(f.delta) / maxAbs) * 50}%`; // 中央から片側最大50%
          return (
            <li key={f.label} className="grid grid-cols-[minmax(0,44%)_1fr_3rem] items-center gap-3">
              <span className="text-[12.5px] leading-snug text-ink">{f.label}</span>
              <div className="relative h-2 bg-paper" aria-hidden="true">
                <span className="absolute inset-y-0 left-1/2 w-px bg-ink" />
                {(positive || negative) && (
                  <span
                    className="absolute inset-y-0"
                    style={positive ? { left: '50%', width, background: 'var(--teal)' } : { right: '50%', width, background: 'var(--sun)' }}
                  />
                )}
              </div>
              <span className={`text-right text-[13px] font-bold tabular-nums ${positive ? 'text-teal' : negative ? 'text-sun-deep' : 'text-mute'}`}>
                {positive ? '+' : ''}{f.delta}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[11px] text-mute">プラスは加点、マイナスは減点。合計が点数になります（0〜100点の範囲）。</p>
    </section>
  );
}

function CompassCard({ label, dir, deg, color }: { label: string; dir: string; deg: number; color: string }) {
  return (
    <div className="panel flex items-center justify-between p-4">
      <div>
        <p className="mb-1 whitespace-nowrap text-[11px] font-bold text-mute">{label}</p>
        <p className="text-[15px] font-bold text-ink">{convertWindDirection(dir)}</p>
      </div>
      <div className="relative h-11 w-11" aria-hidden="true">
        <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full">
          <circle cx="22" cy="22" r="20" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
          <line x1="22" y1="4" x2="22" y2="40" stroke="var(--line)" strokeWidth="0.8" />
          <line x1="4" y1="22" x2="40" y2="22" stroke="var(--line)" strokeWidth="0.8" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <ArrowUp size={18} style={{ transform: `rotate(${deg}deg)`, color }} />
        </div>
      </div>
    </div>
  );
}

function buildChartData(point: SurfPointDetail) {
  const nextHourMs = Math.ceil(Date.now() / 3_600_000) * 3_600_000;
  // 過去データにはフォールバックしない（下の3時間ごとの表と表示範囲を合わせる）
  return point.hourly
    .filter(h => h?.time && new Date(h.time).getTime() >= nextHourMs)
    .filter(h => new Date(h.time).getHours() % CHART_STEP_HOURS === 0)
    .slice(0, CHART_POINTS)
    .map((h, i) => ({
      id: `${point.id}-h-${i}`,
      time: new Date(h.time).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }),
      heightValue: h.waveHeight || 0,
      score: h.score ?? 0,
    }));
}

export default function PointDetail() {
  const params = useParams();
  const id = params?.id as string;
  const { allBeachesData, isLoading, lastUpdated } = useForecast();
  // ★お気に入り状態（有料の特典）
  const fav = useFavoriteState(id ?? '');
  // 無料の「1日3スポット」閲覧メーター（詳細のロック制御）
  const viewMeter = useDailyViewMeter(id ?? '');

  const target = useMemo(() => allBeachesData.find(d => d.id === id) ?? null, [allBeachesData, id]);
  const chartData = useMemo(() => (target ? buildChartData(target) : []), [target]);

  const lastUpdatedLabel = useMemo(() => {
    if (!lastUpdated) return '-';
    const diffMin = Math.floor((Date.now() - lastUpdated.getTime()) / 60000);
    if (diffMin < 1) return 'たった今';
    if (diffMin < 60) return `${diffMin}分前`;
    return `${Math.floor(diffMin / 60)}時間前`;
  }, [lastUpdated]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper" role="status" aria-label="読み込み中">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-line border-t-sun" />
      </div>
    );
  }

  if (!target) {
    return (
      <div className="min-h-screen bg-paper">
        <Header />
        <div className="mx-auto max-w-lg px-6 py-24 text-center">
          <p className="mb-2 text-lg font-bold text-ink">スポットが見つかりません</p>
          <p className="mb-8 text-sm text-mute">お探しのスポットは登録されていません。</p>
          <Link href="/" className="btn-dark gap-2">
            <ArrowLeft size={14} aria-hidden="true" /> 一覧に戻る
          </Link>
        </div>
      </div>
    );
  }

  const score = target.score ?? 0;
  const [prefecture, ...spotParts] = target.beach.split(/\s+/);
  const spotName = spotParts.join(' ') || target.beach;
  const wind = describeWind(target);

  return (
    <main className="min-h-screen bg-paper pb-20">
      <Header />

      <div className="mx-auto max-w-2xl px-4 py-5 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-md pr-3 text-sm font-bold text-ink hover:text-teal">
            <ArrowLeft size={18} aria-hidden="true" /> 一覧に戻る
          </Link>
          <FavoriteButton spotId={id} fav={fav} />
        </div>

        {/* ── 今の結論 ── */}
        <section className="panel overflow-hidden" aria-labelledby="spot-title">
          <div className="stripes" aria-hidden="true" />
          {target.imageUrl && (
            <img src={target.imageUrl} alt="" className="h-36 w-full border-b-2 border-ink object-cover sm:h-44" />
          )}
          <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 p-4 sm:p-5">
            <div className="min-w-0">
              <p className="eyebrow">{prefecture}</p>
              <h1 id="spot-title" className="break-words text-[28px] font-bold leading-tight text-ink sm:text-[34px]">{spotName}</h1>
              <p className="mt-1 text-[17px] font-bold" style={{ color: scoreTone(score).text }}>{scoreVerdict(score)}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-mute">{target.conditionSummary}</p>
            </div>
            <ScoreRing score={score} size={104} />

            <div className="col-span-2 flex items-center gap-4 border-t border-line pt-3">
              <SizeIcon heightMeters={target.heightMeters} label={target.height} size={92} />
              <div>
                <p className="eyebrow">波のサイズ</p>
                <p className="text-[22px] font-bold leading-tight text-ink">{target.height}</p>
                <p className="text-[12.5px] text-mute">およそ {target.heightMeters?.toFixed(1) ?? '—'} m</p>
              </div>
            </div>

            <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-mute">
              <span className="inline-flex items-center gap-1"><Clock size={11} aria-hidden="true" />{lastUpdatedLabel}更新</span>
              {target.isBestSwell && (
                <span className="rounded-sm bg-sun px-2 py-0.5 text-[11px] font-bold text-card">ベストうねり</span>
              )}
            </div>
          </div>
        </section>

        <div className="mt-4">
          <LockedOverlay spotId={id} meter={viewMeter}>
            <div className="flex flex-col gap-4">
              <ScoreFlow hourly={target.hourly} />
              {target.qualityFactors && <ScoreBreakdown factors={target.qualityFactors} score={score} />}
            </div>

            <SectionTitle>くわしい数値</SectionTitle>
            <dl className="panel grid grid-cols-1 gap-x-6 px-4 sm:grid-cols-2">
              <Stat label="風" value={wind.label} sub={`${convertWindDirection(target.windDirection)} ${target.windSpeed?.toFixed(1) ?? '—'} m/s`} hint={wind.hint} />
              <Stat label="周期" value={`${target.period?.toFixed(1) ?? '—'} 秒`} hint="波と波の間隔。長いほど力のある波" />
              <Stat label="潮" value={target.tidePhaseLabel ?? '—'} hint="潮の満ち引き。ポイントごとに合う潮が違う" />
              <Stat label="沖の波の高さ" value={`${target.rawSwellHeight?.toFixed(1) ?? '—'} m`} hint="岸に届く前の高さ。向きや地形で岸では変わる" />
              <Stat label="うねりの向き" value={convertWindDirection(target.waveDirectionStr)} hint="波がやって来る方角" />
              <Stat label="水温" value={target.temperature !== null ? `${target.temperature.toFixed(1)} ℃` : '—'} hint="ウェットスーツ選びの目安" />
            </dl>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <CompassCard label="うねりが進む向き" dir={target.waveDirectionStr} deg={target.waveDirectionDeg + 180} color="var(--teal)" />
              <CompassCard label="岸の向き" dir={target.beachFacing || 'N'} deg={dirToDeg(target.beachFacing || 'N')} color="var(--ink)" />
            </div>

            <SectionTitle>潮の高さ（24時間）</SectionTitle>
            <div className="panel h-[200px] p-4">
              <TideChart
                data={target.hourly.slice(0, 24).map(h => ({
                  time: new Date(h.time).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', hour12: false }),
                  height: h.tide || 0,
                }))}
              />
            </div>

            <SectionTitle>波の高さ（48時間）</SectionTitle>
            <div className="panel h-[200px] p-4">
              {chartData.length > 0 && <ForecastChart data={chartData} />}
            </div>

            <SectionTitle>週間予報（3時間ごと）</SectionTitle>
            <HourlyForecastTable
              hourly={target.hourly}
              weatherCodes={Object.fromEntries(target.daily.map(d => [d.time, d.weatherCode]))}
            />
          </LockedOverlay>
        </div>
      </div>
    </main>
  );
}
