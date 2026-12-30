# Operations

Notes for whoever maintains the service. This file grows with each phase.

## Supabase projects

| Project | Reference | Region | Use |
|---|---|---|---|
| `kodimalar-dev` | `zwpbobwtjpkczsxjbstg` | Mumbai (`ap-south-1`) | Development and phone testing |

The free plan may pause the project after about a week without use. Resume it in the Supabase dashboard.

## Settings

Sign-in and API settings are in `supabase/config.jsonc`, not in the dashboard. Compare first, then apply:

```powershell
npx.cmd supabase config diff
npx.cmd supabase config push
```

Read the differences before pushing. A new Supabase config file contains local defaults that can weaken a hosted project, such as turning off email confirmation.

## Database changes

```powershell
npx.cmd supabase migration new short_description
npx.cmd supabase db push --remote --dry-run
npx.cmd supabase db push --remote
npm.cmd run check:api
```

Never change tables in the dashboard. Never edit a migration that was already applied.

`supabase/seed.sql` contains test products. Never run it on production.

## Security advisor

```powershell
npx.cmd supabase db advisors --remote --type security --level info
```

These results are expected:

| Result | Why it is correct |
|---|---|
| `SECURITY DEFINER` function can be executed: `get_status`, `get_catalog` | They are the public API and return only public data |
| RLS enabled, no policy: all tables | Tables are closed to everyone; access is only through functions |

Investigate anything else.

## Keys

- `.env` holds the development database password and is not in Git.
- The publishable key (`sb_publishable_`) is public by design. The secret key (`sb_secret_`) must never appear in this repository, the app or the admin page.
