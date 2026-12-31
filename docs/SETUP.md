# Setup

Runs the database, the tests and the admin page on your computer. No Supabase account is needed.

## You need

| Tool | Version | For |
|---|---|---|
| [Node.js](https://nodejs.org) | 26, as in CI | Everything |
| [Docker](https://docs.docker.com/get-docker/) | Running | Local Supabase |
| Google Chrome | Current | Browser tests |

Commands start from the project root. In PowerShell, use `npm.cmd` and `npx.cmd` if scripts are blocked.

## 1. Database

```bash
npm ci
npx supabase start
npm run test:db
```

The first start downloads several images. It ends by printing the local address and keys. These are standard local values, not secrets of this project. To see them again:

```bash
npx supabase status -o env
```

## 2. Admin page

Create `admin/.env.local` from the values above. Use the **publishable** key, never the secret one.

```text
VITE_API_URL=http://127.0.0.1:54321
VITE_API_KEY=<PUBLISHABLE_KEY>
```

```bash
cd admin
npm ci
npm test
npm run dev
```

To sign in you need an admin user. Follow "Add a user" in [OPERATIONS.md](OPERATIONS.md). `npx supabase start` as written also runs Supabase Studio, the local dashboard. Then use the **Upload** page with `sample-data/products.csv` and everything in `sample-data/images/`.

The browser tests need the local secret key. **They delete the products in the local database**, so run them before adding data you want to keep:

```bash
VITE_API_URL=http://127.0.0.1:54321 VITE_API_KEY=<PUBLISHABLE_KEY> LOCAL_SECRET_KEY=<SECRET_KEY> npm run test:e2e
```

## 3. App

```bash
cd mobile
npm ci
npm run typecheck
npm test
```

To run it on a phone, copy `mobile/.env.example` to `mobile/.env` and enter a server the phone can reach: a hosted Supabase project, or your computer's address on the same Wi-Fi instead of `127.0.0.1`. Then start it and open it with Expo Go:

```bash
npx expo start
```

## Check everything

With Docker running and the packages installed in all three folders:

```bash
npm run validate
```

This includes the browser tests, which delete the products in the local database.

## Automatic review on GitHub

[`review.yml`](../.github/workflows/review.yml) asks Claude to review every pull request with the `review-pr` skill and to post one comment. It needs **one** of these keys. Until one is saved, the review is skipped and nothing fails.

| Key | For | How to get it | Paid from |
|---|---|---|---|
| `CLAUDE_CODE_OAUTH_TOKEN` | Claude Pro or Max | Run `claude setup-token` on your computer | Your plan's usage |
| `ANTHROPIC_API_KEY` | Claude Console | Create a key at [platform.claude.com](https://platform.claude.com) and set a spending limit | Each review |

Save it in the repository under **Settings > Secrets and variables > Actions > New repository secret**. Never put it in a file or a message.

- Every push to an open pull request starts a new review. Drafts are not reviewed.
- Pull requests from forks are not reviewed, so strangers cannot use the key.
- The review can read code and comment. It cannot change code or merge.

## Stop

```bash
npx supabase stop
```
