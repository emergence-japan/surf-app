import { getScoreBand } from '@/lib/surf-score';

// 点数帯ごとの色。bar は塗り、text は紙色の上で読める濃さの文字色。
export function scoreTone(score: number): { bar: string; text: string } {
  if (score >= 60) return { bar: 'var(--sun)', text: 'var(--sun-deep)' };
  if (score >= 40) return { bar: 'var(--mustard)', text: 'var(--mustard-deep)' };
  return { bar: 'var(--fade)', text: 'var(--mute)' };
}

// 詳細ページ先頭に出す「今の結論」
export function scoreVerdict(score: number): string {
  if (score >= 80) return 'いま、入りどき';
  if (score >= 60) return '入って損なし';
  if (score >= 40) return 'できなくはない';
  if (score >= 20) return '期待はうすめ';
  return '今日は見送り';
}

const RING_RADIUS = 40;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function ScoreRing({ score, size = 96 }: { score: number; size?: number }) {
  const tone = scoreTone(score);
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${score}点（100点満点）・${getScoreBand(score).label}`}
    >
      <svg viewBox="0 0 96 96" width={size} height={size} aria-hidden="true">
        <circle cx="48" cy="48" r={RING_RADIUS} fill="none" stroke="var(--line)" strokeWidth="8" />
        <circle
          cx="48" cy="48" r={RING_RADIUS} fill="none" stroke={tone.bar} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={`${(RING_CIRCUMFERENCE * score) / 100} ${RING_CIRCUMFERENCE}`}
          transform="rotate(-90 48 48)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="num text-ink" style={{ fontSize: size * 0.36 }}>{score}</span>
        <span className="mt-1 text-[10px] text-mute">/ 100点</span>
      </div>
    </div>
  );
}

// 一覧などで使う小さな点数表示（数字＋一言）
export function ScoreBadge({ score }: { score: number }) {
  const tone = scoreTone(score);
  return (
    <div className="relative shrink-0 text-right" aria-label={`${score}点・${getScoreBand(score).label}`}>
      <span className="num text-[28px]" style={{ color: tone.text }} aria-hidden="true">{score}</span>
      <span className="mt-1 block text-[11px] font-bold" style={{ color: score >= 60 ? 'var(--sun-deep)' : 'var(--mute)' }} aria-hidden="true">{getScoreBand(score).label}</span>
      {score >= 80 && (
        <svg className="absolute -right-1 top-[26px]" width="52" height="10" viewBox="0 0 60 12" aria-hidden="true">
          <path d="M2 8 C18 3 36 4 58 6 M10 10 C24 7 40 8 54 9" fill="none" stroke="var(--sun)" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}
