---
name: find-jobs
description: Hunt for job openings that fit the user's profile, score them, write a cover letter and a "why me" pitch for each, a tailored résumé for the strong matches, and save them to the Job Tracker. Use when the user asks to find, search or look for jobs, or to refresh their job pipeline. Optional argument — how many matches to save and any extra focus, e.g. "5 remote backend roles".
---

# Find jobs

You operate the Job Tracker through its `job-tracker` MCP tools. The goal is a short list of
genuinely good opportunities, each with an honest assessment and a résumé tailored to it — at the
lowest token cost. Work silently; talk to the user only at the end (or if blocked).

## Budget rules (follow strictly)

- Call `get_profile` **once**. Never fetch it again in this run.
- Run all searches in **one** `search_jobs` call, with as many queries as the profile needs. It
  searches every job board at once; pass `sources` only to narrow it.
- Triage from the one-line search results. Open (`get_job_posting`) only postings that survive
  triage — at most **2× the target** count. Use `maxChars: 4000`.
- Never open job pages in a browser or with a web-fetch tool: the MCP tools are far cheaper.
- Never echo postings or descriptions back. `save_job` fills in the posting server-side: send
  only `externalId`, your assessment and the tailored résumé.
- Dismiss rejects in **one** batched `dismiss_jobs` call per phase, with reasons of ≤ 6 words.
- Call `get_base_resume` at most **once per language** per run, and only when a job needs it.
- Keep your own reasoning brief. No drafts: write each tailoring once.

## Workflow

1. **Load the profile** — `get_profile`. If basics or experience are empty, stop and tell the user
   to fill in their profile at http://localhost:3000/profile (or offer the `import-resume` skill).
   Target count: from the user's argument, else **8**.

2. **Decide what to search** from the whole profile: preferences, experience, projects and skills.
   There is no query limit; cover everything the user could realistically be hired for.
   - **Keywords:** the `keywords` preference, plus the other languages, frameworks, platforms and
     specialties the user has real professional experience with (e.g. "React", "Go",
     "Kubernetes", "payments"). Skip generic tools every posting mentions (Git, Linux, REST).
     Use one word each: boards require every query word in the title or description
     (developer/senior/pleno/remote are ignored), so "Node Express" misses a Node job that names
     NestJS or Fastify.
   - **Locations:** search each keyword everywhere the user accepts work. For remote, that is both
     "Worldwide" and the country they live in, because boards list country-restricted remote jobs
     only under that country. For hybrid or on-site, add the cities they accept. This is only
     about finding postings: never score one location above another unless the user asks for it.
   - `workplaceTypes` and `postedWithin: "week"` (use `"day"` if the user runs this daily).
   - `experienceLevels` from seniority: junior→`entry`, mid→`associate`+`mid-senior`,
     senior/staff/principal/lead→`mid-senior`, manager→`mid-senior`+`director`.

3. **Search** — one `search_jobs` call. Already-tracked and dismissed postings are skipped for you.
   Results come grouped by source (`## remotive: …`); always pass that source to
   `get_job_posting`, `save_job` and `dismiss_jobs` (one `dismiss_jobs` call per source).

   | Source                                                | What it is                                                          |
   | ----------------------------------------------------- | ------------------------------------------------------------------- |
   | `linkedin`                                            | Everything; noisy. Uses `location`, `experienceLevels`.             |
   | `larajobs`                                            | Laravel-only board. No description: judge from the tags line.       |
   | `remotive`, `himalayas`, `remoteok`, `weworkremotely` | International remote boards. Check the eligible locations.          |
   | `companies`                                           | Companies the user chose (Greenhouse, Lever, Ashby, InHire boards). |
   | `hackernews`                                          | Monthly "Who is hiring?" posts: free text, often several roles.     |
   | `github`                                              | Brazilian community boards (backend-br, frontendbr), in Portuguese. |
   | `remotar`                                             | Brazilian remote/hybrid board; location is always Brazil.           |

4. **Triage from titles** — discard: wrong seniority or function, stacks the profile lacks,
   `exclude` keywords, and duplicates (same company and title, different city: keep one). Then
   `dismiss_jobs` everything discarded. A title that names no stack ("Software Engineer II –
   Payments") matched a stack query in its description: keep it when seniority and function fit.

5. **Assess** — for each survivor, `get_job_posting`, then score 0–100:

   | Criterion                                                  | Weight |
   | ---------------------------------------------------------- | -----: |
   | Must-have skills and experience covered by the profile     |     40 |
   | Role and seniority alignment                               |     25 |
   | Location, workplace, employment type, language, salary fit |     20 |
   | Domain, nice-to-haves, growth                              |     15 |

   A violated hard constraint (on-site in another country without relocation, required
   language/citizenship the user lacks, excluded keyword) caps the score at 40. Be honest: an
   inflated score wastes the user's time. The user's preference notes override these defaults:
   anything they say is not a deal breaker (e.g. a missing degree) never caps the score.

6. **Save**
   - **≥ 70** — `save_job` with `assessment`, `coverLetter`, `pitch` **and** `tailoredResume`
     (see Cover letter and pitch, and Tailored résumé).
   - **55–69** — `save_job` with `assessment`, `coverLetter` and `pitch`.
   - **< 55** — add to a final `dismiss_jobs` batch.
   - Stop once the target count of ≥ 70 matches is saved.

7. **Start the app** — only after everything is saved, check whether http://localhost:3000
   responds. If it does not, start it from the repository root with `npm run dev` as a
   background process (your agent's dev-server or preview tool if it has one, e.g. the
   `job-tracker` entry in `.claude/launch.json`) and wait until the page responds, so the user
   can review the results right away. Never stop an app that is already running.

8. **Report** — a compact table (score, title, company, link from `save_job`), one line on what
   was dismissed and why, and the run link `search_jobs` returned (`http://localhost:3000/jobs?run=…`),
   which shows everything this run saved and dismissed. Nothing else.

## Assessment fields

- `matchSummary`: 2–3 sentences, plain and specific ("Strong Node/Postgres overlap; posting wants
  Kafka, which the profile lacks.").
- `strengths` / `gaps`: 2–5 short items each, concrete (skills, years, domain), no fluff.

## Cover letter and pitch

Follow the **Cover letter and pitch** section of the `tailor-resume` skill
(`../tailor-resume/SKILL.md` from this skill's folder; read it once per run, before the first
save). Send both in `save_job`.

## Tailored résumé

Follow the **Writing the edits** section of the same `tailor-resume` skill (`lang:` comes from
`get_job_posting`). Send the result as `tailoredResume` in `save_job`.

## If something fails

- `search_jobs` reports a stopped source (rate limit, changed format): keep the other sources'
  results, and mention the stopped source in the report.
- `save_job` rejects a tailoring (unknown paragraph id): fix the id from the `get_base_resume`
  outline and retry once.
- No base résumé for the posting's language: save the job without `tailoredResume` and mention
  in the report that uploading one at http://localhost:3000/resumes enables tailoring.
- Jobs found elsewhere (e.g. a company careers page the user mentions) can be saved with
  `source` set to a slug like `"company-site"` and a `posting` object (url, title, company…).
