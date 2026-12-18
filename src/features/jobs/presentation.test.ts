import { describe, expect, it } from 'vitest';

import { displaySeniority, formatSalary, groupByDayAdded, groupByRunOrDay } from './presentation';

const now = new Date(2026, 9, 28, 15, 0);
const job = (id: string, createdAt: Date, matchScore?: number) => ({
  id,
  createdAt,
  assessment:
    matchScore === undefined ? null : { matchScore, matchSummary: '', strengths: [], gaps: [] },
});

describe('groupByDayAdded', () => {
  it('groups by local day added, newest day first and best match first within a day', () => {
    const groups = groupByDayAdded(
      [
        job('a', new Date(2026, 9, 28, 9, 0), 60),
        job('b', new Date(2026, 9, 28, 0, 5)),
        job('c', new Date(2026, 9, 28, 0, 1), 90),
        job('d', new Date(2026, 9, 27, 23, 59), 70),
        job('e', new Date(2026, 9, 20, 12, 0), 50),
        job('f', new Date(2025, 11, 31, 12, 0), 50),
      ],
      now,
    );

    expect(groups.map((group) => [group.label, group.jobs.map((member) => member.id)])).toEqual([
      ['Today', ['c', 'a', 'b']],
      ['Yesterday', ['d']],
      ['Tuesday, Oct 20', ['e']],
      ['Wednesday, Dec 31, 2025', ['f']],
    ]);
  });
});

describe('formatSalary', () => {
  it('shortens the formats job boards return', () => {
    expect(formatSalary('EUR · 5500–7000 · monthly')).toBe('€5.5–7k/mo');
    expect(formatSalary('USD 100000–140000')).toBe('$100–140k');
    expect(formatSalary('USD 135k–155k')).toBe('$135–155k');
  });

  it('leaves text it does not recognise alone', () => {
    expect(formatSalary('Competitive')).toBe('Competitive');
    expect(formatSalary(undefined)).toBeUndefined();
  });
});

describe('displaySeniority', () => {
  it('drops placeholders and the "level" suffix', () => {
    expect(displaySeniority('Not Applicable')).toBeUndefined();
    expect(displaySeniority('Mid-Senior level')).toBe('Mid-Senior');
    expect(displaySeniority('Senior')).toBe('Senior');
  });
});

describe('groupByRunOrDay', () => {
  it('groups jobs by search run, falling back to the day for jobs without one', () => {
    const groups = groupByRunOrDay(
      [
        { ...job('a', new Date(2026, 9, 28, 9, 0), 60), runId: 'r2' },
        { ...job('b', new Date(2026, 9, 28, 8, 0), 90), runId: 'r2' },
        { ...job('c', new Date(2026, 9, 28, 7, 0), 70), runId: 'r1' },
        { ...job('d', new Date(2026, 9, 27, 7, 0), 50), runId: null },
      ],
      now,
    );
    expect(groups.map((group) => [group.runId, group.jobs.map((entry) => entry.id)])).toEqual([
      ['r2', ['b', 'a']],
      ['r1', ['c']],
      [undefined, ['d']],
    ]);
  });
});
