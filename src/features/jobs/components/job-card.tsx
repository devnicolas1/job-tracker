import { Building2, CircleAlert, CircleCheck, FileText, MapPin } from 'lucide-react';
import Link from 'next/link';

import type { JobSummary } from '@/core/jobs/schemas';
import { humanize } from '@/lib/format';
import { Badge } from '@/ui/badge';

import { jobHref, type ListFilters } from '../list-filters';
import { displaySeniority, formatSalary, formatWhen, STATUS_META } from '../presentation';
import { JobSelectCheckbox } from './job-selection';
import { QuickActions } from './quick-actions';
import { ScoreBadge } from './score-badge';

export function JobCard({ job, filters }: { job: JobSummary; filters?: ListFilters }) {
  const unseen = !job.viewedAt && job.status === 'new';
  const strength = job.assessment?.strengths[0];
  const gap = job.assessment?.gaps[0];
  const seniority = displaySeniority(job.seniority);
  const salary = formatSalary(job.salary);

  return (
    <article className="group relative flex gap-3 rounded-xl border border-border bg-surface p-4 shadow-xs transition-colors hover:border-border-strong">
      <div className="relative z-10 flex flex-col items-center gap-3">
        <ScoreBadge score={job.assessment?.matchScore} showLabel />
        <JobSelectCheckbox jobId={job.id} label={job.title} />
      </div>

      <div className="min-w-0 flex-1">
        <h2 className="flex items-start gap-2 leading-snug font-semibold">
          {unseen && (
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" title="Not opened yet">
              <span className="sr-only">Unseen: </span>
            </span>
          )}
          {/* Stretched link: the whole card is clickable, inner controls stay interactive. */}
          <Link
            href={jobHref(job.id, filters)}
            className="after:absolute after:inset-0 after:rounded-xl"
          >
            {job.title}
          </Link>
        </h2>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-muted">
          <span className="flex items-center gap-1">
            <Building2 className="size-3.5" aria-hidden />
            {job.company}
          </span>
          {job.location && (
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden />
              {job.location}
            </span>
          )}
        </p>

        {job.status === 'dismissed' && job.dismissReason ? (
          <p className="mt-2 text-sm text-muted">
            <span className="font-medium text-text">Dismissed:</span> {job.dismissReason}
          </p>
        ) : (
          (strength ?? gap) && (
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {strength && (
                <li className="flex gap-1.5">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                  <span className="line-clamp-1">{strength}</span>
                </li>
              )}
              {gap && (
                <li className="flex gap-1.5">
                  <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                  <span className="line-clamp-1">{gap}</span>
                </li>
              )}
            </ul>
          )
        )}

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {job.status !== 'new' && (
            <Badge tone={STATUS_META[job.status].tone}>{STATUS_META[job.status].label}</Badge>
          )}
          {job.workplaceType && <Badge>{humanize(job.workplaceType)}</Badge>}
          {seniority && <Badge>{seniority}</Badge>}
          {salary && <Badge tone="success">{salary}</Badge>}
          {job.hasTailoredResume && (
            <Badge tone="accent">
              <FileText aria-hidden /> Résumé ready
            </Badge>
          )}
          <span className="ml-auto text-xs text-subtle">
            {job.postedAt
              ? `Posted ${formatWhen(job.postedAt)}`
              : `Found ${formatWhen(job.createdAt)}`}
          </span>
        </div>
      </div>

      <div className="relative z-10 shrink-0 self-start opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
        <QuickActions jobId={job.id} status={job.status} compact />
      </div>
    </article>
  );
}
