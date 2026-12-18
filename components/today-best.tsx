import Link from 'next/link';
import { getPrefecture } from '@/lib/regions';
import { getScoreBand } from '@/lib/surf-score';
import { bestCallout, type BestPick } from '@/lib/today-best';

// 切り抜き文字（ZINE の切り貼り風）。1文字ずつ書体・色・傾きを変える。
const RANSOM_STYLES = [
  'font-display bg-ink text-card -rotate-[4deg]',
  'font-type bg-card text-ink rotate-[3deg]',
  'font-marker bg-sun text-white -rotate-[2deg]',
  'font-stencil bg-[#e8e2cf] text-ink rotate-[5deg]',
  'font-display bg-card text-sun-deep -rotate-[6deg]',
] as const;

function RansomTitle({ text }: { text: string }) {
  // 単語の途中では折り返さない。文字の通し番号で書体を回す。
  const words = text.split(' ');
  const starts = words.map((_, w) => words.slice(0, w).reduce((sum, word) => sum + word.length, 0));
  return (
    <p className="relative flex flex-wrap items-center gap-x-2 gap-y-1.5">
      <span className="sr-only">{text}</span>
      {words.map((word, w) => (
        <span key={w} className="flex gap-[3px]" aria-hidden="true">
          {[...word].map((ch, i) => (
            <span key={i} className={`inline-block px-[5px] pb-[3px] pt-1 text-[20px] leading-none ${RANSOM_STYLES[((starts[w] + i) * 3) % RANSOM_STYLES.length]}`}>{ch}</span>
          ))}
        </span>
      ))}
    </p>
  );
}

function Star({ className = '' }: { className?: string }) {
  return (
    <svg className={className} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M6 0L7.6 4.2L12 4.6L8.6 7.4L9.7 12L6 9.5L2.3 12L3.4 7.4L0 4.6L4.4 4.2Z" fill="var(--sun)" />
    </svg>
  );
}

// 大きな点数。後ろに赤いスプレー、周りにマーカーの丸囲み、点数帯と GO のステッカー。
function BigScore({ score, isToday }: { score: number; isToday: boolean }) {
  const band = getScoreBand(score).label;
  const { sticker } = bestCallout(score, isToday);
  return (
    <div className="relative h-[clamp(96px,30vw,150px)] w-full max-w-[340px]">
      <div aria-hidden="true" className="absolute left-0 top-0 h-[150px] w-[250px] blur-[8px]" style={{ background: 'radial-gradient(closest-side, rgba(212,41,31,0.32), transparent)' }} />
      <svg className="absolute -left-6 -top-[22px]" width="300" height="180" viewBox="0 0 300 180" aria-hidden="true">
        <path d="M40 96 C30 40 140 14 220 26 C282 36 296 96 262 132 C226 170 110 176 58 150 C20 130 18 84 52 56 C80 34 130 24 170 22" fill="none" stroke="var(--sun)" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <p className="font-display relative text-[clamp(104px,34vw,168px)] leading-[0.85] tracking-[-0.04em] text-ink">
        <span className="sr-only">{`${score}点（100点満点）・${band}`}</span>
        <span aria-hidden="true">{score}</span>
      </p>
      <span aria-hidden="true" className="absolute right-[44px] top-1 rotate-[9deg] bg-sun px-2 py-1 text-[15px] sm:px-2.5 sm:py-1.5 sm:text-[18px] font-black tracking-[0.08em] text-white">{band}</span>
      {sticker && (
        <span aria-hidden="true" className="absolute right-0 top-[52px] flex h-[64px] w-[64px] sm:top-[62px] sm:h-[76px] sm:w-[76px] -rotate-[14deg] flex-col items-center justify-center rounded-full border-[3px] border-card bg-ink text-center text-card">
          <Star />
          {sticker.split(' ').map(word => <span key={word} className="font-display text-[14px] leading-none">{word}</span>)}
        </span>
      )}
    </div>
  );
}

function NameTag({ name, dayWord }: { name: string; dayWord: string }) {
  return (
    <div className="w-full max-w-[236px] min-w-0 -rotate-[3deg] overflow-hidden rounded-[10px] border-2 border-ink bg-card text-ink">
      <div className="bg-sun py-1.5 text-center text-white">
        <p className="font-display text-[20px] leading-none tracking-[0.06em]">HELLO</p>
        <p className="mt-0.5 text-[11px] font-bold tracking-[0.14em]">{dayWord}&apos;S SPOT IS</p>
      </div>
      <h2 id="hero-title" className="font-hand px-3 pb-3 pt-2.5 text-center text-[clamp(30px,9vw,38px)] leading-[1.1]">{name}</h2>
    </div>
  );
}

function Barcode({ caption }: { caption: string }) {
  return (
    <div aria-hidden="true" className="relative -ml-3 shrink-0 rotate-[7deg] self-end border-[1.5px] border-ink bg-card px-[7px] pb-1 pt-[5px] text-ink">
      <svg width="74" height="22" viewBox="0 0 74 22">
        <path d="M1 0V22M4 0V22M5.5 0V22M9 0V22M12 0V22M13.5 0V22M17 0V22M19 0V22M23 0V22M24.5 0V22M28 0V22M31 0V22M32.5 0V22M36 0V22M39 0V22M41 0V22M44 0V22M45.5 0V22M49 0V22M52 0V22M54 0V22M57 0V22M58.5 0V22M62 0V22M65 0V22M66.5 0V22M70 0V22M73 0V22" stroke="currentColor" strokeWidth="1.3" />
      </svg>
      <p className="mt-0.5 text-[10px] font-bold tracking-[0.08em]">{caption}</p>
    </div>
  );
}

function PushNote() {
  return (
    <p className="font-hand flex -rotate-2 items-baseline gap-2.5">
      <span className="sr-only">今日行け！</span>
      <span className="relative text-[20px] text-mute" aria-hidden="true">
        明日
        <svg className="absolute -left-1 top-2" width="46" height="14" viewBox="0 0 46 14">
          <path d="M2 9 C14 4 30 6 44 3" stroke="var(--sun)" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      </span>
      <span className="text-[26px] text-sun-deep" aria-hidden="true">今日行け！</span>
    </p>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-r-[1.5px] border-[#8f8b82] py-2.5 pl-3 first:pl-0 last:border-r-0">
      <dt className="eyebrow text-mute">{label}</dt>
      <dd className="mt-0.5 text-[17px] font-bold tabular-nums">{value}</dd>
    </div>
  );
}

const EN_WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const;

// 見出し・名札に使う英単語：TODAY / TOMORROW / SUNDAY など
function dayWordFor(dayLabel: string, date: string): string {
  if (dayLabel === '今日') return 'TODAY';
  if (dayLabel === '明日') return 'TOMORROW';
  return EN_WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

interface Props {
  pick: BestPick | null;
  date: string;      // 選んだ日（YYYY-MM-DD）
  dayLabel: string;  // 今日 / 明日 / 12/20(日)
  isLoading: boolean;
  hasData: boolean;  // 全体の波情報があるか（無いときは何も出さない）
  lastUpdated: Date | null;
}

// トップの「ベスト」。コンクリートの壁に、点数・名札・ステッカーを貼ったような見た目。
export function TodayBest({ pick, date, dayLabel, isLoading, hasData, lastUpdated }: Props) {
  if (isLoading) {
    return <div className="mt-3 h-[520px] animate-pulse border-2 border-ink bg-concrete" aria-busy="true" aria-label="ベストスポットを読み込み中" />;
  }
  if (!pick) {
    if (!hasData) return null;
    return (
      <p role="status" className="mt-3 border-2 border-ink bg-concrete px-5 py-10 text-center text-sm font-bold text-ink">
        {dayLabel}のこの地域の予報はまだありません。日付や地域を変えてみてください。
      </p>
    );
  }

  const { point, score } = pick;
  const isToday = dayLabel === '今日';
  const dayWord = dayWordFor(dayLabel, date);
  const [, ...spotParts] = point.beach.split(/\s+/);
  const name = spotParts.join(' ') || point.beach;
  const time = lastUpdated?.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', hour12: false }) ?? '—';
  const { push } = bestCallout(score, isToday);

  return (
    <section aria-labelledby="hero-title" className="relative mt-3 overflow-hidden border-2 border-ink bg-concrete px-[18px] pb-[30px] pt-6 text-ink sm:px-9 sm:pt-8">
      <div className="halftone absolute inset-0" aria-hidden="true" />
      <div className="relative grid gap-7 md:grid-cols-2 md:items-end">
        <div className="min-w-0">
          <RansomTitle text={`${dayWord}'S BEST`} />
          <div className="mt-[26px]"><BigScore score={score} isToday={isToday} /></div>
        </div>
        <div className="flex min-w-0 flex-col gap-[18px]">
          <div className="flex items-start">
            <NameTag name={name} dayWord={dayWord} />
            <Barcode caption={`${getPrefecture(point.beach)} ${isToday ? time : dayLabel}`} />
          </div>
          {push && <PushNote />}
          <dl className="grid grid-cols-3 border-y-[1.5px] border-[#8f8b82]">
            <Meta label="SIZE" value={pick.height} />
            <Meta label="WIND" value={`${pick.windSpeed?.toFixed(1) ?? '—'} m/s`} />
            {isToday ? <Meta label="UPDATE" value={time} /> : <Meta label="BEST" value={pick.bestTime ?? '—'} />}
          </dl>
          <Link href={`/point/${point.id}`} className="flex min-h-[50px] items-center justify-between bg-ink px-4 text-[15px] font-black text-card transition-colors hover:bg-sun">
            {name}の詳しい波を見る <span aria-hidden="true" className="font-display">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
