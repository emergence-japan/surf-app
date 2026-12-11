'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

/**
 * Next.js App Router のルートレベルエラーページ
 * ページコンポーネントで未処理のエラーが発生した場合に表示される。
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Route Error]', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper px-6">
      <div className="text-center space-y-6 max-w-md w-full">
        <div className="flex justify-center">
          <div className="bg-sun p-5 -rotate-6">
            <AlertTriangle size={48} className="text-white" aria-hidden="true" />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-black text-ink">
            エラーが発生しました
          </h2>
          <p className="text-mute text-sm leading-relaxed">
            予期しないエラーが発生しました。しばらくしてから再度お試しください。
          </p>
          {error.digest && (
            <p className="text-[11px] text-mute font-mono">
              エラーID: {error.digest}
            </p>
          )}
        </div>

        <div className="flex gap-3 justify-center flex-wrap">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 bg-ink text-card border-2 border-ink px-6 py-3 font-bold hover:bg-sun hover:border-sun transition-colors"
          >
            <RefreshCw size={16} aria-hidden="true" />
            再試行
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-card text-ink border-2 border-ink px-6 py-3 font-bold hover:bg-ink hover:text-card transition-colors"
          >
            <Home size={16} aria-hidden="true" />
            トップへ
          </Link>
        </div>
      </div>
    </div>
  );
}
