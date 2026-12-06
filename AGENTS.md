# AGENTS.md

## Project Overview
**NUS Course Planner** is a static React + TypeScript + Vite web application hosted on GitHub Pages for planning National University of Singapore (NUS) modules across semesters. It validates prerequisites, corequisites, preclusions, semester offerings, exam clashes, MC/workload balance, and degree requirement progress, backed by a daily NUSMods data snapshot (`.github/workflows/deploy.yml`, `scripts/sync-nusmods.mjs`) and `localStorage` persistence.

## Architecture
- `src/domain/` — Pure TypeScript planning types, templates, validation, and requirement tracking logic.
- `src/services/` — NUSMods API client and daily `localStorage` cache (`dailyCache.ts`).
- `src/storage/` — Plan persistence, mutations, and JSON import/export (`planStorage.ts`).
- `src/components/` — React UI components (`PascalCase.tsx`) and UI helpers.
- `src/styles.css` — Plain CSS using CSS custom properties (`:root` dark default, `:root[data-theme='light']` light mode).
- `scripts/` — Build-time data sync scripts (`sync-nusmods.mjs`).

## Code Style & Conventions
- **TypeScript:** Strict mode (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`). Use `import type` for type-only imports.
- **Formatting:** 2-space indentation, single quotes, semicolons, trailing commas in multiline blocks.
- **Exports & Naming:** Prefer named exports; `camelCase` for utilities/logic files, `PascalCase` for React components.
- **Separation of Concerns:** Keep domain/validation logic pure in `src/domain/` without React or DOM dependencies.
- **Styling:** Reuse existing CSS variables and class patterns in `src/styles.css`; keep dark mode as the default theme.

## Testing & Verification
- **Unit Tests:** Every feature, bug fix, or change to `domain/`, `services/`, `storage/`, `scripts/`, or non-trivial UI helpers must include colocated Vitest unit tests (`*.test.ts`).
- **Checks:** Run `npm test` and `npm run build` (`tsc -b && vite build`) and ensure both pass before committing.

## Git Commits
- Commit **frequently** in **small, focused, reviewable** increments (one logical feature, fix, or refactor per commit).
- Use concise Conventional Commits prefixes (`feat:`, `fix:`, `refactor:`, `test:`, `ci:`, `docs:`) matching the existing git history.
