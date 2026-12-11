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
    <div className="border-b border-line last:border-b-0">
      <div className="flex items-center gap-2 bg-paper px-4 py-2">
        <MapPin size={12} className="text-mute" aria-hidden="true" />
        <h3 className="text-xs font-bold tracking-wide text-ink">{prefGroup.prefecture}</h3>
      </div>
      <div className="flex flex-col p-2">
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
    <div className="panel overflow-hidden">
      <button
        onClick={() => setIsOpen(v => !v)}
        aria-expanded={isOpen}
        aria-controls={contentId}
        className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-4 text-left transition-colors hover:bg-paper"
      >
        <span className="flex-1 text-base font-bold text-ink">{group.region}</span>
        <span className="shrink-0 text-xs text-mute">
          最高 <span className="num text-[18px]" style={{ color: scoreTone(top).text }}>{top}</span> 点
        </span>
        <span className="shrink-0 text-xs text-mute">{spotCount} スポット</span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-ink transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <div id={contentId} hidden={!isOpen} className="border-t-2 border-ink">
        {group.prefectures.map(prefGroup => (
          <PrefectureSection key={prefGroup.prefecture} prefGroup={prefGroup} />
        ))}
      </div>
    </div>
  );
}
