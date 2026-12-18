'use server';

import { z } from 'zod';

import { getServices } from '@/core/container';
import { jobStatusSchema } from '@/core/jobs/schemas';
import { parseInput } from '@/core/shared/validation';

import type { ActionState } from '../forms/action-state';
import { runAction } from '../forms/run-action';

const idSchema = z.string().min(1).max(64);

const pathsFor = (id: string) => ['/jobs', `/jobs/${id}`, '/resumes'];

export async function updateJobStatusAction(id: unknown, status: unknown): Promise<ActionState> {
  return runAction(
    () =>
      getServices().jobs.updateStatus(
        parseInput(idSchema, id),
        parseInput(jobStatusSchema, status),
      ),
    { revalidate: pathsFor(String(id)) },
  );
}

export async function updateJobNotesAction(
  id: unknown,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const notes = formData.get('notes');
  return runAction(
    () =>
      getServices().jobs.updateNotes(
        parseInput(idSchema, id),
        typeof notes === 'string' ? notes : '',
      ),
    { revalidate: pathsFor(String(id)), success: 'Notes saved.' },
  );
}

export async function updateJobApplicationAction(
  id: unknown,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const field = (name: string) => {
    const value = formData.get(name);
    return typeof value === 'string' ? value : '';
  };
  return runAction(
    () =>
      getServices().jobs.updateApplication(parseInput(idSchema, id), {
        coverLetter: field('coverLetter'),
        pitch: field('pitch'),
      }),
    { revalidate: pathsFor(String(id)), success: 'Application saved.' },
  );
}

export async function deleteJobAction(id: unknown): Promise<ActionState> {
  return runAction(
    () => {
      getServices().jobs.remove(parseInput(idSchema, id));
    },
    {
      revalidate: ['/jobs', '/resumes'],
    },
  );
}

export async function updateJobsStatusAction(ids: unknown, status: unknown): Promise<ActionState> {
  const parsedIds = parseInput(z.array(idSchema).min(1).max(500), ids);
  return runAction(
    () => getServices().jobs.updateStatusMany(parsedIds, parseInput(jobStatusSchema, status)),
    { revalidate: ['/jobs', '/resumes'] },
  );
}
