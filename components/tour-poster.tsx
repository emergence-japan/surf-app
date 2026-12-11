import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

// ページ末尾。コンクリートの壁に貼った、端のちぎれたツアーポスター。
export function TourPoster({ prefectures }: { prefectures: readonly string[] }) {
  return (
    <footer className="relative mt-12 border-t-[3px] border-ink bg-concrete px-[22px] pb-12 pt-10">
      <div className="halftone absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="torn relative mx-auto flex max-w-md -rotate-[1.5deg] flex-col items-center bg-[#f6f3ea] px-[18px] pb-[38px] pt-[34px] text-center">
        <p className="font-marker relative inline-block -rotate-[4deg] text-[50px] leading-none">
          Swell
          <svg className="absolute left-1 top-[46px]" width="120" height="22" viewBox="0 0 120 22" aria-hidden="true">
            <path d="M14 0V12M44 0V18M70 0V8M98 0V15" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="14" cy="13" r="2.4" fill="var(--ink)" />
            <circle cx="44" cy="19" r="2.4" fill="var(--ink)" />
            <circle cx="98" cy="16" r="2.4" fill="var(--ink)" />
          </svg>
        </p>
        <p className="font-stencil mt-[22px] text-[18px] tracking-[0.14em]">SURF REPORT TOUR</p>
        <span className="my-3.5 w-10 border-t-2 border-ink" aria-hidden="true" />
        {prefectures.length > 0 && (
          <ul aria-label="掲載している県" className="flex flex-col">
            {prefectures.map(pref => <li key={pref} className="text-[16px] font-bold leading-[1.6] tracking-[0.3em]">{pref}</li>)}
          </ul>
        )}
        <p className="font-hand mt-6 text-[20px]">いい波と、いい一日を。</p>
        <Link href="/favorites" className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold underline decoration-2 underline-offset-4 hover:text-sun-deep">
          お気に入りを見る <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <span aria-hidden="true" className="absolute left-[30px] top-[30px] h-5 w-16 -rotate-[28deg] bg-tape/90" />
      <span aria-hidden="true" className="absolute bottom-10 right-7 h-5 w-16 -rotate-[24deg] bg-tape/90" />
    </footer>
  );
}
