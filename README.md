<p align="center"><img src="brand/logo/logo-horizontal.svg" alt="Kodimalar" width="260"></p>

# Kodimalar: a clothing shop app, built the AI-native way

An Android catalog app, a staff admin page and a PostgreSQL backend for a home-based women's clothing business in Tamil Nadu, India. Customers browse in English or Tamil and order through WhatsApp. The owner runs the shop from a spreadsheet and a phone.

**[See the visual showcase →](https://thamilthamilarasanm.github.io/kodimalar/)**

It is also a worked example of **how I build software with AI**: I set the direction, the constraints and the approval gates; Claude Code does much of the implementation; tests, CI and hands-on use decide what gets merged.

![The shop, a category in its flower colour, a product, and the shop in Tamil](docs/showcase/readme-app.webp)

## If you only have a few minutes

| Time | Look at | What it shows |
|---|---|---|
| 1 min | [Visual showcase](https://thamilthamilarasanm.github.io/kodimalar/) | The product: app and admin screens, step by step |
| 3 min | [How I work with AI](docs/AI_WORKFLOW.md) | The process, with links to the commits and pull requests that prove it |
| 5 min | [Architecture and decisions](docs/ARCHITECTURE.md) | The system, its trade-offs and its security model |
| Deeper | [Import functions](supabase/migrations/20261230060000_import_functions.sql) and [their tests](db-tests/import.test.ts) | The hardest part: safe, repeatable bulk changes |

## What it does

| Part | For | Highlights |
|---|---|---|
| **Android app** (`mobile/`) | Customers | Two languages, instant search, works offline, pre-filled WhatsApp orders, update notices |
| **Admin page** (`admin/`) | Shop staff | CSV and photo upload with an exact preview, one-tap "sold out", price edits, two-step sign-in |
| **Backend** (`supabase/`) | Both | Business rules in database functions; every table closed to the public |

![The admin page asks before an old spreadsheet undoes a newer price](docs/showcase/admin-preview.webp)

*An old spreadsheet is about to undo a price changed on a phone. The admin page says so, shows old and new values, and will not publish until the owner confirms.*

## Engineering worth a look

| Problem | Solution | Code |
|---|---|---|
| A double click or lost connection could publish twice | Each upload has an ID; repeating it returns the first result | [`admin_apply_import`](supabase/migrations/20261230060000_import_functions.sql) |
| The preview and the real import could disagree | Both call the same comparison function | [`compare_import`](supabase/migrations/20261230060000_import_functions.sql) |
| Customers lose their connection | The saved catalog is never removed by a failed refresh | [`store.ts`](mobile/src/catalog/store.ts) |
| A new table could be exposed by accident | Everything is closed by default, and a test fails if anything opens | [`access.test.ts`](db-tests/access.test.ts) |
| Crash reports could leak personal data | Links, phone numbers and emails are removed before sending | [`privacy.ts`](mobile/src/crash/privacy.ts) |
| A colourful design can become unreadable | Every flower colour is tested for contrast | [`theme.test.ts`](mobile/src/theme/theme.test.ts) |
| Excel's plain CSV format destroys Tamil text | The damage is detected and explained in plain language | [`rowSchema.ts`](admin/src/importer/rowSchema.ts) |

## Tests

| Suite | Tests | Covers |
|---|---:|---|
| App | 177 | Offline store, order messages, languages, screens, readable colours, version rules, crash privacy |
| Admin page | 87 | CSV checks, photo preparation in a real browser, error messages |
| Database | 37 | Access rules, import, concurrency, catalog size |
| Browser, end to end | 12 | Sign-in with two steps, upload, retry after a lost connection |
| Public API check | 19 checks | What a visitor can and cannot call |

`npm run validate` runs everything. [CI](.github/workflows/ci.yml) runs the same script on every pull request and merge, against a real Supabase started from the migrations. Counts are from 31 December 2026.

## Status

This is a working development version, not a launched product.

| Done | Not done yet |
|---|---|
| Database, admin page, and all app screens | Final quality pass on phones (task 4.10) |
| Installed preview app checked on a real phone | Production project, backups and monitoring (phase 5) |
| Automated checks on every change | Play Store release |
| | Review of the Tamil text by a fluent speaker |

Products, prices and contact details are samples. Photos are from Pexels; see [their sources](sample-data/IMAGE_SOURCES.md).

## Built with

TypeScript (strict) · React Native 0.88 and Expo SDK 58 · React 19 and Vite · PostgreSQL, Auth and Storage on Supabase · Vitest, Jest and Playwright · GitHub Actions · Sentry · Claude Code

## Run it

See the [setup guide](docs/SETUP.md). The database and admin page run entirely on your computer; no account is needed.

## All documents

| Document | Purpose |
|---|---|
| [Original request](docs/prompts/original-request.md) | The first, short prompt |
| [Product specification](APP_PROMPT.md) | What that prompt became: scope, rules and acceptance checklist |
| [Implementation plan](docs/IMPLEMENTATION_PLAN.md) | Tasks, "done when" checks and approval gates |
| [Brand guidelines](brand/BRAND_GUIDELINES.md) | Look, voice and design tokens |
| [Design patterns](brand/DESIGN_PATTERNS.md) and [page designs](docs/PAGE_DESIGNS.md) | Reusable parts, and before and after pictures |
| [CLAUDE.md](CLAUDE.md) | Rules an AI agent follows in this repository |
| Skills: [review-pr](.claude/skills/review-pr/SKILL.md) and [validate-app](.claude/skills/validate-app/SKILL.md) | What the agent does before every pull request and merge |
| [Operations](docs/OPERATIONS.md) | Running the service |
| [Tamil review](docs/TAMIL_REVIEW.md) | Every translated text, for a human reviewer |
