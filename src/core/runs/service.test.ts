import { beforeEach, describe, expect, it } from 'vitest';

import type { Services } from '@/core/container';
import { createTestServices, samplePosting } from '@/core/testing/fixtures';

describe('search run service', () => {
  let services: Services;
  beforeEach(() => {
    services = createTestServices();
  });

  const createRun = () =>
    services.runs.create({
      queries: [{ keywords: 'TypeScript', location: 'Brazil' }],
      sources: ['linkedin'],
      newCount: 4,
      knownCount: 2,
      stoppedSources: [{ source: 'remotar', reason: 'rate limited' }],
    });

  it('counts what became of the postings a run found', async () => {
    const { jobs, runs } = services;
    const run = createRun();
    await jobs.save(samplePosting, { runId: run.id });
    const posting = (externalId: string) => ({
      source: 'linkedin',
      externalId,
      url: `https://www.linkedin.com/jobs/view/${externalId}/`,
      title: 'Java Engineer',
      company: 'Initech',
    });
    jobs.dismiss(
      [
        { ...posting('2'), reason: 'Wrong stack' },
        { ...posting('3'), reason: 'wrong stack' },
        { ...posting('4'), reason: 'On-site only' },
      ],
      { runId: run.id },
    );

    expect(runs.get(run.id)).toMatchObject({
      newCount: 4,
      knownCount: 2,
      savedCount: 1,
      dismissedCount: 3,
      stoppedSources: [{ source: 'remotar', reason: 'rate limited' }],
      dismissReasons: [
        { reason: expect.stringMatching(/wrong stack/i) as unknown, count: 2 },
        { reason: 'On-site only', count: 1 },
      ],
    });
    expect(jobs.list({ runId: run.id, statuses: ['dismissed'] })).toHaveLength(3);
  });

  it('keeps the run that first found a job when a later run refreshes it', async () => {
    const { jobs } = services;
    const first = createRun();
    const second = createRun();
    const { job } = await jobs.save(samplePosting, { runId: first.id });
    await jobs.save(samplePosting, { runId: second.id });

    expect(jobs.get(job.id).runId).toBe(first.id);
  });
});

describe('job triage', () => {
  let services: Services;
  beforeEach(() => {
    services = createTestServices();
  });

  it('stores dismissal reasons apart from the notes', () => {
    const { jobs } = services;
    jobs.dismiss([{ ...samplePosting, reason: 'Needs Go' }]);
    const [job] = jobs.list({ statuses: ['dismissed'] });

    expect(job).toMatchObject({ dismissReason: 'Needs Go', notes: null });
  });

  it('marks a job seen once, and counts unseen new jobs', async () => {
    const { jobs } = services;
    const { job } = await jobs.save(samplePosting);
    expect(jobs.countUnseen()).toBe(1);

    jobs.markViewed(job.id);
    const viewedAt = jobs.get(job.id).viewedAt;
    jobs.markViewed(job.id);

    expect(jobs.countUnseen()).toBe(0);
    expect(jobs.get(job.id).viewedAt).toEqual(viewedAt);
  });

  it('moves several jobs at once and searches the assessment', async () => {
    const { jobs } = services;
    const { job: first } = await jobs.save({
      ...samplePosting,
      assessment: { matchScore: 80, matchSummary: 'Strong Postgres overlap.' },
    });
    const { job: second } = await jobs.save({ ...samplePosting, externalId: '4000000002' });

    expect(jobs.updateStatusMany([first.id, second.id], 'saved')).toBe(2);
    expect(jobs.list({ statuses: ['saved'], query: 'postgres' }).map((job) => job.id)).toEqual([
      first.id,
    ]);
  });
});
