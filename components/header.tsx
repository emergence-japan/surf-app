'use client';

import { useState, useRef, useEffect } from 'react';
import { Menu, X, Heart, MapPin } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useBoardType } from '@/context/board-type-context';
import AuthStatus from '@/components/auth/auth-status';

// マーカーで書いた「Swell」に、スプレーのインクが垂れた筋。
function SwellLogo() {
  return (
    <span className="flex items-end gap-2">
      <span className="font-marker relative inline-block -rotate-[4deg] text-[30px] leading-none text-ink">
        Swell
        <svg className="absolute left-0.5 top-[28px]" width="76" height="15" viewBox="0 0 80 16" aria-hidden="true">
          <path d="M9 0V9M30 0V13M47 0V6M66 0V11" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="9" cy="10" r="1.8" fill="var(--ink)" />
          <circle cx="30" cy="14" r="1.8" fill="var(--ink)" />
          <circle cx="66" cy="12" r="1.8" fill="var(--ink)" />
        </svg>
      </span>
      <span className="font-stencil hidden pb-0.5 text-[10px] leading-[1.15] tracking-[0.16em] text-ink min-[400px]:block">SURF<br />REPORT</span>
    </span>
  );
}

function BoardToggle() {
  const { boardType, setBoardType } = useBoardType();
  const options = [
    { value: 'short', label: 'ショート' },
    { value: 'long', label: 'ロング' },
  ] as const;
  return (
    <div role="group" aria-label="点数に使うボードタイプ" className="inline-flex shrink-0 overflow-hidden rounded-md border-2 border-ink">
      {options.map(option => (
        <button
          key={option.value}
          onClick={() => setBoardType(option.value)}
          aria-pressed={boardType === option.value}
          className={`min-h-10 px-3 text-xs font-bold whitespace-nowrap transition-colors ${
            boardType === option.value ? 'bg-ink text-card' : 'bg-card text-ink hover:bg-paper'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

const NAV_LINKS = [
  { href: '/', label: 'スポット一覧', Icon: MapPin },
  { href: '/favorites', label: 'お気に入り', Icon: Heart },
] as const;

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuButton = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setIsMenuOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isMenuOpen]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b-[3px] border-ink bg-paper"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsMenuOpen(false);
      }}
    >
      <div className="relative mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-2">
          <Link href="/" aria-label="SWELL ホーム" className="flex shrink-0 items-center pb-1">
            <SwellLogo />
          </Link>

          <nav aria-label="メインナビゲーション" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-bold transition-colors ${
                  pathname === href ? 'bg-ink text-card' : 'text-ink hover:bg-card'
                }`}
              >
                <Icon size={16} aria-hidden="true" /> {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <BoardToggle />
            <button
              onClick={() => setIsMenuOpen(v => !v)}
              ref={menuButton}
              className="flex h-11 w-11 items-center justify-center rounded-md text-ink transition-colors hover:bg-card"
              aria-label={isMenuOpen ? 'メニューを閉じる' : 'メニューを開く'}
              aria-expanded={isMenuOpen}
              aria-controls="header-menu"
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <nav id="header-menu" aria-label="アカウントとナビゲーション" className="panel absolute right-4 top-[60px] w-64 p-2 sm:right-6">
            {NAV_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setIsMenuOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3 text-sm font-bold text-ink transition-colors hover:bg-paper"
              >
                {label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col border-t border-line pt-2"><AuthStatus onNavigate={() => setIsMenuOpen(false)} /></div>
          </nav>
        )}
      </div>
    </header>
  );
}
