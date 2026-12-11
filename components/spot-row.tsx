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
      className="group flex items-center gap-3 rounded-md px-2 py-3 transition-colors hover:bg-paper focus-visible:bg-paper"
    >
      <SizeIcon heightMeters={point.heightMeters} label={point.height} size={48} />
      <div className="min-w-0 flex-1">
        <p className="break-words text-[15px] font-bold leading-snug text-ink">{spotName}</p>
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
