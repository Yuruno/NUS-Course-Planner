# NUS Course Planner

A simple, practical static web app for planning NUS modules across your degree while checking prerequisites, corequisites, preclusions, semester offerings, MC load, weekly workload, exam timetable clashes, and degree requirement progress.

## Features

- **Prerequisite Tree Evaluation:** Evaluates nested `and`, `or`, `nOf`, grade thresholds, and `%` wildcards chronologically across prior semesters and exemptions.
- **Corequisite & Preclusion Checks:** Flags missing concurrent/prior corequisites and symmetric preclusion conflicts across the plan and exemptions.
- **Schedule & Load Checks:** Checks NUSMods semester offerings (Sem 1, Sem 2, Special Term I/II), duplicate modules, exam timetable overlaps, weekly workload hours, and regular-semester MC load balance.
- **Course Requirements Tracker:** Includes starter templates (CS, InfoSec, CEG, DSA, Custom) with an inline requirement bucket editor and spillover into Unrestricted Electives.
- **Daily NUSMods Caching:**
  - **GitHub Pages daily snapshot (`scripts/sync-nusmods.mjs`):** Scheduled once per day (02:00 SGT) to fetch NUSMods `moduleInfo.json`, strip timetable arrays, and emit compact prefix-sharded JSON under `public/data/`.
  - **Browser daily cache (`src/services/dailyCache.ts`):** Caches fetched module lists and prefix shards per calendar day (SGT) in `localStorage` with in-flight deduplication and offline stale-cache fallback.
- **Persistence & Portability:** Auto-saves your plan to `localStorage` and supports JSON export/import.
- **Dark Mode Default:** Defaults to dark mode with a Light/Dark toggle in the header.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Start local dev server
npm test             # Run Vitest unit tests
npm run sync:nusmods # Optional: pre-fetch today's NUSMods snapshot locally
npm run build        # Typecheck and build production bundle to dist/
```

## GitHub Pages Deployment

The workflow in `.github/workflows/deploy.yml` runs on pushes to `main` and once daily at 02:00 SGT (`18:00 UTC`):
1. Runs `npm test`
2. Fetches a once-daily NUSMods snapshot into `public/data/`
3. Builds `dist/` with `VITE_BASE_PATH=/<repo-name>/`
4. Deploys `dist/` to GitHub Pages (enable **Settings → Pages → Source: GitHub Actions** in your repository).
