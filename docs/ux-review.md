# Job Tracker — UX review

Reviewed on 2026-12-17 against the live data (32 active jobs, 266 dismissed), at a 1024 px wide
window. Findings are ordered by how much they get in the way of the main loop:
**agent runs `/find-jobs` → you triage the results → you apply to the good ones.**

---

## 1. Understanding what the agent found

Today the only trace of a search run is the day heading ("Saturday, Oct 31 · 6 added"). Everything
else the agent knew — what it searched, how many postings it looked at, what it threw away and why —
is lost once the chat report scrolls away.

| #   | Problem                                                                                                                                                                                                                      | Suggestion                                                                                                                                                                                                                                                            |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1 | **No "run" concept.** You can't tell what the search was (queries, sources, filters), how many postings were seen, or which sources failed.                                                                                  | Record a `search_runs` row per `/find-jobs` (queries, sources, seen / saved / dismissed counts, stopped sources, timestamp). Turn the day heading into a run header: _"Oct 31 · searched 4 boards for 'Laravel remote', 120 seen → 6 saved, 41 dismissed"_.           |
| 1.2 | **Dismissals are invisible.** 266 dismissed jobs vs 30 new; the reason the agent gave is buried in each job's Notes field ("Dismissed by agent: …").                                                                         | Store the reason in its own column and show it on the card in the Dismissed tab. In the run header, link "41 dismissed" to that run's dismissals, grouped by reason ("wrong stack: 18, on-site: 9 …"). This is how you check the agent isn't throwing away good jobs. |
| 1.3 | **New vs. already seen is unclear.** "New" is a status, not "arrived since I last looked", and every card's status pill says "New".                                                                                          | Show an "unseen" dot that clears when you open the job, and a "N new since your last visit" banner at the top of the list.                                                                                                                                            |
| 1.4 | **The summary is cut to 2 lines**, so the gaps (the most important part for triage) are usually hidden.                                                                                                                      | On the card show the score plus the top strength and top gap as two short lines (✓ Laravel billing · ⚠ 5+ yrs asked), instead of the truncated prose summary.                                                                                                         |
| 1.5 | **Score has no context.** 80 vs 74 vs 70 look alike; the colour bands aren't explained.                                                                                                                                      | Add a label next to the number ("Strong / Good / Stretch") and a tooltip with the bands. Consider showing the "Best match" order inside each run by default (already done within a day — say so in the heading).                                                      |
| 1.6 | **Raw/odd metadata leaks into badges**: "Not Applicable" seniority (LinkedIn's value), "Mid-Senior level", "EUR · 5500–7000 · monthly", locations like "Greater Rio de Janeiro" for roles the summary says are remote LATAM. | Normalise in the parsers: drop "Not Applicable", map seniority to a short set, format salary as "€5.5–7k/mo", and prefer the workplace type over the recruiter's city when the job is remote.                                                                         |

## 2. Navigating a job

At 1024 px the detail page is **~7,100 px tall**, in this order: fit analysis → résumé preview
(~1,000 px iframe) → application → 4,400-character description → **Details** → **Notes**. The
two-column layout only starts at 1280 px (`xl`), so on a laptop-sized window the facts you need
first (salary, workplace, employment type, posted date) are at the very bottom.

| #   | Problem                                                                                                                                     | Suggestion                                                                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1 | **Key facts are at the bottom.**                                                                                                            | Move the Details into the header as a row of chips (Remote · Full-time · €5.5–7k/mo · Senior · Posted Oct 29 · Himalayas). Drop the separate Details card, or switch the sidebar layout on at `lg` (1024 px) instead of `xl`. |
| 2.2 | **One long scroll, no way to jump.**                                                                                                        | Tabs (or a sticky section bar) on the detail page: **Overview** (fit analysis + description) · **Résumé** · **Application** · **Notes**. Keep it in the URL (`#resume`) so links from the agent's report can land on a tab.   |
| 2.3 | **The résumé preview dominates** the page even when you just want to read the fit.                                                          | Collapse it to a small thumbnail + Open / Download buttons; expand on click.                                                                                                                                                  |
| 2.4 | **No previous / next.** To triage 30 jobs you go back to the list 30 times, and "← All jobs" drops your filters and scroll position.        | Add Prev / Next (and `j` / `k` keys) that follow the list's current filters and order; make the back link return to the filtered list.                                                                                        |
| 2.5 | **Triage actions are scattered.** Status select at the top, Delete at the very bottom; no one-click "Not for me".                           | A sticky action bar on the detail page: _Save_, _Dismiss (with reason)_, _Mark applied_, _View posting_. "Mark applied" should be the follow-through of "View posting" once you've opened it.                                 |
| 2.6 | **Application fields look empty when they aren't the next step.** Big empty textareas for pitch and cover letter appear even on low scores. | When empty, show one line + "Draft with agent" (copy prompt) instead of two large blank boxes. When filled, add a **Copy** button on each, since the point is to paste them into an application form.                         |
| 2.7 | **Notes are used for links** (e.g. a cover-letter URL) and agent messages.                                                                  | Auto-link URLs in notes; once dismissal reasons have their own field (1.2), Notes stays yours.                                                                                                                                |

## 3. The jobs list

| #   | Problem                                                                                                 | Suggestion                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 3.1 | **Filters need an "Apply" click**; changing the score or order does nothing until you press it.         | Submit on change (small client component); keep the GET form as the no-JS fallback.                                                                                      |
| 3.2 | **Seven-option status dropdown on every card** is heavy and easy to change by accident while scrolling. | Replace it on the card with a status pill plus hover/focus quick actions (Save ★, Dismiss ✕). Full status change stays on the detail page.                               |
| 3.3 | **Eight status tabs**, five of them empty most of the time; "Dismissed 266" is the loudest number.      | Group as _Inbox (New)_ · _Shortlist (Saved)_ · _Pipeline (Applied, Interviewing, Offer)_ · _Closed (Rejected, Dismissed)_. Hide zero-count tabs or grey them out.        |
| 3.4 | **No bulk actions.** Clearing a weak run means opening each job.                                        | Checkbox select + "Dismiss selected" / "Save selected".                                                                                                                  |
| 3.5 | **Applied jobs mix into the same feed as fresh finds** (see "Applied" cards in the Oct 28 group).       | The default "All" view should be the inbox (New + Saved); the pipeline lives on its own tab, ideally as a small board by stage with "applied N days ago" for follow-ups. |
| 3.6 | Search only covers title and company.                                                                   | Also search the description and the assessment (e.g. "Laravel", "Go").                                                                                                   |

## 4. Smaller things

- The day heading's accessible name reads "Saturday, Oct 316 added" — add a separator or
  `aria-hidden` on the count.
- "Posted 2 months ago" on every card hides the useful difference; show an absolute date
  after 7 days ("Oct 29").
- The Profile page is 4,000 px with 12 sections and no index; a sticky section list on the left
  (Basics, Preferences, Experience …) would help, and empty sections (Awards, Volunteering …)
  could collapse.
- After a `/find-jobs` run the agent links to `/jobs`; link to the run instead
  (`/jobs?run=<id>`) once runs exist (1.1).

## Suggested order

1. **Detail page layout** — facts in the header, tabs, collapsed résumé, prev/next (2.1–2.4).
   Pure UI, biggest daily win.
2. **Card + list cleanup** — strengths/gaps on the card, quick actions, auto-apply filters,
   normalised badges (1.4, 1.6, 3.1–3.3).
3. **Search runs + dismissal reasons** — schema change, MCP `search_jobs`/`dismiss_jobs` record
   the run, list grouped by run (1.1–1.3). Most work, but it's what answers "what did the agent
   actually do?".
4. Bulk actions and the pipeline board (3.4, 3.5).
