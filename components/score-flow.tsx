'use client';

import { useMemo, useState } from 'react';
import type { HourlyForecastData } from '@/lib/types';
import { findBestWindow } from '@/lib/best-window';
import { scoreTone } from '@/components/score';

const FIRST_HOUR = 5;
const LAST_HOUR = 19;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// hourly.time は JST オフセット付き（2026-06-10T12:00+09:00）なので、先頭の文字列がそのまま JST の日付・時刻
function jstDate(ms: number): string {
  return new Date(ms + JST_OFFSET_MS).toISOString().slice(0, 10);
}

interface Props {
  hourly: HourlyForecastData[];
  nowMs?: number; // テスト・再現用。省略時は現在時刻
}

// その日の明るい時間帯（5〜19時）の点数を棒で並べ、いちばん良い時間帯を言葉で示す。
export default function ScoreFlow({ hourly, nowMs }: Props) {
  const [dayOffset, setDayOffset] = useState<0 | 1>(0);
  const now = nowMs ?? Date.now();
  const date = jstDate(now + dayOffset * DAY_MS);
  const currentHour = dayOffset === 0 ? new Date(now + JST_OFFSET_MS).getUTCHours() : null;

  const hours = useMemo(() => hourly
    .filter(h => h.time.startsWith(date))
    .map(h => ({ hour: Number(h.time.slice(11, 13)), score: h.score ?? 0 }))
    .filter(h => h.hour >= FIRST_HOUR && h.hour <= LAST_HOUR), [hourly, date]);

  // 今日は「これから」の時間だけを対象にする（過ぎた時間帯をすすめない）
  const upcoming = currentHour === null ? hours : hours.filter(h => h.hour >= currentHour);
  const best = findBestWindow(upcoming);
  const bestText = best
    ? `ベスト ${best.startHour}〜${best.endHour}時`
    : upcoming.length === 0 ? '今日の明るい時間は終わりました' : '良い時間帯はなさそう';
  const dayLabel = dayOffset === 0 ? '今日' : '明日';

  return (
    <section className="panel p-4" aria-labelledby="score-flow-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="score-flow-title" className="text-sm font-bold text-ink">点数の流れ</h2>
        <div role="group" aria-label="表示する日" className="inline-flex overflow-hidden rounded-md border-2 border-ink">
          {([0, 1] as const).map(offset => (
            <button
              key={offset}
              onClick={() => setDayOffset(offset)}
              aria-pressed={dayOffset === offset}
              className={`min-h-9 px-3 text-xs font-bold transition-colors ${dayOffset === offset ? 'bg-ink text-card' : 'bg-card text-ink hover:bg-paper'}`}
            >
              {offset === 0 ? '今日' : '明日'}
            </button>
          ))}
        </div>
      </div>

      {hours.length === 0 ? (
        <p className="py-6 text-center text-sm text-mute">{dayLabel}の予報データがありません。</p>
      ) : (
        <>
          <p className="mb-3 text-[15px] font-bold" style={{ color: best ? scoreTone(best.peakScore).text : 'var(--mute)' }}>
            {bestText}
            {best && <span className="ml-2 text-xs font-normal text-mute">最高 {best.peakScore}点</span>}
          </p>
          <div
            className="flex h-20 items-end gap-[3px]"
            role="img"
            aria-label={`${dayLabel}の${FIRST_HOUR}時から${LAST_HOUR}時の点数。${bestText}`}
          >
            {hours.map(h => (
              <div
                key={h.hour}
                className="flex-1"
                style={{
                  height: `${Math.max(4, h.score)}%`,
                  background: scoreTone(h.score).bar,
                  outline: h.hour === currentHour ? '2px solid var(--ink)' : undefined,
                  outlineOffset: 1,
                }}
              />
            ))}
          </div>
          <div className="mt-1.5 flex gap-[3px] text-[10.5px] tabular-nums text-mute" aria-hidden="true">
            {hours.map(h => (
              <span key={h.hour} className="flex-1 text-center">{h.hour % 3 === 0 ? h.hour : ''}</span>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-mute">
            下の数字は時刻です。{currentHour !== null && hours.some(h => h.hour === currentHour) && '枠で囲んだ棒が今の時間です。'}
          </p>
        </>
      )}
    </section>
  );
}
