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

## Admin page users

Run the page on the PC, then open the address it prints. With `--host`, a phone on the same Wi-Fi can open the "Network" address.

```powershell
cd admin
npm.cmd run dev -- --host
```

`admin/.env.local` holds the server address and publishable key; copy `admin/.env.example` to create it. Changing these two values is enough to use another server.

**Add a user**

1. In the Supabase dashboard, open **Authentication > Users > Add user > Create new user**. Enter the email and a password of at least 12 characters, and tick **Auto Confirm User**.
2. Allow that user into the admin page, in **SQL Editor**:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'person@example.com';
   ```

3. Ask them to sign in **straight away** and connect their authenticator app. Until they do, the password alone is enough to connect one.

**Lost or changed phone**

1. Make sure the request really comes from that person: call them on a number you already know.
2. In **SQL Editor**, remove the old app and end their sessions:

   ```sql
   delete from auth.mfa_factors
   where user_id = (select id from auth.users where email = 'person@example.com');
   delete from auth.sessions
   where user_id = (select id from auth.users where email = 'person@example.com');
   ```

3. They sign in with their password and connect the new phone straight away.

**Remove a user:** delete them in **Authentication > Users**. This also removes their admin access.

## Keys

- `.env` holds the development database password and is not in Git.
- The publishable key (`sb_publishable_`) is public by design. The secret key (`sb_secret_`) must never appear in this repository, the app or the admin page.
