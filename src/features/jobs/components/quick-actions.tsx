'use client';

import { Bookmark, Send, Undo2, X } from 'lucide-react';
import { useTransition } from 'react';

import type { JobStatus } from '@/core/jobs/schemas';
import { Button } from '@/ui/button';

import { updateJobStatusAction } from '../actions';

interface Action {
  readonly status: JobStatus;
  readonly label: string;
  readonly icon: typeof Bookmark;
  readonly variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}

/** The next steps that make sense from each status; the full list stays in the status select. */
const NEXT: Readonly<Partial<Record<JobStatus, readonly Action[]>>> = {
  new: [
    { status: 'saved', label: 'Shortlist', icon: Bookmark },
    { status: 'dismissed', label: 'Not for me', icon: X, variant: 'ghost' },
  ],
  saved: [
    { status: 'applied', label: 'Mark applied', icon: Send },
    { status: 'dismissed', label: 'Not for me', icon: X, variant: 'ghost' },
  ],
  dismissed: [{ status: 'new', label: 'Restore', icon: Undo2, variant: 'ghost' }],
  rejected: [{ status: 'new', label: 'Restore', icon: Undo2, variant: 'ghost' }],
};

/** One-click triage buttons for a job card or the job page. */
export function QuickActions({
  jobId,
  status,
  compact = false,
}: {
  jobId: string;
  status: JobStatus;
  /** Icon-only buttons, for cards. */
  compact?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const actions = NEXT[status] ?? [];
  if (actions.length === 0) return null;

  return (
    <div className="flex items-center gap-1">
      {actions.map(({ status: next, label, icon: Icon, variant = 'secondary' }) => (
        <Button
          key={next}
          size={compact ? 'icon' : 'sm'}
          variant={compact ? 'ghost' : variant}
          disabled={pending}
          title={label}
          aria-label={compact ? label : undefined}
          onClick={() => {
            startTransition(async () => {
              await updateJobStatusAction(jobId, next);
            });
          }}
        >
          <Icon aria-hidden />
          {!compact && label}
        </Button>
      ))}
    </div>
  );
}
