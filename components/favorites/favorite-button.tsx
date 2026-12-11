'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import type { FavoriteState } from '@/hooks/use-favorite-state';
import { FREE_FAVORITE_LIMIT } from '@/lib/plan/limits';

// スポット詳細のヒーローに置く★ボタン。
// お気に入り状態は親（詳細ページ）が useFavoriteState で解決して渡す。
// 未ログイン: ログイン画面へのリンク（元スポットに戻る）。
// ログイン中: お気に入りのトグル（楽観的UI）。無料プランの上限超過はサーバーが拒否し、案内を出す。
export default function FavoriteButton({ spotId, fav }: { spotId: string; fav: FavoriteState }) {
  const { resolved, userId, favorited, isPending, limitReached, clearLimitReached, toggle } = fav;

  // 上限案内は数秒で自動的に消す
  useEffect(() => {
    if (!limitReached) return;
    const t = setTimeout(clearLimitReached, 5000);
    return () => clearTimeout(t);
  }, [limitReached, clearLimitReached]);

  const baseClass =
    'inline-flex items-center justify-center w-10 h-10 rounded-full bg-card border-2 border-ink transition-colors duration-150 active:scale-95';

  // 解決前: レイアウトシフト防止のプレースホルダ
  if (!resolved) return <div className="w-10 h-10" aria-hidden />;

  // 未ログイン: お気に入りは登録ユーザー(将来の有料)の特典。登録へ誘導する。
  if (!userId) {
    return (
      <Link
        href={`/login?next=/point/${spotId}`}
        aria-label="お気に入りに登録して保存（要ログイン）"
        title="お気に入りの保存は登録すると使えます"
        className={`${baseClass} text-ink hover:bg-paper`}
      >
        <Star size={18} />
      </Link>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggle}
        disabled={isPending}
        aria-pressed={favorited}
        aria-label={favorited ? 'お気に入りから外す' : 'お気に入りに追加'}
        className={`${baseClass} disabled:opacity-70 ${favorited ? 'text-sun' : 'text-ink hover:bg-paper'}`}
      >
        <Star size={18} fill={favorited ? 'var(--sun)' : 'none'} />
      </button>

      {/* 上限到達の案内（ボタン下に吹き出し） */}
      {limitReached && (
        <div
          role="status"
          className="absolute right-0 top-12 z-20 w-60 rounded-md bg-card shadow-lg border border-line p-3 text-left animate-in fade-in slide-in-from-top-1 duration-200"
        >
          {/* 吹き出しの三角 */}
          <span className="absolute -top-1.5 right-3 w-3 h-3 rotate-45 bg-card border-l border-t border-line" />
          <p className="text-[13px] font-semibold text-ink mb-1">
            お気に入りは{FREE_FAVORITE_LIMIT}つまで
          </p>
          <p className="text-[12px] leading-snug text-mute">
            無料プランの上限です。別のスポットを外すと追加できます。
            <br />
            <span className="text-teal font-medium">まもなく無制限プランを提供予定です。</span>
          </p>
        </div>
      )}
    </div>
  );
}
