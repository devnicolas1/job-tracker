'use client';

import { Search } from 'lucide-react';
import { useRef } from 'react';

import { Button } from '@/ui/button';
import { Input, Select } from '@/ui/field';

import { MIN_SCORES, type ListFilters } from '../list-filters';

/**
 * A plain GET form, so filters live in the URL and work without JavaScript. With it, the
 * selects apply as soon as they change; the search box applies on Enter.
 */
export function JobFilters({ filters }: { filters: ListFilters }) {
  const form = useRef<HTMLFormElement>(null);
  const submit = () => form.current?.requestSubmit();

  return (
    <form ref={form} action="/jobs" className="flex flex-wrap gap-2" role="search">
      {filters.run ? (
        <input type="hidden" name="run" value={filters.run} />
      ) : (
        filters.view !== 'inbox' && <input type="hidden" name="view" value={filters.view} />
      )}
      {filters.status && <input type="hidden" name="status" value={filters.status} />}
      <div className="relative min-w-56 flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
          aria-hidden
        />
        <Input
          name="q"
          type="search"
          defaultValue={filters.query}
          placeholder="Search title, company, stack, fit notes…"
          aria-label="Search jobs"
          className="w-full pl-9"
        />
      </div>
      <Select
        name="min"
        defaultValue={filters.minScore ?? ''}
        aria-label="Minimum fit score"
        className="w-auto"
        onChange={submit}
      >
        <option value="">Any score</option>
        {MIN_SCORES.map((score) => (
          <option key={score} value={score}>
            {score}+ fit
          </option>
        ))}
      </Select>
      <Select
        name="sort"
        defaultValue={filters.sort ?? ''}
        aria-label="Order"
        className="w-auto"
        onChange={submit}
      >
        <option value="">By search run</option>
        <option value="score">Best match</option>
      </Select>
      <Button type="submit" variant="ghost" className="sr-only focus:not-sr-only">
        Apply
      </Button>
    </form>
  );
}
