'use client';

import { CircleCheck, PenLine } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/ui/button';
import { CopyButton } from '@/ui/copy-button';
import { Textarea } from '@/ui/field';
import { SubmitButton } from '@/ui/submit-button';

import { useFormAction } from '../../forms/use-form-action';
import { updateJobApplicationAction } from '../actions';
import { CopyPromptButton } from './copy-prompt-button';

/**
 * The cover letter and "why me" pitch the agent drafted, editable before applying, each with a
 * copy button for pasting into the application form. With neither drafted, it offers the agent
 * prompt first and keeps the empty fields out of the way until asked for.
 */
export function ApplicationForm({
  jobId,
  coverLetter,
  pitch,
  draftPrompt,
}: {
  jobId: string;
  coverLetter: string | null;
  pitch: string | null;
  /** Prompt that asks the agent to draft both. */
  draftPrompt: string;
}) {
  const { state, pending, onSubmit } = useFormAction(updateJobApplicationAction.bind(null, jobId));
  const [pitchText, setPitchText] = useState(pitch ?? '');
  const [letterText, setLetterText] = useState(coverLetter ?? '');
  const [writing, setWriting] = useState(Boolean(pitch ?? coverLetter));

  if (!writing) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-muted">
          No cover letter or pitch yet. The agent drafts them for strong matches; to get them for
          this job, copy the prompt and paste it into Claude Code or Codex, in this project.
        </p>
        <div className="flex flex-wrap gap-2">
          <CopyPromptButton prompt={draftPrompt} label="Copy drafting prompt" variant="primary" />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setWriting(true);
            }}
          >
            <PenLine aria-hidden /> Write my own
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <TextBlock
        id="job-pitch"
        label="Why are you the best pick for this role?"
        name="pitch"
        value={pitchText}
        onChange={setPitchText}
        rows={5}
        maxLength={3000}
        placeholder="A short answer for the application form's “why you?” question."
      />
      <TextBlock
        id="job-cover-letter"
        label="Cover letter"
        name="coverLetter"
        value={letterText}
        onChange={setLetterText}
        rows={14}
        maxLength={8000}
        placeholder="Written for this posting, from your profile."
      />
      <div className="flex items-center justify-end gap-3">
        {state.status === 'success' && !pending && (
          <span role="status" className="flex items-center gap-1.5 text-sm text-success">
            <CircleCheck className="size-4" aria-hidden /> {state.message}
          </span>
        )}
        {state.status === 'error' && (
          <span role="alert" className="text-sm text-danger">
            {state.message}
          </span>
        )}
        <SubmitButton pending={pending} variant="secondary" size="sm">
          Save
        </SubmitButton>
      </div>
    </form>
  );
}

function TextBlock({
  id,
  label,
  value,
  onChange,
  ...props
}: {
  id: string;
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  rows: number;
  maxLength: number;
  placeholder: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <CopyButton text={value} />
      </div>
      <Textarea
        id={id}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        {...props}
      />
    </div>
  );
}
