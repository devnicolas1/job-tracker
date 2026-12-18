import { ArrowRight, TriangleAlert } from 'lucide-react';
import Link from 'next/link';

import type { SearchRun } from '@/core/runs/schemas';
import { formatTime } from '@/lib/format';

import { listHref } from '../list-filters';

/** Readable list of what was searched: "Laravel remote", "PHP" in Brazil. */
function describeQueries(run: SearchRun): string {
  return run.queries
    .map((query) => `“${query.keywords}”${query.location ? ` in ${query.location}` : ''}`)
    .join(', ');
}

/**
 * Heading for the jobs one search run found: what the agent searched, how much came back and what
 * it did with it. `expanded` (on the run's own page) also lists why postings were dismissed.
 */
export function RunHeader({
  run,
  label,
  shown,
  expanded = false,
}: {
  run: SearchRun;
  label: string;
  /** Jobs of this run in the current list, which filters may narrow. */
  shown: number;
  expanded?: boolean;
}) {
  const headingId = `run-${run.id}`;
  return (
    <div className="mb-3 flex flex-col gap-1">
      <h2 id={headingId} className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
        <span>
          {label} · {formatTime(run.createdAt)}
        </span>
        <span className="text-xs font-normal text-subtle tabular-nums" aria-hidden>
          {shown} shown
        </span>
      </h2>
      <p className="text-sm text-muted">
        Searched {run.sources.join(', ')} for {describeQueries(run)}.{' '}
        <span className="tabular-nums">
          {run.newCount} new postings ({run.knownCount} already known) → {run.savedCount} saved,{' '}
          {run.dismissedCount} dismissed.
        </span>{' '}
        {!expanded && (
          <Link
            href={listHref({ run: run.id })}
            className="inline-flex items-center gap-0.5 font-medium text-accent hover:underline"
          >
            Review run <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        )}
      </p>
      {run.stoppedSources.length > 0 && (
        <p className="flex items-center gap-1.5 text-sm text-warning">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          Stopped early:{' '}
          {run.stoppedSources.map((stop) => `${stop.source} (${stop.reason})`).join('; ')}
        </p>
      )}
      {expanded && run.dismissReasons.length > 0 && (
        <p className="text-sm text-muted">
          Top dismissal reasons:{' '}
          {run.dismissReasons
            .map((entry) => `${entry.reason} (${String(entry.count)})`)
            .join(' · ')}
        </p>
      )}
    </div>
  );
}
