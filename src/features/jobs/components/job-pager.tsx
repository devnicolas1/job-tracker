'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { buttonClasses } from '@/ui/button';

/** Typing in a field must not move to another job. */
function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

/**
 * Previous / next job in the list the page was opened from, with `k` / `j` (and ← / →) as
 * shortcuts, so a batch of results can be triaged without going back to the list each time.
 */
export function JobPager({
  previous,
  next,
  position,
}: {
  previous?: Route;
  next?: Route;
  /** "3 of 12". */
  position?: string;
}) {
  const router = useRouter();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      const target =
        event.key === 'j' || event.key === 'ArrowRight'
          ? next
          : event.key === 'k' || event.key === 'ArrowLeft'
            ? previous
            : undefined;
      if (!target) return;
      // Arrow keys also switch tabs inside the tab list; leave those alone.
      if (event.key.startsWith('Arrow') && (event.target as HTMLElement).role === 'tab') return;
      event.preventDefault();
      router.push(target);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [next, previous, router]);

  if (!previous && !next) return null;
  const disabled = 'pointer-events-none opacity-40';

  return (
    <div className="flex items-center gap-1">
      {position && <span className="mr-1 text-xs text-subtle tabular-nums">{position}</span>}
      <Link
        href={previous ?? '#'}
        aria-disabled={!previous}
        title="Previous job (k)"
        className={buttonClasses({
          variant: 'ghost',
          size: 'icon',
          className: previous ? '' : disabled,
        })}
      >
        <ChevronLeft aria-hidden />
        <span className="sr-only">Previous job</span>
      </Link>
      <Link
        href={next ?? '#'}
        aria-disabled={!next}
        title="Next job (j)"
        className={buttonClasses({
          variant: 'ghost',
          size: 'icon',
          className: next ? '' : disabled,
        })}
      >
        <ChevronRight aria-hidden />
        <span className="sr-only">Next job</span>
      </Link>
    </div>
  );
}
