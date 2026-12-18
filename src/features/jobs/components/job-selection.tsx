'use client';

import { Bookmark, Send, X } from 'lucide-react';
import { createContext, use, useState, useTransition, type ReactNode } from 'react';

import type { JobStatus } from '@/core/jobs/schemas';
import { Button } from '@/ui/button';

import { updateJobsStatusAction } from '../actions';

interface Selection {
  readonly selected: ReadonlySet<string>;
  toggle(id: string): void;
}

const SelectionContext = createContext<Selection | null>(null);

/**
 * Lets the user tick several job cards and move them in one go. The bar appears only while
 * something is selected, so the list looks unchanged until a checkbox is used.
 */
export function JobSelectionProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };

  const move = (status: JobStatus) => {
    startTransition(async () => {
      const result = await updateJobsStatusAction([...selected], status);
      if (result.status === 'error') setError(result.message);
      else {
        setError(undefined);
        setSelected(new Set());
      }
    });
  };

  return (
    <SelectionContext value={{ selected, toggle }}>
      {children}
      {selected.size > 0 && (
        <div
          role="toolbar"
          aria-label="Selected jobs"
          className="sticky bottom-4 z-30 mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 shadow-lg"
        >
          <span className="mr-auto text-sm font-medium tabular-nums">
            {selected.size} selected
            {error && <span className="ml-3 text-danger">{error}</span>}
          </span>
          <Button
            size="sm"
            disabled={pending}
            onClick={() => {
              move('saved');
            }}
          >
            <Bookmark aria-hidden /> Shortlist
          </Button>
          <Button
            size="sm"
            disabled={pending}
            onClick={() => {
              move('applied');
            }}
          >
            <Send aria-hidden /> Mark applied
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={pending}
            onClick={() => {
              move('dismissed');
            }}
          >
            <X aria-hidden /> Dismiss
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={() => {
              setSelected(new Set());
            }}
          >
            Clear
          </Button>
        </div>
      )}
    </SelectionContext>
  );
}

export function JobSelectCheckbox({ jobId, label }: { jobId: string; label: string }) {
  const selection = use(SelectionContext);
  if (!selection) return null;
  return (
    <input
      type="checkbox"
      aria-label={`Select ${label}`}
      checked={selection.selected.has(jobId)}
      onChange={() => {
        selection.toggle(jobId);
      }}
      className="size-4 cursor-pointer accent-accent"
    />
  );
}
