import { and, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';

import type { AppDatabase } from '@/core/db/client';
import { jobs, searchRuns, type SearchRunRow } from '@/core/db/schema';
import { NotFoundError } from '@/core/shared/errors';
import { createId } from '@/core/shared/ids';
import { parseInput } from '@/core/shared/validation';

import { createSearchRunSchema, type SearchRun } from './schemas';

/** How many dismissal reasons a run summary lists. */
const TOP_REASONS = 6;

export function createSearchRunService(db: AppDatabase) {
  function withOutcomes(rows: readonly SearchRunRow[]): SearchRun[] {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);

    const counts = db
      .select({
        runId: jobs.runId,
        dismissed: sql<number>`sum(${jobs.status} = 'dismissed')`,
        saved: sql<number>`sum(${jobs.status} != 'dismissed')`,
      })
      .from(jobs)
      .where(inArray(jobs.runId, ids))
      .groupBy(jobs.runId)
      .all();

    const reasons = db
      .select({ runId: jobs.runId, reason: jobs.dismissReason, count: sql<number>`count(*)` })
      .from(jobs)
      .where(
        and(inArray(jobs.runId, ids), eq(jobs.status, 'dismissed'), isNotNull(jobs.dismissReason)),
      )
      .groupBy(jobs.runId, sql`lower(${jobs.dismissReason})`)
      .orderBy(desc(sql`count(*)`))
      .all();

    return rows.map((row) => {
      const count = counts.find((entry) => entry.runId === row.id);
      return {
        ...row,
        savedCount: count?.saved ?? 0,
        dismissedCount: count?.dismissed ?? 0,
        dismissReasons: reasons
          .filter((entry) => entry.runId === row.id && entry.reason)
          .slice(0, TOP_REASONS)
          .map((entry) => ({ reason: entry.reason ?? '', count: entry.count })),
      };
    });
  }

  function withOutcome(row: SearchRunRow): SearchRun {
    const [run] = withOutcomes([row]);
    if (!run) throw new Error(`Search run ${row.id} vanished while being read`);
    return run;
  }

  return {
    create(input: unknown): SearchRun {
      const values = parseInput(createSearchRunSchema, input);
      const row = db
        .insert(searchRuns)
        .values({ id: createId(), ...values })
        .returning()
        .get();
      return withOutcome(row);
    },

    get(id: string): SearchRun {
      const row = db.select().from(searchRuns).where(eq(searchRuns.id, id)).get();
      if (!row) throw new NotFoundError('Search run', id);
      return withOutcome(row);
    },

    /** Runs by id, for headings in the jobs list; unknown ids are left out. */
    getMany(ids: readonly string[]): Map<string, SearchRun> {
      if (ids.length === 0) return new Map();
      const rows = db
        .select()
        .from(searchRuns)
        .where(inArray(searchRuns.id, [...ids]))
        .all();
      return new Map(withOutcomes(rows).map((run) => [run.id, run]));
    },

    recent(limit = 10): SearchRun[] {
      return withOutcomes(
        db.select().from(searchRuns).orderBy(desc(searchRuns.createdAt)).limit(limit).all(),
      );
    },
  };
}

export type SearchRunService = ReturnType<typeof createSearchRunService>;
