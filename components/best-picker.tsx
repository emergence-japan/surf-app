// 「ベスト」欄の上に置く、日付と地域の切り替え。ステッカーを貼ったように少し傾ける。
const CHIP_TILTS = ['-rotate-[1.5deg]', 'rotate-1', '-rotate-[0.5deg]', 'rotate-[1.5deg]', '-rotate-1'] as const;

interface ChipRowProps {
  label: string;
  options: readonly { value: string; label: string }[];
  selected: string;
  onSelect: (value: string) => void;
}

function ChipRow({ label, options, selected, onSelect }: ChipRowProps) {
  return (
    <div className="flex items-start gap-3">
      <span className="eyebrow mt-3.5 w-9 shrink-0 text-mute">{label}</span>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1.5 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible" role="group" aria-label={`${label}で切り替え`}>
        {options.map((option, index) => {
          const active = option.value === selected;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onSelect(option.value)}
              aria-pressed={active}
              className={`min-h-11 shrink-0 whitespace-nowrap border-2 border-ink px-3.5 text-xs font-bold tabular-nums transition-[background-color,color,transform] hover:rotate-0 ${CHIP_TILTS[index % CHIP_TILTS.length]} ${active ? 'border-sun bg-sun text-white' : 'bg-card text-ink hover:bg-ink hover:text-card'}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface Props {
  days: readonly { value: string; label: string }[];
  selectedDay: string;
  onSelectDay: (date: string) => void;
  regions: readonly string[];
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
}

export function BestPicker({ days, selectedDay, onSelectDay, regions, selectedRegion, onSelectRegion }: Props) {
  return (
    <div className="mt-5 flex flex-col gap-1 sm:mt-8">
      <ChipRow label="日付" options={days} selected={selectedDay} onSelect={onSelectDay} />
      <ChipRow label="地域" options={regions.map(region => ({ value: region, label: region }))} selected={selectedRegion} onSelect={onSelectRegion} />
    </div>
  );
}
