import type { JobStatus, JobSummary } from '@/core/jobs/schemas';
import { dayKey, formatDay, formatRelative, formatShortDate } from '@/lib/format';
import type { Tone } from '@/ui/badge';

export const STATUS_META: Readonly<Record<JobStatus, { label: string; tone: Tone }>> = {
  new: { label: 'New', tone: 'accent' },
  saved: { label: 'Saved', tone: 'neutral' },
  applied: { label: 'Applied', tone: 'warning' },
  interviewing: { label: 'Interviewing', tone: 'warning' },
  offer: { label: 'Offer', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  dismissed: { label: 'Dismissed', tone: 'neutral' },
};

/** Tabs on the jobs page: the active pipeline first, closed outcomes after. */
export const STATUS_TABS: readonly JobStatus[] = [
  'new',
  'saved',
  'applied',
  'interviewing',
  'offer',
  'rejected',
  'dismissed',
];

/**
 * Tabs on the jobs page. Each groups statuses by what you do with them: triage the inbox, decide on
 * the shortlist, follow up on the pipeline. `closed` holds the outcomes you rarely revisit.
 */
export const JOB_VIEWS = {
  inbox: { label: 'Inbox', statuses: ['new'] },
  saved: { label: 'Shortlist', statuses: ['saved'] },
  pipeline: { label: 'Pipeline', statuses: ['applied', 'interviewing', 'offer'] },
  closed: { label: 'Closed', statuses: ['rejected', 'dismissed'] },
  all: { label: 'All', statuses: ['new', 'saved', 'applied', 'interviewing', 'offer', 'rejected'] },
} as const satisfies Record<string, { label: string; statuses: readonly JobStatus[] }>;
export type JobView = keyof typeof JOB_VIEWS;
export const JOB_VIEW_KEYS = Object.keys(JOB_VIEWS) as JobView[];

/** Short word for a score band, shown next to the number. */
export function scoreLabel(score: number): string {
  if (score >= 80) return 'Strong';
  if (score >= 65) return 'Good';
  if (score >= 50) return 'Stretch';
  return 'Weak';
}

export const SCORE_BANDS_HINT = 'Fit score bands: 80+ strong · 65–79 good · 50–64 stretch';

/** Job-board seniority labels, trimmed; LinkedIn's "Not Applicable" means nothing to show. */
export function displaySeniority(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const cleaned = value.replace(/\s+level$/i, '').trim();
  if (/^(not applicable|n\/a|none|unknown)$/i.test(cleaned)) return undefined;
  return cleaned;
}

const CURRENCY_SYMBOLS: Readonly<Record<string, string>> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  BRL: 'R$',
  CAD: 'CA$',
  AUD: 'A$',
};
const PERIODS: Readonly<Record<string, string>> = {
  yearly: '/yr',
  annual: '/yr',
  annually: '/yr',
  year: '/yr',
  monthly: '/mo',
  month: '/mo',
  hourly: '/h',
  hour: '/h',
  weekly: '/wk',
  daily: '/day',
};

/** `1500` → "1.5k", `140000` → "140k", `135k` → "135k". */
function compactAmount(raw: string): string {
  const match = /^(\d+(?:[.,]\d+)?)\s*(k)?$/i.exec(raw.trim());
  if (!match?.[1]) return raw.trim();
  if (match[2]) return `${match[1]}k`;
  const value = Number(match[1].replace(',', '.'));
  if (value < 1000) return String(value);
  const thousands = value / 1000;
  return `${Number.isInteger(thousands) ? String(thousands) : thousands.toFixed(1)}k`;
}

/**
 * "EUR · 5500–7000 · monthly" → "€5.5–7k/mo", "USD 100000–140000" → "$100–140k". Anything it
 * does not recognise is returned unchanged.
 */
export function formatSalary(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const parts = value.split(/\s*·\s*|\s+(?=\d)/).filter(Boolean);
  const currency = parts.find((part) => /^[A-Z]{3}$/.test(part));
  const range = parts.find((part) => /\d/.test(part));
  const period = parts.find((part) => part.toLowerCase() in PERIODS);
  if (!range) return value;

  const bounds = range.split(/\s*[–-]\s*/).map(compactAmount);
  const unit = (bound: string) => (bound.endsWith('k') ? 'k' : '');
  const [low, high] = bounds;
  const text =
    low && high && unit(low) === unit(high) && unit(low)
      ? `${low.slice(0, -1)}–${high}`
      : bounds.join('–');
  const symbol = currency ? (CURRENCY_SYMBOLS[currency] ?? `${currency} `) : '';
  return `${symbol}${text}${period ? (PERIODS[period.toLowerCase()] ?? '') : ''}`;
}

/** Recent dates as "3 days ago"; older ones as a date, which is easier to compare. */
export function formatWhen(date: Date | string, now = new Date()): string {
  const age = now.getTime() - new Date(date).getTime();
  return age < 7 * 24 * 3600 * 1000 ? formatRelative(date, now) : formatShortDate(date, now);
}

export function scoreTone(score: number): Tone {
  if (score >= 80) return 'success';
  if (score >= 65) return 'accent';
  if (score >= 50) return 'warning';
  return 'danger';
}

export interface JobDayGroup<T> {
  readonly key: string;
  readonly label: string;
  readonly jobs: readonly T[];
}

/**
 * Splits jobs by the local day they were added, newest day first; within a day, best match
 * first. Expects `jobs` newest first, as `list({ sort: 'newest' })` returns them.
 */
export function groupByDayAdded<T extends Pick<JobSummary, 'createdAt' | 'assessment'>>(
  jobs: readonly T[],
  now = new Date(),
): JobDayGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const job of jobs) {
    const key = dayKey(job.createdAt);
    const group = groups.get(key);
    if (group) group.push(job);
    else groups.set(key, [job]);
  }
  const score = (job: T) => job.assessment?.matchScore ?? -1;
  return [...groups].map(([key, members]) => ({
    key,
    label: formatDay(members[0]?.createdAt ?? key, now),
    jobs: members.toSorted((a, b) => score(b) - score(a)),
  }));
}

export interface JobGroup<T> {
  readonly key: string;
  /** Set when every job in the group came from one search run. */
  readonly runId?: string;
  readonly label: string;
  readonly jobs: readonly T[];
}

/**
 * Like {@link groupByDayAdded}, but jobs found by a recorded search run are grouped by that run,
 * so each group answers "what did this search turn up?". Older jobs fall back to their day.
 */
export function groupByRunOrDay<T extends Pick<JobSummary, 'createdAt' | 'assessment' | 'runId'>>(
  jobs: readonly T[],
  now = new Date(),
): JobGroup<T>[] {
  const groups = new Map<string, { runId?: string; jobs: T[] }>();
  for (const job of jobs) {
    const key = job.runId ? `run-${job.runId}` : `day-${dayKey(job.createdAt)}`;
    const group = groups.get(key);
    if (group) group.jobs.push(job);
    else groups.set(key, { runId: job.runId ?? undefined, jobs: [job] });
  }
  const score = (job: T) => job.assessment?.matchScore ?? -1;
  return [...groups].map(([key, group]) => ({
    key,
    runId: group.runId,
    label: formatDay(group.jobs[0]?.createdAt ?? new Date(), now),
    jobs: group.jobs.toSorted((a, b) => score(b) - score(a)),
  }));
}
