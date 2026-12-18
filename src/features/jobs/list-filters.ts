import type { Route } from 'next';

import type { JobFilter, JobStatus } from '@/core/jobs/schemas';
import { jobStatusSchema, JOB_STATUSES } from '@/core/jobs/schemas';

import { JOB_VIEW_KEYS, JOB_VIEWS, type JobView } from './presentation';

export const MIN_SCORES = [50, 65, 80] as const;

/** What the jobs list shows. Lives in the URL, so a job page can return to the same list. */
export interface ListFilters {
  readonly view: JobView;
  /** A single status, from older links (`?status=applied`); narrows the view. */
  readonly status?: JobStatus;
  /** One search run: every job it saved or dismissed. Overrides the view. */
  readonly run?: string;
  readonly query?: string;
  readonly minScore?: number;
  /** Absent: grouped by search run (or day), newest first. */
  readonly sort?: 'score';
}

type Params = Record<string, string | string[] | undefined>;

/** Search params are user input: anything unrecognised is ignored rather than rejected. */
export function parseListFilters(params: Params | URLSearchParams): ListFilters {
  const single = (key: string) => {
    const value = params instanceof URLSearchParams ? params.get(key) : params[key];
    return typeof value === 'string' ? value : undefined;
  };
  const view = single('view');
  const status = jobStatusSchema.safeParse(single('status'));
  const minScore = Number(single('min'));
  const run = single('run');
  return {
    view: JOB_VIEW_KEYS.includes(view as JobView) ? (view as JobView) : 'inbox',
    status: status.success ? status.data : undefined,
    run: run && /^[\w-]{1,64}$/.test(run) ? run : undefined,
    query: single('q')?.trim().slice(0, 200) || undefined,
    minScore: (MIN_SCORES as readonly number[]).includes(minScore) ? minScore : undefined,
    sort: single('sort') === 'score' ? 'score' : undefined,
  };
}

export function listQuery(filters: Partial<ListFilters>): string {
  const params = new URLSearchParams();
  if (filters.run) params.set('run', filters.run);
  else if (filters.view && filters.view !== 'inbox') params.set('view', filters.view);
  if (filters.status) params.set('status', filters.status);
  if (filters.query) params.set('q', filters.query);
  if (filters.minScore) params.set('min', String(filters.minScore));
  if (filters.sort) params.set('sort', filters.sort);
  return params.toString();
}

export function listHref(filters: Partial<ListFilters>): Route {
  const query = listQuery(filters);
  return query ? `/jobs?${query}` : '/jobs';
}

/** The service filter for a list view. A run shows everything, dismissed postings included. */
export function toJobFilter(filters: ListFilters): JobFilter {
  const statuses: readonly JobStatus[] = filters.run
    ? JOB_STATUSES
    : filters.status
      ? [filters.status]
      : JOB_VIEWS[filters.view].statuses;
  return {
    statuses: [...statuses],
    runId: filters.run,
    query: filters.query,
    minScore: filters.minScore,
    sort: filters.sort ?? 'newest',
  };
}

/** A job page link that remembers the list it was opened from. */
export function jobHref(id: string, filters?: Partial<ListFilters>): Route {
  const from = filters ? listQuery(filters) : '';
  return (from ? `/jobs/${id}?from=${encodeURIComponent(from)}` : `/jobs/${id}`) as Route;
}
