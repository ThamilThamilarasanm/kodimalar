---
name: validate-app
description: Run every check on the Kodimalar app, admin page, database and documents, and report what passed, failed or was not run. Use before opening, updating or merging a pull request, after merging main into a branch, or when asked whether everything works.
---

# Validate the app

One script holds all the checks: `scripts/validate.ts`. CI runs the same file on every pull request and on every merge to `main`.

## 1. Prepare

- Install packages where `node_modules` is missing: `npm ci` in the root, `admin/` and `mobile/`.
- The `database` part needs Docker. It starts the local Supabase if it is not running, and leaves it running.
- **The browser tests delete the products in the local database.** If someone may have data there, ask first. Never point these checks at a shared project.
- Stop anything that uses port 4173: the browser tests start their own copy of the admin page there.
- Without Google Chrome, set `CHROME_PATH` to another Chromium browser.

## 2. Run

```bash
npm run validate
```

| Part | Checks |
|---|---|
| `repo` | No secret keys or `.env` files; links in documents work |
| `app` | Types, tests, expo-doctor |
| `admin` | Lint, tests, types and build |
| `database` | Types, migrations, access rules and imports, public API, admin page in a real browser |

While working, run only what changed, for example `npm run validate -- app`. Before a pull request or a merge, run everything.

## 3. If something fails

1. Read the output printed under the check's name. Find the cause before changing anything.
2. Fix the code. Never skip, loosen or delete a test to make it pass. If the test itself is wrong, say why.
3. Run the failed part again, then everything once more.
4. If the cause is the environment, such as no Docker or a blocked host, do not call it a pass. Report the check as **not run** and look at the same check in CI.

expo-doctor needs `exp.host`. Two of its checks fail when that address is blocked.

## 4. Look at what changed on screen

Tests do not see everything. If a screen changed, run it and look at it:

- English and Tamil, at 360 px wide;
- empty, loading, offline and error states that the change touches;
- the checklist at the end of `brand/DESIGN_PATTERNS.md`.

A web build is not a phone. Scrolling, TalkBack, the status bar and WhatsApp opening stay "not checked" until someone has used an Android phone.

If app or admin screens changed, the pictures in `docs/showcase/` are out of date. Say so, or replace them.

## 5. Report

| Check | Result |
|---|---|
| Each check that ran | Pass or fail, with numbers |
| Each check that did not run | Why |
| Needs a phone | What to try |

Copy this into **Checked** and **Not checked yet** in the pull request.
