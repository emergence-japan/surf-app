'use client';

import { useMemo, useState } from 'react';
import { Search, AlertTriangle, RefreshCw, X } from 'lucide-react';
import Header from '@/components/header';
import { RegionGroup } from '@/components/region-group';
import { TodayBest } from '@/components/today-best';
import { BestPicker } from '@/components/best-picker';
import { TourPoster } from '@/components/tour-poster';
import { useForecast } from '@/context/forecast-context';
import { useBoardType } from '@/context/board-type-context';
import { getRegion, groupByRegion } from '@/lib/regions';
import { dayLabel, forecastDays, jstDateString, pickBestForDay } from '@/lib/today-best';

const ALL_REGIONS = 'すべて';
const GOOD_SCORE = 60; // 「良い」以上

// エリアのボタンを、貼ったステッカーのように少しずつ傾ける
const CHIP_TILTS = ['-rotate-[1.5deg]', 'rotate-1', '-rotate-[0.5deg]', 'rotate-[1.5deg]', '-rotate-1'] as const;

const SCORE_LEGEND = [
  ['80〜100', '最高'],
  ['60〜79', '良い'],
  ['40〜59', '普通'],
  ['20〜39', 'いまひとつ'],
  ['0〜19', '厳しい'],
] as const;

export default function Home() {
  const { allBeachesData, isLoading, isError, errorMessage, refreshData, lastUpdated, failedSpotCount, staleSpotCount } = useForecast();
  const { boardType } = useBoardType();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState(ALL_REGIONS);
  const [goodOnly, setGoodOnly] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null); // null = 今日
  const query = searchQuery.trim().toLocaleLowerCase('ja-JP');
  const allRegions = useMemo(() => groupByRegion(allBeachesData), [allBeachesData]);
  const today = jstDateString(lastUpdated ?? new Date());
  const days = useMemo(() => forecastDays(allBeachesData, today), [allBeachesData, today]);
  // 日付が変わってデータから消えた日を選んでいたら、今日に戻す
  const bestDay = selectedDay && days.includes(selectedDay) ? selectedDay : today;
  const best = useMemo(() => {
    const inRegion = selectedRegion === ALL_REGIONS ? allBeachesData : allBeachesData.filter(point => getRegion(point.beach) === selectedRegion);
    return pickBestForDay(inRegion, bestDay, today);
  }, [allBeachesData, selectedRegion, bestDay, today]);
  const prefectures = useMemo(() => allRegions.flatMap(group => group.prefectures.map(pref => pref.prefecture)), [allRegions]);
  const regionGroups = useMemo(() => {
    const filtered = allBeachesData.filter(point =>
      point.beach.toLocaleLowerCase('ja-JP').includes(query) &&
      (!goodOnly || (point.score ?? 0) >= GOOD_SCORE)
    );
    return groupByRegion(filtered).filter(group => selectedRegion === ALL_REGIONS || group.region === selectedRegion);
  }, [allBeachesData, query, selectedRegion, goodOnly]);
  const totalSpots = regionGroups.reduce((sum, group) => sum + group.prefectures.reduce((count, pref) => count + pref.points.length, 0), 0);
  const isFiltering = query.length > 0 || selectedRegion !== ALL_REGIONS || goodOnly;

  function clearFilters() {
    setSearchQuery('');
    setSelectedRegion(ALL_REGIONS);
    setGoodOnly(false);
  }

  return (
    <main className="min-h-screen bg-paper">
      <a href="#forecast" className="skip-link">波情報へスキップ</a>
      <Header />

      <div className="mx-auto max-w-5xl px-4 pb-12 sm:px-6">
        <h1 className="sr-only">Swell 今日の波予報</h1>
        <BestPicker
          days={days.map(date => ({ value: date, label: dayLabel(date, today) }))}
          selectedDay={bestDay}
          onSelectDay={setSelectedDay}
          regions={[ALL_REGIONS, ...allRegions.map(group => group.region)]}
          selectedRegion={selectedRegion}
          onSelectRegion={setSelectedRegion}
        />
        <TodayBest
          pick={best}
          date={bestDay}
          dayLabel={dayLabel(bestDay, today)}
          isLoading={isLoading && allBeachesData.length === 0}
          hasData={allBeachesData.length > 0}
          lastUpdated={lastUpdated}
        />

        <section id="forecast" aria-labelledby="forecast-title" className="scroll-mt-24 pt-9 sm:pt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="forecast-title" className="text-2xl font-bold text-ink sm:text-[28px]">今日の波情報</h2>
              <p className="mt-1 text-xs text-mute">{boardType === 'short' ? 'ショートボード' : 'ロングボード'}向けの点数を表示中</p>
            </div>
            <button onClick={refreshData} disabled={isLoading} className="flex min-h-11 items-center gap-2 border-2 border-ink bg-card px-4 text-xs font-bold text-ink transition-colors hover:bg-ink hover:text-card disabled:opacity-50">
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} aria-hidden="true" />
              {isLoading ? '読み込み中' : '更新'}
              {!isLoading && lastUpdated && <span className="border-l border-line pl-2 font-normal tabular-nums text-mute">{lastUpdated.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', hour12: false })} 取得</span>}
            </button>
          </div>

          <div className="mb-6 flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <label htmlFor="spot-search" className="sr-only">スポット名・都道府県で検索</label>
                <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" aria-hidden="true" />
                <input id="spot-search" type="search" placeholder="スポット名・都道府県で検索" className="forecast-search" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} />
              </div>
              <button onClick={() => setGoodOnly(value => !value)} aria-pressed={goodOnly} className={`inline-flex min-h-12 items-center justify-center border-2 border-ink px-4 text-sm font-bold transition-colors ${goodOnly ? 'border-sun bg-sun text-white' : 'bg-card text-ink hover:bg-ink hover:text-card'}`}>
                {GOOD_SCORE}点以上だけ
              </button>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="地域で絞り込み">
              {[ALL_REGIONS, ...allRegions.map(group => group.region)].map((region, index) => (
                <button key={region} onClick={() => setSelectedRegion(region)} aria-pressed={selectedRegion === region} className={`min-h-11 border-2 border-ink px-4 text-xs font-bold transition-[background-color,color,transform] hover:rotate-0 ${CHIP_TILTS[index % CHIP_TILTS.length]} ${selectedRegion === region ? 'border-sun bg-sun text-white' : 'bg-card text-ink hover:bg-ink hover:text-card'}`}>
                  {region}
                </button>
              ))}
            </div>
          </div>

          {!isLoading && !isError && (failedSpotCount > 0 || staleSpotCount > 0) && (
            <div role="status" className="mb-5 flex items-start gap-2 border-2 border-ink bg-card p-4 text-xs leading-6 text-ink">
              <AlertTriangle size={16} className="mt-1 shrink-0 text-mustard-deep" aria-hidden="true" />
              <p>{failedSpotCount > 0 && `${failedSpotCount}スポットの情報を取得できませんでした。`}{staleSpotCount > 0 && `${staleSpotCount}スポットは過去の取得データを表示しています。`}「更新」で再取得できます。</p>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs text-mute">
            <p role="status" aria-live="polite">{isLoading ? '波情報を読み込んでいます…' : isError ? '取得エラー' : <><span className="font-stencil text-lg tabular-nums text-ink">{totalSpots}</span> スポット{isFiltering && 'が一致'}</>}</p>
            {isFiltering ? (
              <button onClick={clearFilters} className="inline-flex min-h-11 items-center gap-1.5 px-2 font-bold text-ink underline decoration-2 underline-offset-4 hover:text-sun-deep"><X size={14} aria-hidden="true" /> 絞り込みを解除</button>
            ) : <span>各エリア内は点数の高い順</span>}
          </div>

          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2" aria-busy="true" aria-label="波情報を読み込み中">
              {[1, 2, 3, 4].map(index => <div key={index} className="h-48 animate-pulse border-2 border-line bg-card" />)}
            </div>
          ) : isError ? (
            <div role="alert" className="forecast-empty">
              <AlertTriangle size={28} className="text-sun-deep" aria-hidden="true" />
              <h3 className="text-lg font-bold">波情報を読み込めませんでした</h3>
              <p className="text-sm text-mute">{errorMessage ?? 'しばらくしてから、もう一度お試しください。'}</p>
              <button onClick={refreshData} className="btn-dark gap-2"><RefreshCw size={14} aria-hidden="true" />もう一度試す</button>
            </div>
          ) : regionGroups.length === 0 ? (
            <div className="forecast-empty">
              <Search size={28} className="text-mute" aria-hidden="true" />
              <h3 className="text-lg font-bold">{isFiltering ? '条件に合うスポットがありません' : '表示できる波情報がありません'}</h3>
              <p className="text-sm text-mute">{isFiltering ? 'スポット名や地域、点数の条件を変えてみてください。' : '時間をおいて、波情報を更新してください。'}</p>
              <button onClick={isFiltering ? clearFilters : refreshData} className="btn-dark">{isFiltering ? '絞り込みを解除' : '再取得する'}</button>
            </div>
          ) : (
            <div className="grid items-start gap-4 md:grid-cols-2">
              {regionGroups.map(group => <RegionGroup key={`${group.region}-${query}-${selectedRegion}-${goodOnly}`} group={group} defaultOpen />)}
            </div>
          )}

          <dl className="relative mt-8 flex -rotate-1 flex-wrap items-center gap-x-5 gap-y-2 border-2 border-ink bg-card px-3 pb-2.5 pt-3 text-xs text-mute" aria-label="点数の目安">
            <span aria-hidden="true" className="absolute -top-2.5 left-1/2 h-[18px] w-[70px] -translate-x-1/2 rotate-3 bg-tape/85" />
            <dt className="font-stencil tracking-[0.12em] text-ink">SCORE</dt>
            {SCORE_LEGEND.map(([range, label]) => (
              <dd key={range}><span className="mr-1.5 font-bold tabular-nums text-ink">{range}</span>{label}</dd>
            ))}
          </dl>
        </section>
      </div>
      <TourPoster prefectures={prefectures} />
    </main>
  );
}
