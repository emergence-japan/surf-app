'use client';

import { useId, useState } from 'react';
import { MapPin, ChevronDown } from 'lucide-react';
import type { RegionGroup as RegionGroupType, PrefectureGroup } from '@/lib/regions';
import { SpotRow } from '@/components/spot-row';
import { scoreTone } from '@/components/score';

// 県内の先頭は点数順で並んでいるので、先頭がその県の最高点
function bestScore(prefGroup: PrefectureGroup): number {
  return prefGroup.points[0]?.score ?? 0;
}

function PrefectureSection({ prefGroup }: { prefGroup: PrefectureGroup }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 px-1 pb-1 pt-3">
        <MapPin size={12} className="text-mute" aria-hidden="true" />
        <h3 className="text-xs font-bold tracking-wide text-mute">{prefGroup.prefecture}</h3>
      </div>
      <div className="flex flex-col divide-y divide-ink/80">
        {prefGroup.points.map(point => (
          <SpotRow key={point.id} point={point} />
        ))}
      </div>
    </div>
  );
}

interface Props {
  group: RegionGroupType;
  defaultOpen?: boolean;
}

export function RegionGroup({ group, defaultOpen = false }: Props) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const contentId = useId();
  const top = Math.max(0, ...group.prefectures.map(bestScore));
  const spotCount = group.prefectures.reduce((s, p) => s + p.points.length, 0);

  return (
    <div>
      <button
        onClick={() => setIsOpen(v => !v)}
        aria-expanded={isOpen}
        aria-controls={contentId}
        className="group flex w-full items-center gap-3 py-1 text-left"
      >
        <span className="tape flex-none -rotate-[1.5deg] px-4 pb-1 pt-1.5 transition-transform group-hover:rotate-0">
          <span className="font-hand text-[26px] leading-tight text-ink">{group.region}</span>
        </span>
        <span className="font-stencil ml-auto shrink-0 text-[13px] tracking-[0.04em] text-mute">
          最高 <span style={{ color: scoreTone(top).text }}>{top}</span>点 / {spotCount}スポット
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-ink transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <div id={contentId} hidden={!isOpen} className="mt-2.5 border-t-[3px] border-ink">
        {group.prefectures.map(prefGroup => (
          <PrefectureSection key={prefGroup.prefecture} prefGroup={prefGroup} />
        ))}
      </div>
    </div>
  );
}
