import { z } from 'zod';

export const searchRunQuerySchema = z.object({
  keywords: z.string().trim().min(1).max(120),
  location: z.string().trim().max(120).optional(),
});
export type SearchRunQuery = z.infer<typeof searchRunQuerySchema>;

export const searchRunStopSchema = z.object({
  source: z.string().min(1).max(40),
  reason: z.string().max(300),
});
export type SearchRunStop = z.infer<typeof searchRunStopSchema>;

export const createSearchRunSchema = z.object({
  queries: z.array(searchRunQuerySchema).min(1).max(20),
  sources: z.array(z.string().min(1).max(40)).min(1).max(20),
  newCount: z.int().min(0),
  knownCount: z.int().min(0),
  stoppedSources: z.array(searchRunStopSchema).default([]),
});
export type CreateSearchRunInput = z.input<typeof createSearchRunSchema>;

/** A run with what became of the postings it found, counted from the jobs table. */
export interface SearchRun {
  readonly id: string;
  readonly queries: readonly SearchRunQuery[];
  readonly sources: readonly string[];
  readonly newCount: number;
  readonly knownCount: number;
  readonly stoppedSources: readonly SearchRunStop[];
  readonly createdAt: Date;
  /** Jobs from this run that the agent saved (any status but dismissed). */
  readonly savedCount: number;
  readonly dismissedCount: number;
  /** Dismissal reasons, most frequent first. */
  readonly dismissReasons: readonly { readonly reason: string; readonly count: number }[];
}
