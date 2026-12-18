import { cn } from '@/lib/cn';

import { SCORE_BANDS_HINT, scoreLabel, scoreTone } from '../presentation';

const ring = {
  success: 'text-success bg-success-soft',
  accent: 'text-accent bg-accent-soft',
  warning: 'text-warning bg-warning-soft',
  danger: 'text-danger bg-danger-soft',
  neutral: 'text-muted bg-surface-muted',
} as const;

/** The agent's 0–100 fit score, colour-coded, optionally with its band ("Strong", "Good"…). */
export function ScoreBadge({
  score,
  size = 'md',
  showLabel = false,
}: {
  score: number | undefined;
  size?: 'md' | 'lg';
  showLabel?: boolean;
}) {
  const tone = score === undefined ? 'neutral' : scoreTone(score);
  const label = score === undefined ? undefined : scoreLabel(score);
  return (
    <div
      className={cn(
        'flex shrink-0 flex-col items-center justify-center rounded-xl font-semibold tabular-nums',
        ring[tone],
        size === 'lg'
          ? 'size-16 text-2xl'
          : showLabel
            ? 'h-13 w-14 text-base'
            : 'size-11 text-base',
      )}
      title={score === undefined ? 'Not assessed' : `Fit score: ${score}/100. ${SCORE_BANDS_HINT}`}
    >
      <span className="leading-none">{score ?? '–'}</span>
      <span className="sr-only">out of 100 fit score</span>
      {(showLabel || size === 'lg') && label && (
        <span
          className={cn(
            'mt-1 leading-none font-medium uppercase',
            size === 'lg' ? 'text-[10px] tracking-wide' : 'text-[9px] tracking-wide',
          )}
        >
          {label}
        </span>
      )}
    </div>
  );
}
