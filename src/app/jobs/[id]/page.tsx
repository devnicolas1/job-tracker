import {
  ArrowLeft,
  Briefcase,
  Building2,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Download,
  ExternalLink,
  FileText,
  Globe,
  MapPin,
  Wallet,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

import { getServices } from '@/core/container';
import type { Job } from '@/core/jobs/schemas';
import { NotFoundError } from '@/core/shared/errors';
import { ApplicationForm } from '@/features/jobs/components/application-form';
import { CopyPromptButton } from '@/features/jobs/components/copy-prompt-button';
import { DeleteJobButton } from '@/features/jobs/components/delete-job-button';
import { JobPager } from '@/features/jobs/components/job-pager';
import { NotesForm } from '@/features/jobs/components/notes-form';
import { QuickActions } from '@/features/jobs/components/quick-actions';
import { ScoreBadge } from '@/features/jobs/components/score-badge';
import { StatusSelect } from '@/features/jobs/components/status-select';
import {
  jobHref,
  listHref,
  parseListFilters,
  toJobFilter,
  type ListFilters,
} from '@/features/jobs/list-filters';
import {
  displaySeniority,
  formatSalary,
  formatWhen,
  groupByRunOrDay,
} from '@/features/jobs/presentation';
import { tailoringPrompt } from '@/features/jobs/tailoring-prompt';
import { formatRelative, humanize } from '@/lib/format';
import { buttonClasses } from '@/ui/button';
import { Card, CardBody, CardHeader } from '@/ui/card';
import { EmptyState } from '@/ui/empty-state';
import { Tabs } from '@/ui/tabs';

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function findJob(id: string): Job {
  try {
    return getServices().jobs.get(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = findJob((await params).id);
  return { title: `${job.title} — ${job.company}` };
}

const LANGUAGE_NAMES = { en: 'English', pt: 'Portuguese' } as const;

/** The list the job was opened from (`?from=view%3Dsaved`), or the inbox. */
async function listContext(searchParams: Props['searchParams']): Promise<ListFilters> {
  const from = (await searchParams).from;
  return parseListFilters(new URLSearchParams(typeof from === 'string' ? from : ''));
}

/** Neighbours of a job in a list, in the order the list shows them. */
function neighbours(id: string, filters: ListFilters) {
  const listed = getServices().jobs.list(toJobFilter(filters));
  const ids = (
    filters.sort === 'score' ? listed : groupByRunOrDay(listed).flatMap((group) => group.jobs)
  ).map((job) => job.id);
  const index = ids.indexOf(id);
  if (index === -1) return {};
  const at = (offset: number) => {
    const neighbour = ids[index + offset];
    return neighbour ? jobHref(neighbour, filters) : undefined;
  };
  return {
    previous: at(-1),
    next: at(1),
    position: `${String(index + 1)} of ${String(ids.length)}`,
  };
}

export default async function JobPage({ params, searchParams }: Props) {
  const job = findJob((await params).id);
  const filters = await listContext(searchParams);
  const services = getServices();
  services.jobs.markViewed(job.id);

  const resumeUrl = `/jobs/${job.id}/resume`;
  const prompt = tailoringPrompt(job.id);
  const resumeStatus =
    job.tailoredResume && (await services.tailoredResumes.status(job.tailoredResume));
  const pager = neighbours(job.id, filters);
  const salary = formatSalary(job.salary);
  const seniority = displaySeniority(job.seniority);

  const facts: { icon: typeof Globe; label: string; value: string }[] = [
    job.workplaceType && { icon: Globe, label: 'Workplace', value: humanize(job.workplaceType) },
    job.employmentType && {
      icon: Briefcase,
      label: 'Employment',
      value: humanize(job.employmentType),
    },
    salary && { icon: Wallet, label: 'Salary', value: salary },
    seniority && { icon: Briefcase, label: 'Seniority', value: seniority },
    {
      icon: CalendarDays,
      label: job.postedAt ? 'Posted' : 'Found',
      value: `${job.postedAt ? 'Posted' : 'Found'} ${formatWhen(job.postedAt ?? job.createdAt)}`,
    },
  ].filter((fact) => Boolean(fact)) as { icon: typeof Globe; label: string; value: string }[];

  const overview = (
    <div className="flex flex-col gap-6">
      {job.dismissReason && job.status === 'dismissed' && (
        <p className="rounded-lg border border-border bg-surface-muted px-4 py-3 text-sm">
          <span className="font-medium">The agent dismissed this posting:</span> {job.dismissReason}
        </p>
      )}
      {job.assessment && (
        <Card>
          <CardHeader title="Fit analysis" />
          <CardBody className="flex flex-col gap-5">
            <p className="leading-relaxed">{job.assessment.matchSummary}</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <InsightList title="Strengths" items={job.assessment.strengths} tone="success" />
              <InsightList title="Gaps" items={job.assessment.gaps} tone="warning" />
            </div>
          </CardBody>
        </Card>
      )}
      {job.description ? (
        <Card>
          <CardHeader title="Job description" />
          <CardBody>
            <div className="max-w-prose leading-relaxed whitespace-pre-line text-muted">
              {job.description}
            </div>
          </CardBody>
        </Card>
      ) : (
        !job.assessment && (
          <EmptyState icon={FileText} title="No description saved">
            Open the posting to read it on {humanize(job.source)}.
          </EmptyState>
        )
      )}
      <p className="text-xs text-subtle">
        From {humanize(job.source)}
        {job.language && ` · written in ${LANGUAGE_NAMES[job.language]}`} · found{' '}
        {formatRelative(job.createdAt)} · status changed {formatRelative(job.statusChangedAt)}
        {job.runId && (
          <>
            {' · '}
            <Link href={listHref({ run: job.runId })} className="text-accent hover:underline">
              see the search that found it
            </Link>
          </>
        )}
      </p>
    </div>
  );

  const resume = (
    <Card>
      <CardHeader
        title="Tailored résumé"
        description={
          resumeStatus === 'ready'
            ? 'Your résumé, with its text adapted to this posting.'
            : undefined
        }
        actions={
          resumeStatus === 'ready' && (
            <>
              <CopyPromptButton prompt={prompt} label="Re-tailor" variant="ghost" />
              <a
                href={resumeUrl}
                target="_blank"
                rel="noreferrer"
                className={buttonClasses({ size: 'sm' })}
              >
                <ExternalLink aria-hidden /> Open
              </a>
              <a
                href={`${resumeUrl}?download=1`}
                className={buttonClasses({ size: 'sm', variant: 'primary' })}
              >
                <Download aria-hidden /> Download PDF
              </a>
            </>
          )
        }
      />
      <CardBody>
        {resumeStatus === 'ready' ? (
          <iframe
            src={resumeUrl}
            title={`Tailored résumé for ${job.title}`}
            loading="lazy"
            className="aspect-[1/1.414] w-full rounded-lg border border-border bg-white"
          />
        ) : resumeStatus ? (
          <EmptyState
            icon={CircleAlert}
            title="Tailored résumé is out of date"
            action={
              <CopyPromptButton prompt={prompt} label="Copy tailoring prompt" variant="primary" />
            }
          >
            {resumeStatus === 'base-missing'
              ? 'The base résumé it was made from was removed.'
              : 'Your base résumé was replaced after this was tailored, so its edits no longer line up.'}{' '}
            Copy the prompt and paste it into Claude Code or Codex, in this project, to tailor it
            again.
          </EmptyState>
        ) : (
          <EmptyState
            icon={FileText}
            title="No tailored résumé"
            action={
              <CopyPromptButton prompt={prompt} label="Copy tailoring prompt" variant="primary" />
            }
          >
            The agent writes one for strong matches. To get one for this job, copy the prompt and
            paste it into Claude Code or Codex, in this project.
          </EmptyState>
        )}
      </CardBody>
    </Card>
  );

  const application = (
    <Card>
      <CardHeader
        title="Application"
        description={
          job.coverLetter || job.pitch
            ? 'Drafted from your profile for this posting. Review and edit, then copy into the application.'
            : undefined
        }
      />
      <CardBody>
        <ApplicationForm
          jobId={job.id}
          coverLetter={job.coverLetter}
          pitch={job.pitch}
          draftPrompt={prompt}
        />
      </CardBody>
    </Card>
  );

  const notes = (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader
          title="Notes"
          description="Only yours: the agent reads them but never writes here."
        />
        <CardBody>
          <NotesForm jobId={job.id} notes={job.notes} />
        </CardBody>
      </Card>
      <div className="flex justify-end">
        <DeleteJobButton jobId={job.id} returnTo={listHref(filters)} />
      </div>
    </div>
  );

  const hasApplication = Boolean(job.coverLetter ?? job.pitch);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <Link
          href={listHref(filters)}
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-text"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back to list
        </Link>
        <JobPager {...pager} />
      </div>

      <header className="mb-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-start gap-4">
          <ScoreBadge score={job.assessment?.matchScore} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
              <span className="flex items-center gap-1.5">
                <Building2 className="size-4" aria-hidden /> {job.company}
              </span>
              {job.location && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-4" aria-hidden /> {job.location}
                </span>
              )}
            </p>
            {facts.length > 0 && (
              <ul aria-label="Key facts" className="mt-3 flex flex-wrap gap-1.5">
                {facts.map(({ icon: Icon, label, value }) => (
                  <li
                    key={label}
                    title={label}
                    className="inline-flex items-center gap-1.5 rounded-md bg-surface-muted px-2 py-1 text-xs font-medium"
                  >
                    <Icon className="size-3.5 text-subtle" aria-hidden />
                    {value}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
          <StatusSelect jobId={job.id} status={job.status} />
          <QuickActions jobId={job.id} status={job.status} />
          <a
            href={job.url}
            target="_blank"
            rel="noreferrer"
            className={buttonClasses({ variant: 'primary', size: 'sm', className: 'ml-auto' })}
          >
            View posting <ExternalLink aria-hidden />
          </a>
        </div>
      </header>

      <Tabs
        label="Job sections"
        items={[
          { id: 'overview', label: 'Overview', content: overview },
          {
            id: 'resume',
            label: 'Résumé',
            hint: resumeStatus === 'ready' ? 'ready' : resumeStatus ? 'outdated' : undefined,
            content: resume,
          },
          {
            id: 'application',
            label: 'Application',
            hint: hasApplication ? 'drafted' : undefined,
            content: application,
          },
          { id: 'notes', label: 'Notes', hint: job.notes ? '•' : undefined, content: notes },
        ]}
      />
    </>
  );
}

function InsightList({
  title,
  items,
  tone,
}: {
  title: string;
  items: readonly string[];
  tone: 'success' | 'warning';
}): ReactNode {
  if (items.length === 0) return null;
  const Icon = tone === 'success' ? CircleCheck : CircleAlert;
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold tracking-wide text-subtle uppercase">{title}</h3>
      <ul className="flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <Icon
              className={
                tone === 'success'
                  ? 'mt-0.5 size-4 shrink-0 text-success'
                  : 'mt-0.5 size-4 shrink-0 text-warning'
              }
              aria-hidden
            />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
