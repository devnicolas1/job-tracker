import { ArrowLeft, Search, Sparkles } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { getServices } from '@/core/container';
import type { JobStatus, JobSummary } from '@/core/jobs/schemas';
import { NotFoundError } from '@/core/shared/errors';
import type { SearchRun } from '@/core/runs/schemas';
import { JobCard } from '@/features/jobs/components/job-card';
import { JobFilters } from '@/features/jobs/components/job-filters';
import { JobSelectionProvider } from '@/features/jobs/components/job-selection';
import { RunHeader } from '@/features/jobs/components/run-header';
import {
  jobHref,
  listHref,
  parseListFilters,
  toJobFilter,
  type ListFilters,
} from '@/features/jobs/list-filters';
import {
  groupByRunOrDay,
  JOB_VIEW_KEYS,
  JOB_VIEWS,
  STATUS_META,
} from '@/features/jobs/presentation';
import { formatDay } from '@/lib/format';
import { cn } from '@/lib/cn';
import { EmptyState } from '@/ui/empty-state';
import { PageHeader } from '@/ui/page-header';

export const metadata: Metadata = { title: 'Jobs' };

function findRun(id: string): SearchRun | undefined {
  try {
    return getServices().runs.get(id);
  } catch (error) {
    if (error instanceof NotFoundError) return undefined;
    throw error;
  }
}

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseListFilters(await searchParams);
  const { jobs, runs } = getServices();
  const counts = jobs.countByStatus();
  const unseen = jobs.countUnseen();
  const run = filters.run ? findRun(filters.run) : undefined;
  const results = jobs.list(toJobFilter(filters));
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

  const tabs = JOB_VIEW_KEYS.map((view) => ({
    key: view,
    label: JOB_VIEWS[view].label,
    count: JOB_VIEWS[view].statuses.reduce((sum, status: JobStatus) => sum + counts[status], 0),
    href: listHref({ ...filters, run: undefined, status: undefined, view }),
    active: !filters.run && !filters.status && filters.view === view,
  }));

  const description = filters.run
    ? 'Everything one search run found: the jobs the agent saved, and the ones it dismissed and why.'
    : unseen > 0
      ? `${String(unseen)} new ${unseen === 1 ? 'job' : 'jobs'} you haven't opened yet, marked with a dot.`
      : 'Opportunities found and assessed by your agent, grouped by the search that found them.';

  return (
    <>
      <PageHeader title={run ? 'Search run' : 'Jobs'} description={description} />

      <div className="mb-5 flex flex-col gap-3">
        {filters.run ? (
          <Link
            href={listHref({ ...filters, run: undefined })}
            className="inline-flex items-center gap-1.5 self-start text-sm text-muted hover:text-text"
          >
            <ArrowLeft className="size-4" aria-hidden /> All jobs
          </Link>
        ) : (
          <nav
            aria-label="Job lists"
            className="-mx-1 flex [scrollbar-width:none] gap-1 overflow-x-auto px-1 pb-1"
          >
            {tabs.map((tab) => (
              <Link
                key={tab.key}
                href={tab.href}
                aria-current={tab.active ? 'page' : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                  tab.active
                    ? 'bg-text text-canvas'
                    : 'text-muted hover:bg-surface-muted hover:text-text',
                  !tab.active && tab.count === 0 && 'opacity-50',
                )}
              >
                {tab.label}
                <span
                  className={cn('text-xs tabular-nums', tab.active ? 'opacity-70' : 'text-subtle')}
                >
                  {tab.count}
                </span>
              </Link>
            ))}
            {filters.status && (
              <span className="flex shrink-0 items-center gap-1.5 rounded-lg bg-text px-3 py-1.5 text-sm font-medium text-canvas">
                {STATUS_META[filters.status].label}
              </span>
            )}
          </nav>
        )}

        <JobFilters filters={filters} />
      </div>

      {run ? (
        <RunView run={run} jobs={results} filters={filters} />
      ) : filters.run ? (
        <EmptyState icon={Search} title="This search run no longer exists" />
      ) : results.length > 0 ? (
        <JobSelectionProvider>
          {filters.sort === 'score' ? (
            <JobList jobs={results} filters={filters} />
          ) : (
            <GroupedList
              jobs={results}
              filters={filters}
              runs={runs.getMany(
                [...new Set(results.map((job) => job.runId))].filter((id) => id !== null),
              )}
            />
          )}
        </JobSelectionProvider>
      ) : total === 0 ? (
        <EmptyState icon={Sparkles} title="No jobs yet">
          Fill in your profile and preferences, then open Claude Code or Codex in this project and
          run{' '}
          <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-xs">
            /find-jobs
          </code>{' '}
          (in Codex, ask it to find jobs). Matches appear here with a fit score and a tailored
          résumé.
        </EmptyState>
      ) : (
        <EmptyState
          icon={Search}
          title={
            filters.query || filters.minScore
              ? 'No jobs match these filters'
              : `Nothing in ${JOB_VIEWS[filters.view].label.toLowerCase()}`
          }
        />
      )}
    </>
  );
}

function GroupedList({
  jobs,
  filters,
  runs,
}: {
  jobs: readonly JobSummary[];
  filters: ListFilters;
  runs: ReadonlyMap<string, SearchRun>;
}) {
  return (
    <div className="flex flex-col gap-8">
      {groupByRunOrDay(jobs).map((group) => {
        const run = group.runId ? runs.get(group.runId) : undefined;
        return (
          <section key={group.key} aria-labelledby={run ? `run-${run.id}` : `added-${group.key}`}>
            {run ? (
              <RunHeader run={run} label={group.label} shown={group.jobs.length} />
            ) : (
              <h2
                id={`added-${group.key}`}
                className="mb-3 flex items-baseline gap-2 text-sm font-semibold"
              >
                {group.label}
                <span className="text-xs font-normal text-subtle tabular-nums">
                  <span className="sr-only">, </span>
                  {group.jobs.length} added
                </span>
              </h2>
            )}
            <JobList jobs={group.jobs} filters={filters} />
          </section>
        );
      })}
    </div>
  );
}

/** One run: its saved jobs as cards, then what it dismissed, one line each with the reason. */
function RunView({
  run,
  jobs,
  filters,
}: {
  run: SearchRun;
  jobs: readonly JobSummary[];
  filters: ListFilters;
}) {
  const kept = jobs.filter((job) => job.status !== 'dismissed');
  const dismissed = jobs.filter((job) => job.status === 'dismissed');
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby={`run-${run.id}`}>
        <RunHeader run={run} label={formatDay(run.createdAt)} shown={jobs.length} expanded />
        {kept.length > 0 ? (
          <JobSelectionProvider>
            <JobList jobs={kept.toSorted(byScore)} filters={filters} />
          </JobSelectionProvider>
        ) : (
          <p className="text-sm text-muted">No saved jobs from this run match these filters.</p>
        )}
      </section>

      {dismissed.length > 0 && (
        <section aria-labelledby="run-dismissed">
          <h2 id="run-dismissed" className="mb-3 text-sm font-semibold">
            Dismissed by the agent{' '}
            <span className="text-xs font-normal text-subtle tabular-nums">{dismissed.length}</span>
          </h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {dismissed.toSorted(byScore).map((job) => (
              <li
                key={job.id}
                className="flex flex-wrap items-baseline gap-x-3 px-4 py-2.5 text-sm"
              >
                <Link href={jobHref(job.id, filters)} className="font-medium hover:underline">
                  {job.title}
                </Link>
                <span className="text-muted">{job.company}</span>
                <span className="ml-auto text-muted">{job.dismissReason ?? 'No reason given'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const byScore = (a: JobSummary, b: JobSummary) =>
  (b.assessment?.matchScore ?? -1) - (a.assessment?.matchScore ?? -1);

function JobList({ jobs, filters }: { jobs: readonly JobSummary[]; filters: ListFilters }) {
  return (
    <ul className="flex flex-col gap-3">
      {jobs.map((job) => (
        <li key={job.id}>
          <JobCard job={job} filters={filters} />
        </li>
      ))}
    </ul>
  );
}
