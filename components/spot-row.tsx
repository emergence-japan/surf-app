'use client';

import Link from 'next/link';
import { Wind, ChevronRight } from 'lucide-react';
import type { SurfPointDetail } from '@/lib/types';
import { SizeIcon } from '@/components/size-icon';
import { ScoreBadge } from '@/components/score';

// スポット1件の行UI。一覧（region-group）とお気に入り一覧で共用する。
export function SpotRow({ point }: { point: SurfPointDetail }) {
  const [, ...spotParts] = point.beach.split(/\s+/);
  const spotName = spotParts.join(' ') || point.beach;

  return (
    <Link
      href={`/point/${point.id}`}
      className="group flex items-center gap-3 px-1 py-3 transition-colors hover:bg-card focus-visible:bg-card"
    >
      <SizeIcon heightMeters={point.heightMeters} label={point.height} size={48} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 break-words text-[16px] font-black leading-snug text-ink">
          {spotName}
          {(point.score ?? 0) >= 80 && (
            <svg width="15" height="15" viewBox="0 0 12 12" className="shrink-0 -rotate-[10deg]" aria-hidden="true">
              <path d="M6 0L7.6 4.2L12 4.6L8.6 7.4L9.7 12L6 9.5L2.3 12L3.4 7.4L0 4.6L4.4 4.2Z" fill="var(--sun)" />
            </svg>
          )}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-mute">
          <span>{point.height}</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Wind size={11} aria-hidden="true" />
            <span className="sr-only">風速 </span>{point.windSpeed?.toFixed(1) ?? '—'} m/s
          </span>
        </p>
      </div>
      <ScoreBadge score={point.score ?? 0} />
      <ChevronRight size={14} className="shrink-0 text-mute" aria-hidden="true" />
    </Link>
  );
}
