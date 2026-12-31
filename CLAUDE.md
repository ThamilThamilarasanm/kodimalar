# Working in this repository

Kodimalar is a clothing catalog: an Expo app (`mobile/`), an admin page (`admin/`) and a Supabase backend (`supabase/`).

Read first: `APP_PROMPT.md` (what), `docs/IMPLEMENTATION_PLAN.md` (how and in what order), `brand/BRAND_GUIDELINES.md` (look and wording), `brand/DESIGN_PATTERNS.md` (reusable parts). The plan holds the full rules; this file is the short version.

## How to work

- One task in the plan = one branch = one pull request, made of small commits.
- A task is finished only when its **Done when** lines are true. Run the check; do not assume.
- Tick a line only after seeing it pass. Checks that need a real phone stay open until someone has used a phone.
- Stop at each **Gate** and wait for the owner's approval.
- If documents disagree or a step does not work as written, ask before inventing another approach.
- In pull requests, say what was checked and what was **not** checked.

## Before every pull request and merge

1. Run the `review-pr` skill on your own diff, and fix what it finds.
2. Run the `validate-app` skill. Everything must pass; report what could not run.
3. After pushing, wait for CI on the latest commit. Never merge with a failed or unfinished check.

The skills are in `.claude/skills/`. CI runs the same script as `validate-app` on every pull request and every merge to `main`. `.github/workflows/review.yml` runs `review-pr` on GitHub when a Claude key is saved; read its comment before merging.

## Commands

`npm run validate` runs every check below (needs Docker). Add part names to run less: `npm run validate -- app admin`.

| Where | Check |
|---|---|
| root | `npm run typecheck`, `npm run test:db` (needs `npx supabase start`) |
| `admin/` | `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e` (needs local Supabase) |
| `mobile/` | `npm run typecheck`, `npm test`, `npx expo-doctor` |

## Rules that must not be broken

- Never commit secrets. The Supabase **secret** key and database passwords never appear in `mobile/`, `admin/` or Git.
- Change the database only with new files in `supabase/migrations/`. Never edit an applied migration.
- Every new database function is closed by default. Grant it by name, and update `db-tests/access.test.ts`.
- Every `admin_*` function checks `private.is_admin()` first.
- Every database write that customers can see locks and changes the catalog revision.
- A failed refresh must never remove the catalog saved on the phone.
- API fields may be added, never removed or renamed: older apps stay installed.
- Only `mobile/src/api/client.ts` and `admin/src/supabase.ts` know the server address.
- Tests use the local Supabase only, never a shared project.

## Style

- TypeScript strict. No `any`; use `unknown` and validate.
- No colours, sizes or customer-facing text typed into app screens. Use the theme and `src/i18n/`; add English and Tamil together.
- Edit logos, fonts and tokens in `brand/` only, then run `scripts/sync-brand.ps1`.
- Commits: `type(area): what changed`, imperative, at most 72 characters. Areas: `db`, `admin`, `app`, `brand`, `plan`.
- Plain language in screens, messages and documents.
