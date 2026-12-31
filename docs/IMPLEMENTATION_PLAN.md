# Kodimalar implementation plan

Version 4, 30 December 2026. Development uses Supabase only; the choice of our own web address moved to Phase 5. Earlier versions are in the Git history. [Appendix A](#appendix-a-review-changes) shows how each architecture review point is still covered.

| Document | Decides |
|---|---|
| [APP_PROMPT.md](../APP_PROMPT.md) | What the product must do |
| [BRAND_GUIDELINES.md](../brand/BRAND_GUIDELINES.md) | How it looks and sounds |
| [DESIGN_PATTERNS.md](../brand/DESIGN_PATTERNS.md) and [PAGE_DESIGNS.md](PAGE_DESIGNS.md) | Reusable parts, and the design of each page |
| This plan | How to build it, and in what order |

## How to use this plan

1. Do tasks in order unless a task says otherwise.
2. One task = one Git branch = one reviewed merge, made of small commits (section 2.4).
3. A task is finished only when every **Done when** line is true. Run the check; do not assume.
4. Stop at each **Gate** and show the result to the owner.
5. If a step does not work as written, or documents disagree, ask before inventing a different approach.
6. Commands use **PowerShell** and start from the project root unless a `cd` is shown.

**Contents:** [1 Decisions](#1-decisions) · [2 Architecture](#2-architecture) · [3 Database](#3-database) · [4 Public API](#4-public-api) · [5 Catalog changes](#5-catalog-changes) · [Phase 0 Setup](#phase-0-setup) · [Phase 1 Thin version](#phase-1-thin-version-end-to-end) · [Phase 2 Database](#phase-2-database) · [Phase 3 Admin](#phase-3-admin-page) · [Phase 4 App](#phase-4-android-app) · [Phase 5 Release](#phase-5-release) · [Running the service](#running-the-service) · [Acceptance](#acceptance-test-script) · [Troubleshooting](#troubleshooting)

---

## 1. Decisions

### 1.1 Decided by the owner

| Topic | Decision |
|---|---|
| Prices | One price per product, for all sizes |
| Tamil text | Product names and descriptions only. Fabric, colour and care appear as typed |
| Distribution | Google Play Store. APK files are for testing only |
| Backend | Supabase only during development, so a real Android phone can be tested from anywhere without running a server |
| Selling out | A quick switch in the admin page, without uploading a CSV |
| Catalog loading | The app downloads the whole catalog at once |
| Git | Small atomic commits throughout |

### 1.2 Still open

| # | Question | Default | Needed by |
|---|---|---|---|
| Q1 | Who may use the admin page, and which email addresses? | One owner account; more can be added with equal rights | Task 3.1 |
| Q2 | Which domain name, and Supabase custom domain or Cloudflare in front of Supabase? | Must be bought; testing works without it | Task 5.1 |
| Q3 | Is a paid Supabase plan approved for the live service? | Yes, from launch only | Task 5.1 |
| Q4 | Personal or organisation Google Play account? | Personal | Task 0.4 |
| Q5 | Is `com.kodimalar.app` the final package ID? It can never change after publishing | Yes | Task 5.6 |
| Q6 | Real WhatsApp and phone numbers, hours, location, story | Placeholders from the brand guidelines | Task 5.5 |
| Q7 | Who approves the Tamil text? | Not assigned | Task 5.5 |

### 1.3 Technology

| Area | Choice | Reason |
|---|---|---|
| Database | Supabase PostgreSQL | Hosted, reachable from any phone, no server to maintain |
| Business rules | SQL functions in the database | Every change is one transaction, whoever calls it |
| Photos | Supabase Storage | |
| Staff sign-in | Supabase Auth: password plus authenticator app code | Two steps, without writing our own password code |
| Own web address | Decided in task 5.1 | Needed for launch, not for development; see section 2.1 |
| Admin page | React, Vite and TypeScript | Same language and component style as the app |
| CSV / photos | `papaparse` / the browser's own image tools | Supabase functions [cannot run `sharp`](https://supabase.com/docs/guides/functions/examples/image-manipulation), so photos are prepared in the browser |
| App | Expo, strict TypeScript, React Navigation | SDK 58, the stable release when the project started. Do not upgrade during the project |
| Saved catalog | About 100 lines of our own code on `expo-sqlite/kv-store` | One download needs no data-fetching library, and avoids its cache-expiry problems |
| App photos | `expo-image` | Keeps viewed photos on the phone |
| App fixes | Expo EAS Update | Delivers JavaScript fixes without a new install |
| Crash reports | Sentry, crash data only | We learn about failures without waiting for complaints |
| Tests | Vitest (database, admin), `jest-expo` (app), GitHub Actions | |
| Tools | Node.js LTS (version 26 is installed); Supabase CLI; Docker for local database tests | |

Use the latest stable package versions when installing, commit lock files, and follow the documentation for the installed version.

### 1.4 Postponed to a later version

Pinch-to-zoom photos, themed Android icon, history paging, a public web catalog and product links. Do not build scaffolding for them.

### 1.5 Known risks

| Risk | Response |
|---|---|
| Access to `supabase.co` was [blocked by some Indian providers](https://supabase.com/blog/navigating-regional-network-blocks) from 24 February to 3 March 2026 | The Play Store app and live admin page use our own address, never `supabase.co`. All app server calls are in one file, so the address is easy to change |
| Free Supabase projects are reported to pause after about a week without use, and have no automatic backups | Fine for development. The live project uses a paid plan |
| Depending on one provider | The app knows only our API. The database is standard PostgreSQL and we keep our own backups |
| Play Store approval takes time. New personal accounts must run a closed test with at least 12 people for 14 days in a row | Create the account in Phase 0 and recruit testers early |
| Reference photos could mislead customers | Used in development only |
| Running costs: Supabase plan (reported at about US$25 a month), domain, Play account | Owner approves current prices before task 5.1 |

---

## 2. Architecture

```text
 Customer phone                            Supabase project
+---------------+                       +-----------------------+
| Android app   |---------------------->| get_status()          |
| saved catalog |                       | get_catalog()         |
+------+--------+                       | PostgreSQL            |
       | wa.me                          |                       |
       v                                | Storage: photos       |
   WhatsApp                             |                       |
                                        | Auth: staff only      |
 Business user ---- admin page -------->| admin_* functions     |
 (browser)                              +-----------------------+

 At launch, our own address sits in front of Supabase (task 5.1).
```

- The app only reads, through two functions. It has no other access.
- All changes go through `admin_*` database functions, which check the user every time.
- The browser checks CSV files and prepares photos. **The database never trusts it** and checks again.

### 2.1 Our own address at launch

An installed app keeps calling the address it was built with. If that were `something.supabase.co`, a block or a change of project would break every phone. Before the first Play Store build we therefore put our own address in front of Supabase.

That address must keep **the same paths as Supabase**, so moving to it changes only settings, not code. To make this work:

- Only `mobile/src/api/client.ts` and `admin/src/supabase.ts` know the server address and paths.
- The address comes from settings, never from code.
- Build rules stop a production app that points to `supabase.co` (task 1.4).

### 2.2 Environments

| | Local | Development | Production |
|---|---|---|---|
| Used for | Automated database tests | Daily work, phone tests, preview app | Real customers |
| Supabase | Docker on the PC | Project `kodimalar-dev` in Mumbai, free plan | Project `kodimalar-prod`, paid plan |
| API address | `127.0.0.1` | `<project>.supabase.co` | `api.<domain>` |
| Admin page | | `npm run dev` on the PC | `admin.<domain>` |
| App | | Expo Go and `com.kodimalar.app.preview` (APK) | `com.kodimalar.app` (Play Store) |
| Data | Test rows | Sample products | Real products only |

- Development and production must be separate Supabase projects with different passwords and keys.
- Keep the production database password off the development PC. Production changes run only through the workflow in task 5.2.

### 2.3 Repository layout

```text
.
├── .github/workflows/        ci.yml, deploy-production.yml, backup.yml
├── package.json              Supabase CLI and shared commands
├── brand/                    exists; source for logos, fonts and tokens
├── docs/
├── sample-data/              products.csv, images/, IMAGE_SOURCES.md
├── scripts/                  sync-brand.ps1, check-api.ts, clean-photos.ts
├── supabase/
│   ├── config.toml
│   ├── migrations/           all database changes
│   └── seed.sql              test rows for the local database only
├── db-tests/                 tests of database functions and access rules
├── admin/
│   └── src/
│       ├── importer/         csv.ts, rowSchema.ts, photos.ts, export.ts
│       ├── pages/  components/
│       └── supabase.ts
└── mobile/
    ├── app.config.ts  eas.json
    ├── assets/               copied from brand/
    └── src/
        ├── api/              client.ts, types.ts
        ├── catalog/          store.ts, CatalogProvider.tsx, filter.ts
        ├── components/  screens/  navigation/  theme/
        ├── i18n/             en.ts, ta.ts, LanguageProvider.tsx
        └── utils/            price, orderMessage, contact, version
```

### 2.4 Git rules

The repository already exists, with `main` as its main branch.

**Atomic commits**
- One commit = one logical change that can be understood, tested and reverted alone.
- Every commit must leave type checks and tests passing. Put a rule and its tests in the same commit.
- Commit when a step works, not at the end of the day. Most tasks need 2 to 8 commits.
- Keep these separate: a migration, a refactor, a new package with its first use, formatting, generated or copied files.
- Before each commit, read `git diff --staged`. Never commit secrets, commented-out code or unrelated edits.

**Messages** use `type(area): what changed`, in the imperative, at most 72 characters. Explain **why** in the body when it is not obvious.

| Type | Use for |
|---|---|
| `feat`, `fix` | Behaviour added or corrected |
| `test`, `refactor` | Tests only; restructuring without behaviour change |
| `docs`, `chore`, `ci` | Documents; tools and packages; automation |

Areas: `db`, `admin`, `app`, `brand`, `plan`.

Example for task 2.3:

```text
feat(db): preview imports without changing data
feat(db): flag rows from outdated spreadsheets
feat(db): flag photos shared with other products
feat(db): apply imports in one transaction
```

**Branches:** `task/2.3-import-functions`. Merge without squashing, so the small commits survive. Tag approved gates (`gate-1`) and releases (`app-v1.0.0`). Never rewrite `main`.

### 2.5 Coding rules

- TypeScript `strict: true`. No `any`; use `unknown` and validate.
- Change the database only through migration files, never in the Supabase dashboard. Never edit a migration that has been applied to a shared project; add a new one.
- Every database write that customers can see must lock and change the catalog revision (section 3.2).
- No colours, sizes or customer-facing text typed directly into screens.
- API changes may add fields but never remove or rename them, because older apps stay installed.
- The Supabase **secret** key and database passwords never appear in `mobile/`, `admin/` or Git. The **publishable** key is designed to be public.

---

## 3. Database

First migration:

```sql
CREATE SCHEMA private;   -- helpers; not reachable through the API

CREATE TABLE public.categories (
  id          smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key         text NOT NULL UNIQUE,
  name_en     text NOT NULL,
  name_ta     text NOT NULL,
  sort_order  smallint NOT NULL
);

CREATE TABLE public.products (
  id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code            text NOT NULL UNIQUE CHECK (code ~ '^[A-Z]{3}-[0-9]{3,5}$'),
  category_id     smallint NOT NULL REFERENCES public.categories(id),
  name_en         text NOT NULL CHECK (char_length(name_en) BETWEEN 1 AND 120),
  name_ta         text CHECK (char_length(name_ta) <= 120),
  description_en  text NOT NULL CHECK (char_length(description_en) BETWEEN 1 AND 2000),
  description_ta  text CHECK (char_length(description_ta) <= 2000),
  price           integer NOT NULL CHECK (price BETWEEN 1 AND 1000000),
  mrp             integer CHECK (mrp BETWEEN price AND 1000000),
  fabric          text CHECK (char_length(fabric) <= 200),
  sizes           text[] NOT NULL DEFAULT '{}' CHECK (cardinality(sizes) <= 20),
  colours         text[] NOT NULL DEFAULT '{}' CHECK (cardinality(colours) <= 20),
  care            text CHECK (char_length(care) <= 500),
  available       boolean NOT NULL,
  active          boolean NOT NULL,
  row_version     integer NOT NULL DEFAULT 1,  -- +1 at every change
  quick_edited_at timestamptz,                 -- set by quick edit, cleared by import
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.images (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  file_name  text NOT NULL UNIQUE,   -- lower case, as written in the CSV
  hash       text NOT NULL CHECK (hash ~ '^[0-9a-f]{64}$'),  -- SHA-256 of the original
  width      integer NOT NULL CHECK (width > 0),             -- of the large version
  height     integer NOT NULL CHECK (height > 0)
);

CREATE TABLE public.product_images (
  product_id integer NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_id   integer NOT NULL REFERENCES public.images(id),
  position   smallint NOT NULL,      -- 0 is the main photo
  PRIMARY KEY (product_id, position)
);
CREATE INDEX product_images_image_idx ON public.product_images (image_id);

CREATE TABLE public.business_settings (
  id                  smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  whatsapp_number     text NOT NULL CHECK (whatsapp_number ~ '^[0-9]{11,15}$'),
  phone_number        text NOT NULL CHECK (phone_number ~ '^\+[0-9]{11,15}$'),
  hours_en            text NOT NULL,
  hours_ta            text NOT NULL,
  location_en         text NOT NULL,
  location_ta         text NOT NULL,
  delivery_en         text NOT NULL,
  delivery_ta         text NOT NULL,
  story_en            text NOT NULL,
  story_ta            text NOT NULL,
  order_template_en   text NOT NULL,
  order_template_ta   text NOT NULL,
  enquiry_template_en text NOT NULL,
  enquiry_template_ta text NOT NULL,
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.catalog_state (
  id       smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  revision uuid NOT NULL DEFAULT gen_random_uuid()
);
INSERT INTO public.catalog_state DEFAULT VALUES;

CREATE TABLE public.app_release (          -- changed by the developer only
  id             smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  min_version    text NOT NULL DEFAULT '1.0.0',
  latest_version text NOT NULL DEFAULT '1.0.0',
  update_url     text NOT NULL
    DEFAULT 'https://play.google.com/store/apps/details?id=com.kodimalar.app'
);
INSERT INTO public.app_release DEFAULT VALUES;

CREATE TABLE public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE TABLE public.import_history (
  id              uuid PRIMARY KEY,   -- made by the browser; stops double publishing
  admin_email     text NOT NULL,
  csv_file_name   text NOT NULL,
  added_count     integer NOT NULL,
  changed_count   integer NOT NULL,
  unchanged_count integer NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);
```

A second migration seeds one `business_settings` row from the brand guidelines' placeholders, and the categories:

| key | name_en | name_ta (needs review) | Code prefix |
|---|---|---|---|
| `sarees` | Sarees | புடவைகள் | SAR |
| `chudidhars` | Chudidhars | சுடிதார்கள் | CHU |
| `kurtis-tops` | Kurtis & Tops | குர்திகள் & டாப்ஸ் | KUR |
| `lehengas` | Lehengas | லெஹங்காக்கள் | LEH |
| `blouses` | Blouses | பிளவுஸ்கள் | BLO |
| `nightwear` | Nightwear | இரவு உடைகள் | NGT |

### 3.1 Access rules

Supabase makes tables and functions in the `public` schema reachable from the internet unless we close them. The third migration does this. **Everything is closed first, then opened one item at a time.**

```sql
CREATE FUNCTION private.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT coalesce(auth.jwt() ->> 'aal', '') = 'aal2'      -- used the second step
     AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid());
$$;

-- For existing objects, and for ones created later by migrations:
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;   -- repeat for EVERY table
```

| Caller | May use |
|---|---|
| Not signed in (`anon`): the app | `get_status()` and `get_catalog()` only |
| Signed in (`authenticated`) | `admin_*` functions, each of which refuses non-admins |
| Nobody through the API | Tables directly |

Every function that uses `SECURITY DEFINER` must also have `SET search_path = ''` and write full names such as `public.products`. Every `admin_*` function must start with:

```sql
IF NOT private.is_admin() THEN
  RAISE EXCEPTION 'NOT_ALLOWED' USING ERRCODE = '42501';
END IF;
```

**Photos:** create a public bucket named `photos` that accepts only `image/webp`, up to 2 MB per file. Add one rule on `storage.objects`: signed-in admins may **insert** into this bucket. Grant `authenticated` permission to use the `private` schema and `is_admin()`, because this rule needs it. Nobody may replace or delete files through the API.

### 3.2 The catalog revision

The app downloads the catalog again only when `catalog_state.revision` differs from its saved copy. If a write forgets to change it, customers never see that write. Import, quick edit and business details must all follow this pattern:

```sql
SELECT revision INTO current_revision
  FROM public.catalog_state WHERE id = 1 FOR UPDATE;     -- one writer at a time
-- ... check, then write ...
UPDATE public.catalog_state SET revision = gen_random_uuid() WHERE id = 1;
```

Each function call is one transaction, so an error undoes everything. Do not change the revision when nothing changed.

It is a random ID, not a counter. After a restore, a counter could reuse an old number for different content, and phones would keep outdated data.

---

## 4. Public API

The app must use nothing else. Every request sends the publishable key in the `apikey` header.

| Request | Returns |
|---|---|
| `GET /rest/v1/rpc/get_status` | `Status`: a small check made often |
| `GET /rest/v1/rpc/get_catalog` | `Catalog`: everything the app shows |
| `GET /storage/v1/object/public/photos/<file name>` | A photo |

Both functions must be marked `STABLE`, or Supabase will not allow `GET`.

```ts
type Localized = { en: string; ta: string | null };

type Status = {
  revision: string;
  app: { minVersion: string; latestVersion: string; updateUrl: string };
};

type Catalog = {
  schema: 1;
  revision: string;
  categories: { key: string; name: Localized }[];   // in display order
  products: Product[];                              // newest first; active only
  business: {
    whatsappNumber: string;        // digits only
    phoneNumber: string;           // + and digits
    hours: Localized; location: Localized; delivery: Localized; story: Localized;
    orderTemplate: Localized; enquiryTemplate: Localized;
  };
};

type Product = {
  code: string;
  categoryKey: string;
  name: Localized;
  description: Localized;
  price: number;                   // whole rupees
  mrp: number | null;
  fabric: string | null;
  sizes: string[];
  colours: string[];
  care: string | null;
  available: boolean;
  images: { thumb: string; large: string; width: number; height: number }[];
};
```

**Rules**
- `get_catalog()` builds the whole response in **one SQL statement**, so the revision always matches the content.
- `thumb` and `large` are file names such as `abc-thumb.webp`. The app adds the address and path.
- App versions come from the `app_release` table, changed by the developer. They are not in the admin page, because a mistake could lock out every customer.
- Upload photos with a cache time of one year, because a changed photo gets a new name.
- The app never shows Supabase error text to customers.

**Size budget:** at most 300 KB compressed with 500 realistic products in both languages. If the business approaches this, reconsider paging before adding more products.

---

## 5. Catalog changes

There are two ways to change products: CSV import for bulk work, and quick edit for price and availability. Read this whole section before task 2.2.

### 5.1 Import flow

```text
Browser                                          Database
choose CSV and photos
check the CSV; prepare the photos
errors? -> list them, stop
        -------- rows, photo names, hashes ----> admin_preview_import
        <------- new, changed, issues ----------  (changes nothing)
user reads the preview and confirms
upload new photos to Storage
        -------- same rows, base revision -----> admin_apply_import
        <------- done, or refused --------------  (all or nothing)
```

The user can select many photos directly; no ZIP file is needed.

### 5.2 Limits

| Item | Limit |
|---|---|
| CSV | 2 MB, 1,000 rows |
| Photos in one upload | 200 files, 20 MB each |
| Prepared photo | 2 MB, enforced by the bucket |

### 5.3 Reading the CSV

1. Decode using `new TextDecoder('utf-8', { fatal: true })`. It removes the byte order mark and throws if the file is not UTF-8.
2. Parse with `papaparse`. Trim and lower-case the headers. Treat any parsing error as an error for the user.
3. A cell can contain line breaks, so do not count file lines. Report the spreadsheet row: the header is row 1, and the first product is row 2. Keep blank rows while parsing so later numbers stay correct, then skip them.
4. A missing column is an error, even one whose cells may be empty, because it would silently erase that detail on every product. Only `row_version` may be absent. An unknown column is a warning. Duplicate headers are an error; check the header row yourself, because the parser may rename duplicates.
5. Apply `restoreCell` (section 5.8), trim, convert to Unicode NFC form, and turn empty cells into `null`.

### 5.4 Row rules

| Column | Rule | Example message |
|---|---|---|
| `product_code` | Upper-case it, then match `^[A-Z]{3}-\d{3,5}$` | Use three letters, a dash and a number, such as SAR-001. |
| | Prefix is not a month (JAN, FEB, MAR, APR, MAY, JUN, JUL, AUG, SEP, OCT, NOV, DEC) | Excel turns MAR-001 into a date. Choose another prefix. |
| | No duplicates in the file | SAR-001 is also on row 7. |
| `category` | Matches a category key or English name, ignoring case | "Saree" is not a category. Use one of: Sarees, ... |
| `name_en` | 1-120 characters | |
| `name_ta` | Up to 120 characters | |
| `description_en`, `description_ta` | Up to 2,000 characters; English required | |
| `name_ta`, `description_ta` | Must not contain `??` | The Tamil text was lost when the file was saved. Save it as "CSV UTF-8". |
| `price`, `mrp` | Match `^\d+(\.0{1,2})?$`, from 1 to 1,000,000 | Write 1499, without ₹ or commas. |
| `mrp` | Not lower than `price` | MRP 999 is lower than the price 1499. |
| `sizes`, `colours` | Split on `\|`, trim, drop blanks, no repeats, at most 20 | |
| `fabric`, `care` | Up to 200 and 500 characters | |
| `images` | 1-8 names; lower-case, then match `^[a-z0-9][a-z0-9._-]*\.(jpg\|jpeg\|png\|webp)$` | Use only letters, numbers, dots, dashes and underscores. |
| | Each was selected now or is already in `images` | sar-001-2.jpg was not selected and has not been uploaded before. |
| `available`, `active` | `yes` or `no`, ignoring case | |
| `row_version` | Optional; blank or a whole number. Included in exports, not in the template | Leave this column as it was exported. |

> **Why the `??` check matters:** Excel's plain CSV format replaces Tamil letters with question marks. That file is still valid UTF-8, so decoding cannot catch it.

Collect **all** problems, not only the first:

```ts
type Issue = {
  level: 'error' | 'confirm' | 'warning';
  row: number | null;
  column: string | null;
  message: string;         // plain language, including how to fix it
};
```

`error` blocks the import. `confirm` needs a ticked box before publishing. `warning` is information.

### 5.5 Preparing photos

For each selected photo that a CSV row mentions, **one at a time** to limit memory use:

1. Two selected files with the same name, ignoring case, are an error. A file no row mentions is a warning and is not uploaded.
2. Compute the SHA-256 of the original bytes with `crypto.subtle`.
3. Decode with `createImageBitmap(file, { imageOrientation: 'from-image' })`, so phone photos are upright. A failure means the file is not a usable photo.
4. Draw it on a canvas and export WebP at quality 0.8: `<hash>-thumb.webp` (480 px wide) and `<hash>-large.webp` (1200 px wide), never enlarging. Release the bitmap afterwards.
5. Check that the result's type really is `image/webp`. Some browsers silently produce PNG; then ask the user to use current Chrome or Edge.

Drawing on a canvas also removes hidden photo data, such as the owner's home location. Never upload the original file.

Upload only after the user confirms. If a file with that name already exists, treat it as success, because the name comes from the content.

### 5.6 Preview

`admin_preview_import(product_rows, photos)` changes nothing. It labels each product **new**, **changed** (with old and new values, including photos) or **unchanged**, returns the current revision, and adds a `confirm` issue for each of these:

| Situation | How to detect it | Message example |
|---|---|---|
| **Old file:** the product changed after the file was exported | `row_version` is present and lower than the database's, and the row changes something | SAR-004 changed after you downloaded this file. Price is now ₹1,299; your file will set ₹1,499. |
| **Undoing a quick edit** | `row_version` is blank, `quick_edited_at` is set, and the row changes `price` or `available` | SAR-009 was marked sold out on 4 Jan. Your file will put it back on sale. |
| **Shared photo:** a replaced photo is also used by other products | A new photo's hash differs from the stored hash for the same name. Find **every** product using it, including those not in the CSV | sar-001-1.jpg will also change on SAR-014, which is not in your file. |

The database returns codes and values; the admin page writes the sentences.

### 5.7 Apply

`admin_apply_import(import_id, csv_name, product_rows, photos, base_revision, confirmed)`:

```text
check the user is an admin
lock catalog_state
id already in import_history            -> return the earlier result; do nothing
base_revision differs from current      -> refuse: CATALOG_CHANGED
compare again, using the same private function as the preview
has 'confirm' issues, not confirmed     -> refuse: CONFIRMATION_NEEDED
a new photo's two files not in Storage  -> refuse: PHOTO_MISSING
nothing changes                         -> return; keep the revision
upsert images by file_name
upsert new and changed products by code:
  row_version + 1, quick_edited_at = NULL, updated_at = now()
  replace their product_images
insert import_history
change the revision
```

The checks run in the database because a browser can be out of date or bypassed. Products not in the CSV are never edited, apart from the shared-photo case shown in the preview. If the import is refused after photos were uploaded, the unused files are harmless and the monthly cleanup removes them.

### 5.8 Export

Export **all** products, including hidden ones, with the template's columns followed by `row_version`. Start the file with a UTF-8 byte order mark so Excel displays Tamil correctly.

Read them with `admin_list_products()`, which returns one JSON value. Reading rows normally through Supabase can silently stop at a row limit, giving an incomplete export.

A cell starting with `=`, `+`, `-`, `@`, tab or carriage return could run as a formula:

```ts
export const protectCell = (v: string) => (/^'*[=+\-@\t\r]/.test(v) ? `'${v}` : v);
export const restoreCell = (v: string) => (/^'+[=+\-@\t\r]/.test(v) ? v.slice(1) : v);
```

### 5.9 Quick edit

`admin_quick_edit(product_code, known_version, new_price, new_available)` handles everyday changes from a phone.

1. If `row_version` no longer matches, change nothing. The page says: "This product was just changed. Check it and try again."
2. If the price would be above the MRP, ask the user to correct the price, or use a CSV to change the MRP.
3. Otherwise save: `row_version + 1`, `quick_edited_at = now()`, and change the revision.

### 5.10 Photo cleanup

`scripts/clean-photos.ts` removes files from the bucket whose hash is not in `images` **and** which are more than 30 days old. The wait protects phones showing an older saved catalog and imports in progress. It lists files by default and deletes only with `--apply`. Delete through the Storage API, never with SQL, which would leave the real file behind.

---

## Phase 0: Setup

### Task 0.1 Install tools

Git, GitHub CLI, Node.js 26 and the Supabase CLI are installed. Docker is needed from Phase 2, for database tests only. This PC has 16 GB of memory and a 4-core processor, which is enough.

1. Open PowerShell **as administrator**:

   ```powershell
   winget install --id Microsoft.VisualStudioCode -e
   wsl --install --no-distribution
   winget install --id Docker.DockerDesktop -e
   ```

   If an ID is not found, run `winget search <name>` or use the product's official website.
2. Restart. Open Docker Desktop, check that its licence suits the business, accept, and wait until the engine is running.
3. If PowerShell blocks `npm`, use `npm.cmd` and `npx.cmd`, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
4. On the phone, install **Expo Go** and WhatsApp.

**Done when**
- [ ] `git --version`, `node --version` and `docker compose version` print versions.
- [ ] `docker run --rm hello-world` prints a welcome message.

### Task 0.2 Online repository

The local repository, `.gitignore` and first commits already exist.

1. Create a **private** GitHub repository and turn on two-step sign-in.
2. Check the author name with `git config user.name` and `git config user.email`. Correct them before the first push, because commits keep them permanently.
3. Push `main`.

**Done when**
- [ ] The private repository shows the existing commits and no `.env` file.

### Task 0.3 Brand copy script

Each project can read only its own folder. Create `scripts/sync-brand.ps1`:

| From | To |
|---|---|
| `brand/fonts/*.ttf`, `*OFL.txt` | `mobile/assets/fonts/`, `admin/public/fonts/` |
| `brand/logo/*` | `mobile/assets/logo/`, `admin/public/logo/` |
| `brand/tokens.json` | `mobile/src/theme/tokens.json`, `admin/src/theme/tokens.json` |

Skip a destination whose project does not exist yet. Always edit `brand/` and rerun; never edit the copies. Commit the copies separately from other work.

**Done when**
- [ ] Running it twice gives the same result with no errors.

### Task 0.4 Start the slow items (owner)

These depend on other companies or people. Start now; they do not block development.

- [ ] Turn on two-step sign-in for Supabase and GitHub, and create a free Expo account. They should belong to the business, not to a developer.
- [ ] Read the current [Google Play testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en-IN) and decide Q4. An organisation account needs a D-U-N-S number; guides say it is generally exempt from the 12-tester rule, so confirm this with Google.
- [ ] Create the Play Console account and finish identity checks.
- [ ] List at least 15 people with Android phones and Google accounts who agree to test for 14 days. This allows for people dropping out.
- [ ] Do the name and trademark checks in the brand guidelines **before** buying the domain.
- [ ] Find a Tamil reviewer (Q7).
- [ ] Start taking real product photos following the brand guidelines.

> **Gate 0:** tools work, code is backed up online, and the slow items have started.

---

## Phase 1: Thin version, end to end

The goal is to prove the riskiest connections early: an installed app on mobile data, talking to Supabase. Keep it plain; no styling or CSV yet. Build it as the real project, because later tasks extend it.

### Task 1.1 Supabase project and schema

1. The project `kodimalar-dev` exists in Mumbai. Its database password is in the root `.env` file, which Git ignores; also keep it in a password manager.
2. In the project root:

   ```powershell
   npm install -D typescript tsx vitest pg @types/node @types/pg
   npx supabase init
   npx supabase login
   npx supabase link --project-ref <dev project ref>
   npx supabase migration new initial_schema
   npx supabase migration new seed_reference_data
   npx supabase migration new access_rules
   ```
3. Fill in the migrations from section 3. Create `get_status()` and `get_catalog()` in a fourth migration, in the final format from section 4. Close access **before** adding any function.
4. Preview and apply to the development project:

   ```powershell
   npx supabase db push --dry-run
   npx supabase db push
   ```
5. In the dashboard, turn **off** public sign-ups. Record this and every other dashboard setting in `docs/OPERATIONS.md`, because migrations do not include them.
6. Add one test product using the SQL editor.

**Done when**
- [x] Calling `get_catalog` with the publishable key returns the product and six categories with readable Tamil.
- [x] Reading `products` directly with the same key is refused.
- [x] Supabase's security advisor shows no unexplained warnings.

### Task 1.2 API check

Create `scripts/check-api.ts`. It reads the address and publishable key from settings, and checks that:

- `get_status` and `get_catalog` answer, and their revisions match;
- the catalog has the format from section 4;
- reading `products` directly, and calling an `admin_*` function if one exists, are refused.

It prints one line per check and fails if any is wrong. Use it after every database release.

**Done when**
- [x] It passes against `kodimalar-dev`, and fails when given a wrong address.

### Task 1.3 App project

1. In the [Expo documentation](https://docs.expo.dev), choose the newest **stable** SDK that supports the installed Node.js version and meets Google Play's current target API requirement. Record the choice here: **SDK 58**, chosen on 30 December 2026; it supports Node.js 26.
2. Create the project:

   ```powershell
   npx create-expo-app@latest mobile --template blank-typescript
   cd mobile
   npx expo install react-native-screens react-native-safe-area-context expo-image expo-font expo-splash-screen expo-localization expo-sqlite expo-application expo-constants expo-updates @expo/vector-icons
   npm install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs
   npx expo install --dev jest-expo jest @types/jest
   npx expo-doctor
   ```

   If the created project uses a different SDK from your choice, recreate it with the template for the chosen SDK. If the tool created its own `.git` folder inside `mobile`, remove that folder, because this project has one repository.
3. If the Play Store version of Expo Go does not support this SDK, install the matching one from the link `npx expo start` offers.
4. Create `mobile/.env` with `EXPO_PUBLIC_API_URL=https://<project ref>.supabase.co` and `EXPO_PUBLIC_API_KEY=<publishable key>`. Values starting with `EXPO_PUBLIC_` are visible to anyone with the app; never put a secret there. Do not add the Supabase library; two simple requests do not need it.
5. Build one plain screen: product name, price, and a button that opens WhatsApp with the product code. Set your **own** number in the development database.

**Testing on an Android phone:** run `npx expo start` and scan the code with Expo Go. The catalog comes from the internet, so no local server is needed. The phone and PC need the same Wi-Fi only for loading the app code; if that is a problem, use `npx expo start --tunnel`.

**Done when**
- [ ] The screen shows the product in Expo Go, and WhatsApp opens with the message.
- [x] `npx tsc --noEmit` and `npx expo-doctor` report no problems.

### Task 1.4 Installed app on mobile data

1. In `mobile`, run `npx eas-cli@latest login`, then `npx eas-cli@latest init`.
2. In `app.config.ts`, read `APP_VARIANT`:

   | Variant | Name | Package |
   |---|---|---|
   | `preview` | Kodimalar Preview | `com.kodimalar.app.preview` |
   | `production` | Kodimalar | `com.kodimalar.app` |

   Different packages let both be installed together, and avoid signing conflicts between test APKs and the Play Store version. Set `runtimeVersion: { policy: 'appVersion' }`.
3. Create `eas.json`:

   ```json
   {
     "cli": { "appVersionSource": "remote" },
     "build": {
       "preview": {
         "environment": "preview",
         "channel": "preview",
         "distribution": "internal",
         "autoIncrement": true,
         "android": { "buildType": "apk" }
       },
       "production": {
         "environment": "production",
         "channel": "production",
         "autoIncrement": true,
         "android": { "buildType": "app-bundle" }
       }
     }
   }
   ```
4. Store `APP_VARIANT`, `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_API_KEY` in the matching EAS environments, with plain-text visibility. Local `.env` files are for Expo Go only.
5. Make `app.config.ts` stop with an error when `APP_VARIANT` is `production` and the address is missing, is not `https://`, or contains `supabase.co`. This prevents publishing an app tied to a test address.
6. Build and install:

   ```powershell
   npx eas-cli@latest build --platform android --profile preview
   ```
7. Prove remote updates work: change a word on the screen, publish, and reopen the app twice.

   ```powershell
   npx eas-cli@latest update --channel preview --environment preview --message "Test update"
   ```

**Done when**
- [x] The installed app loads the product with Wi-Fi **off** and opens WhatsApp.
- [ ] It also loads using a second mobile provider, for example both Jio and Airtel.
- [x] The changed word appears without installing a new APK.
- [x] A deliberate production configuration with the test address fails.

### Task 1.5 Automated checks

Create `.github/workflows/ci.yml`, running on every pull request and on `main`:

| Job | Steps |
|---|---|
| Database | `npx supabase start`, database tests |
| Admin (from Phase 3) | `npm ci`, type check, tests, build |
| App | `npm ci`, type check, tests, `npx expo-doctor` |

Run the jobs in parallel. Add a check that fails if a Supabase secret key (`sb_secret_`) appears in the repository. Protect `main` so changes need passing checks, if the GitHub plan allows it for private repositories. Otherwise, reviewers must check the result.

**Done when**
- [x] A pull request with a deliberate type error shows as failed.

> **Gate 1:** the owner opens the installed preview app on mobile data and sees a product from Supabase. Approved by the owner on 30 December 2026. The second mobile provider is still to be tried.

---

## Phase 2: Database

### Task 2.1 Database tests and access rules

1. Start the local database with `npx supabase start`. `npx supabase db reset` rebuilds it from the migrations and `seed.sql`.
2. In `db-tests/`, connect with `pg` to the local database. Setup must stop unless the host is `127.0.0.1`, so tests can never touch a shared project.
3. Run each test in a transaction that is rolled back. Act as different users like this:

   ```sql
   SELECT set_config('request.jwt.claims',
     '{"sub":"<user id>","role":"authenticated","aal":"aal2"}', true);
   SET LOCAL ROLE authenticated;
   ```
4. Write tests that read PostgreSQL's own lists, so future mistakes are caught automatically:
   - Every table in `public` has row level security enabled.
   - `anon` can run exactly `get_status` and `get_catalog`, and can read no table.
   - Every `SECURITY DEFINER` function in our two schemas sets `search_path`.

**Tests:** every `admin_*` function refuses: not signed in, signed in but not an admin, and an admin who skipped the second step.

**Done when**
- [x] All tests pass, and adding an unprotected test table makes them fail.

### Task 2.2 Import functions

Build one private comparison function, then `admin_preview_import` and `admin_apply_import` on top of it (sections 5.6 and 5.7).

| Test | Expected |
|---|---|
| Import into an empty catalog | Every product is new |
| Same data again | Every product unchanged; revision unchanged |
| One price changed | One changed product, listing `price` |
| Same photo name, different hash | Product changed; photo address changes |
| Replaced photo also used by a product **not in the CSV** | That product is named in a `confirm` issue |
| Old `row_version` and a different price | `confirm` issue with both prices |
| Sold out by quick edit, then uploaded as available without `row_version` | `confirm` issue |
| `confirm` issues but not confirmed | Refused |
| One row breaking a table rule, among good ones | Nothing is written |
| Product missing from the file | Untouched |
| Photo not in Storage | Refused |
| Same import ID sent twice | One import; same answer |
| Two previews, both applied | Second refused as out of date |
| 1,000 rows | Finishes in under 5 seconds |

For the simultaneous case, use two connections and clean up afterwards, because one rolled-back transaction cannot show it.

**Done when**
- [x] All tests pass.

### Task 2.3 Other admin functions

Build `admin_list_products`, `admin_quick_edit`, `admin_save_business` and `admin_list_imports` (latest 50). `admin_save_business` also checks that every template contains `{code}` and uses only `{name}`, `{code}`, `{price}`, `{size}` and `{colour}`.

**Tests:** old `row_version` changes nothing; price above MRP refused; revision changes only after a successful change; the product list includes hidden products and is complete with 1,000 rows.

**Done when**
- [x] All tests pass.

### Task 2.4 Complete the public catalog

**Tests:** hidden products missing; sold-out products present; order is newest first; photo order; empty catalog returns empty lists, not `null`; revision matches between status and catalog.

**Done when**
- [x] All tests pass locally, and the migrations are applied to the development project.
- [x] With 500 generated products containing realistic text in both languages, the compressed catalog from the development project is at most 300 KB. Record the size here: `192 KB`. If it is higher, stop and ask.
- [x] The generated products are removed again.

> **Gate 2:** show the owner the catalog on the phone, the passing tests, and a refused request from a non-admin.

---

## Phase 3: Admin page

### Task 3.1 Project and sign-in

1. Create `admin/` with Vite's React and TypeScript template. Add `@supabase/supabase-js`, `papaparse`, `zod` and a small router.
2. Read the server address and publishable key from settings, in `supabase.ts` only. During development the page runs on the PC with `npm run dev` and uses `kodimalar-dev`.
3. Do not use sign-in methods that redirect through another site, such as Google; they can expose the `supabase.co` address.
4. Sign-in steps: email and password, then a code from an authenticator app. On first use, show the QR code to register the app. Without the second step, show nothing else.
5. Create users in the Supabase dashboard, then add their ID to `admin_users` with SQL. Require at least 12 characters for passwords. Write the steps, including how to help a user who lost their phone, in `docs/OPERATIONS.md`.
6. Keep the session in `sessionStorage`, so closing the browser signs out.
7. Prepare these headers for the live web host: a content security policy that allows only the page itself and the API address (plus `blob:` for photo previews), `X-Frame-Options: DENY`, `Referrer-Policy: same-origin` and `X-Robots-Tag: noindex`.

**Done when**
- [x] A user without the second step, and a user not in `admin_users`, can see and change nothing.
- [x] Changing the address setting is enough to move the page to another server.

### Task 3.2 Layout

1. Create the shared layout with the logo and navigation: **Products, Upload, History, Business details, Sign out**.
2. Generate CSS variables from the brand tokens, and follow the brand guidelines.
3. Never use `dangerouslySetInnerHTML`.
4. Translate database codes such as `CATALOG_CHANGED` into plain sentences in one file.

**Done when**
- [ ] Pages work at 360 px and 1280 px wide, and by keyboard alone with visible focus. (Widths are tested; the keyboard still needs a person.)

### Task 3.3 Products and quick edit

Show all products, including hidden ones, with a photo, code, name, price and status. Add search and an availability filter. Follow section 5.9.

1. Design for one-handed phone use, with a large **Mark sold out / Mark available** button on each product.
2. While saving, disable that product's button. Then show a clear result and stay at the same place in the list.
3. Price has its own small form with a Save button.

**Done when**
- [ ] On a phone, a signed-in user finds a product and marks it sold out in under 20 seconds.
- [ ] The change appears in the app after a refresh.

### Task 3.4 CSV checks

Build `csv.ts` and `rowSchema.ts` from sections 5.3 and 5.4 as plain functions. Pass in the categories and known photo names.

**Tests:** at least one passing and one failing case for **every** rule in the 5.4 table, plus: with and without a byte order mark; UTF-16 rejected; quoted cells with commas and line breaks, and blank rows, with later row numbers still correct; several errors reported together; `protectCell` then `restoreCell` returns the original for `=1+1`, `-5`, `'=x` and normal text.

**Done when**
- [x] All tests pass, and every message says how to fix the problem.

### Task 3.5 Photo preparation

Build `photos.ts` from section 5.5. Test it in a real browser with Vitest's browser mode or Playwright, because simulated browsers cannot process images.

**Tests:** both files have the right widths; a sideways photo becomes upright; location data is gone; a text file named `.jpg` rejected; duplicate names rejected; a small photo is not enlarged.

**Done when**
- [x] All tests pass, and 50 phone photos can be prepared without the page freezing or crashing.

### Task 3.6 Upload, preview and export

1. The page has the CSV and photo selectors, a template download, an export button and short instructions. Recommend: download the current catalog, edit it, and upload it the same day.
2. Show progress while photos are prepared and uploaded, and warn before leaving the page.
3. On errors, show row, column and message, and state clearly: **"Nothing was changed."**
4. When ready, show in this order: items needing confirmation with one tick box, warnings, then new and changed products with old and new values. The button reads **"Publish 5 changes"**, using the real number. With no changes, show no button.
5. Create the import ID once per preview and reuse it when retrying, so a lost connection cannot publish twice.

**Done when**
- [ ] A changed price is published and appears in the app.
- [x] A file with three errors lists all three and changes nothing.
- [x] Double-clicking Publish, or retrying after going offline, applies the import once.
- [x] Export, then upload, shows every product unchanged, including Tamil.

### Task 3.7 History and business details

1. History shows the latest 50 imports: date, user, file and counts.
2. The business form edits every field in `business_settings`. Keep what the user typed when there is an error.
3. Show a warning on every page while the number is `910000000000`.

**Done when**
- [ ] Changed opening hours appear in the app after a refresh.
- [x] An unknown placeholder such as `{prise}` is rejected with a helpful message.

### Task 3.8 Sample data

1. Create `sample-data/products.csv` with 18 products, three per category. Include one sold out, one hidden, one without Tamil text, one with `&` in its name, one without an MRP, one with several photos, and two sharing a photo.
2. Download portrait photos from Pexels or Unsplash after reading the current licence. Avoid visible brands. For nightwear, choose modest or product-only photos.
3. Record the file name, page address, photographer, licence and date in `IMAGE_SOURCES.md`.
4. Upload everything through the development admin page.

**Done when**
- [x] The catalog contains 17 products, because one is hidden, and every photo has a source entry.

> **Gate 3:** a business user, not the developer, uploads a changed CSV and marks an item sold out using only the instructions on screen. Fix the places where they hesitate. Approved by the owner on 30 December 2026, after uploading the sample catalog and marking two products sold out and available again. The file boxes, the publish step and the status label were unclear and have been fixed.

---

## Phase 4: Android app

### Task 4.1 Theme and fonts

1. Run `scripts/sync-brand.ps1`. `theme/index.ts` turns `tokens.json` into typed values.
2. Load each font file as its own family: `Arima-600`, `MuktaMalar-400`, `MuktaMalar-600`, `MuktaMalar-700`. Choose weight by family name, and do **not** also set `fontWeight`.
3. Build `AppText` with a `variant` (`display`, `title`, `section`, `body`, `label`, `price`, `caption`). Use it for all text.
4. Keep the splash screen until fonts load. If loading fails, continue with system fonts.

**Done when**
- [ ] A test screen shows every style in both languages, including `₹1,25,000`, unclipped at normal and largest phone font sizes.

### Task 4.2 Languages

1. `en.ts` holds all app text. `ta.ts` must have the same keys, so a missing translation is a type error.
2. Use the saved choice, then the phone's language, then English. Save the choice in `expo-sqlite/kv-store`.
3. Add `pick(value, language)`, which returns English when Tamil is empty.
4. Keep a list of all Tamil text for the reviewer. Do not treat machine translation as finished.

**Done when**
- [ ] Switching language updates every screen at once and survives a restart.

### Task 4.3 Catalog store and offline use

`store.ts` saves one record containing the complete `Catalog`. `CatalogProvider` gives it to all screens, with this state:

```ts
type CatalogState = {
  catalog: Catalog | null;
  phase: 'starting' | 'ready' | 'unavailable';   // unavailable: nothing saved, no connection
  refreshing: boolean;
  offline: boolean;                              // last refresh failed
};
```

```text
start:
  read the saved record; ignore it if damaged or if schema is not 1
  if found: show it at once
  refresh()

refresh():                       -- if one is already running, return that one
  status = get_status
  if saved revision differs from status.revision:
    catalog = get_catalog
    check its structure          -- before saving anything
    save it, then show it
  offline = false
  on any error: keep the current catalog, offline = true, report nothing to the user
                except the notice
```

1. **A failed refresh must never delete or replace the saved catalog.** Saved data has no expiry date.
2. Refresh on start, on pull-down, and when the app returns to the foreground after more than one minute.
3. `getJson()` adds the server address and key, stops after 15 seconds, and reports whether the failure was the network, the server or an invalid response.
4. Show the offline notice only when a refresh failed and saved data is shown. Show a full-screen retry when there is no data.
5. Photos already viewed stay on the phone. Others show the brand placeholder offline. Do not download every photo in advance, because that uses customers' mobile data.

**Tests**, with a fake server and storage: first start online; first start offline; saved catalog with the same revision does not download again; new revision replaces it; **offline restarted twice in a row still has the catalog**; server error 500 keeps it; invalid response keeps it; damaged saved record is ignored; two simultaneous refreshes make one request.

**Done when**
- [x] All tests pass.
- [ ] On a real phone: load, turn on airplane mode, then close and reopen **twice**. The catalog, search and viewed photos still work.

### Task 4.4 Small functions

| Function | Rules |
|---|---|
| `formatPrice(149900)` | Returns `₹1,49,900`. Write and test the grouping by hand, so it does not depend on the phone |
| `filterProducts(products, category, text)` | Matches code, English name and Tamil name. Trims, ignores case and uses Unicode NFC |
| `compareVersions(a, b)` | Compares numbers, so `1.10.0` is newer than `1.9.0` |
| `buildOrderMessage(template, values)` | See below |
| `openWhatsApp(number, message)` | `https://wa.me/${digits}?text=${encodeURIComponent(message)}` |
| `callShop(number)` | `tel:` link |

```ts
type MessageValues = {
  name: string; code: string; price: string; size?: string; colour?: string;
};

export function buildOrderMessage(template: string, values: MessageValues): string {
  const get = (key: string) => values[key as keyof MessageValues] ?? '';
  return template
    .split(/\r?\n/)
    .map((line) => {
      // Drop a part such as "Size: {size}" when the product has no size.
      const kept = line.split(' | ').filter((part) =>
        [...part.matchAll(/\{(\w+)\}/g)].every((m) => get(m[1]) !== ''));
      return kept.length === 0 ? null : kept.join(' | ');
    })
    .filter((line): line is string => line !== null)
    .join('\n')
    .replace(/\{(\w+)\}/g, (_, key: string) => get(key));
}
```

If a link cannot be opened, show a message containing the phone number.

**Tests:** prices 999, 1499, 125000 and 10000000; messages with size and colour, one of them, and neither; names containing `&`, `$&`, `{price}`, emoji and Tamil, which must appear exactly as written; template with Windows line endings.

**Done when**
- [x] All tests pass.

### Task 4.5 Navigation

```ts
type CatalogStackParams = { Catalog: undefined; ProductDetails: { code: string } };
type TabParams = { CatalogTab: undefined; About: undefined };
```

Pass only `code`; the details screen finds the product in the catalog store. Use translated tab labels with icons.

**Done when**
- [ ] Android's back button returns from Details to the same place in the list.

### Task 4.6 Catalog screen

1. Header: logo and language switch. Below it: search and category chips, starting with **All**.
2. Search works on the saved catalog, so it is instant and works offline. It applies within the chosen category.
3. Use a two-column `FlatList` keyed by product code. When the number of items is odd, the last card must not stretch.
4. Card: 3:4 thumbnail, name up to two lines, price, and MRP only when higher than the price. No fixed card height, because text can grow.
5. Handle: first load (grey card shapes), empty catalog, empty category, no search results, unavailable with retry, offline notice and refreshing.
6. Give each card one screen reader label: name, price and, if relevant, "Sold out".

**Done when**
- [ ] Every state has been seen on a phone in both languages.
- [ ] Scrolling is smooth with 500 products in an installed preview build.

### Task 4.7 Product details screen

1. Swipeable photos with a position indicator.
2. Name, code, price, MRP, fabric, description and care. Hide empty fields.
3. Sizes and colours:
   - One option: select it automatically.
   - Missing choice when Order is tapped: scroll to it and show "Choose a size". Do not disable the button without explaining.
   - If a refresh removes the selected option, clear it and ask again.
4. Fix the order bar to the bottom, above the system navigation area, with room for content to scroll clear of it.
5. Sold out: show **Ask about availability** with the enquiry template, without requiring a choice.
6. If a refresh removes the product, say so and offer a way back.
7. While offline, add near the price: "Price and availability will be confirmed on WhatsApp."

**Done when**
- [ ] WhatsApp opens with the right message for: sizes and colours, no sizes, sold out, and a name containing `&`.
- [ ] Opening the app and ordering a product with sizes takes about four taps.

### Task 4.8 About screen

Show the logo, tagline, story, hours, location, delivery information, WhatsApp and call buttons, a privacy policy link and the app version. Business details come from the catalog. This WhatsApp button opens a chat without a product message.

**Done when**
- [ ] Editing the hours in the admin page updates the screen after a refresh.

### Task 4.9 Version messages and crash reports

These must be in the first public release, because an installed app cannot gain them without an update.

1. Compare the installed version from `expo-application` with `status.app`:

   | Installed version | Show |
   |---|---|
   | Below `minVersion` | Full-screen "Please update", with update, WhatsApp and call buttons |
   | Below `latestVersion` | Notice that can be dismissed; do not repeat it for the same version |
   | Otherwise, or version data is missing or invalid | Nothing. Never block a customer because of bad data |

2. Add Sentry following its current Expo guide. Send crashes only: no screen recordings, performance tracing or personal details. Remove search text and WhatsApp links from reports. Keep the upload token as an EAS secret.
3. Turn crash reporting off in development.

**Tests:** each row above, including invalid version text.

**Done when**
- [ ] A deliberate crash in the preview app appears in Sentry with readable file names, and contains no personal data.
- [x] Raising `min_version` in the development `app_release` table shows the update screen.

### Task 4.10 Quality pass

- [ ] Works on a 360dp-wide screen, in both languages, at the largest font size.
- [ ] Every control can be reached and understood using TalkBack.
- [ ] Touch targets are at least 48dp.
- [ ] No warnings from our code appear in the terminal.
- [ ] Tested on an older, low-memory Android phone as well as a recent one.
- [ ] Automated checks pass.

> **Gate 4:** the owner uses an installed preview app and approves the look and wording.

---

## Phase 5: Release

### Task 5.1 Production project and domain

Needs answers to Q2 and Q3, and the owner's approval of the current costs.

1. Buy the domain and turn on two-step sign-in for it.
2. Create the Supabase project `kodimalar-prod` in Mumbai, on a paid plan. Check first how the plan bills several projects; keeping `kodimalar-dev` in a separate free organisation may avoid extra cost.
3. Apply every dashboard setting listed in `docs/OPERATIONS.md`, starting with sign-ups **off**.
4. Choose how to provide `api.<domain>`:

   | | Supabase custom domain | Cloudflare Worker |
   |---|---|---|
   | Extra cost when checked | About US$10 a month | Free plan, up to 100,000 requests a day |
   | Extra code | None | A small forwarder using the same paths |
   | If a block targets Supabase's network, not only its name | May still fail | Phones contact only Cloudflare |
   | Changing backend later | Tied to Supabase | Can point elsewhere |

   Recommended: the Cloudflare Worker, if someone can maintain it; otherwise the custom domain. A Worker must forward only the paths the app and admin page use, and pass responses through without reading them.
5. Choose a static web host for `admin.<domain>` and `/privacy`, because Supabase does not serve web pages. Cloudflare can do both jobs.
6. If the address supports rate limits, allow about 300 requests a minute per address. Mobile customers often share an address. Do not use browser challenges; the app cannot complete them.

**Done when**
- [ ] Production has different keys and passwords from development.
- [ ] Changing a product in development does not affect production.
- [ ] `check-api.ts` passes against `https://api.<domain>`.
- [ ] The production admin page makes no request to `supabase.co`.

### Task 5.2 Production deployment

1. Create `.github/workflows/deploy-production.yml`, started by hand for a chosen Git tag. Steps, stopping at the first failure:

   ```text
   run all automated checks
   run the backup workflow
   supabase db push --dry-run, then db push
   deploy the admin page, and the Worker if one is used
   run check-api.ts against https://api.<domain>
   ```
2. Keep the production password and tokens as secrets in a protected GitHub environment. If the GitHub plan supports it, require the owner's approval.
3. Migrations must work with the previous version of the code: add first, and remove old columns only in a later release. Then a faulty admin page or app update can be rolled back without touching the database.
4. Create the real admin user (Q1).

**Done when**
- [ ] A tagged release is deployed without using the production password on a PC.
- [ ] Rolling back the admin page to its previous version was practised.

### Task 5.3 Backup and restore

Supabase's paid plan makes daily database backups. We also keep our own, because a lost or locked account would take those with it. **Do not assume that database backups contain the photo files.**

1. Create `.github/workflows/backup.yml`, running every night:

   ```text
   pg_dump the data of the public schema, without admin_users
   check it with pg_restore --list
   copy the dump to private storage at another provider
   copy new photos there with rclone copy (never sync, which can delete)
   report success to the monitoring service
   ```

   - Use the same PostgreSQL major version as the project. GitHub's computers may be unable to use Supabase's direct address, so use the session pooler address.
   - Copy photos after the dump, so every photo it mentions is included.
   - Keep dumps for 30 days, using a lifecycle rule on the dump folder only.
2. `admin_users` is left out because its accounts live in Supabase Auth and would not exist in a new project. Admin users are created again after a restore.
3. Write and test the restore steps in `docs/OPERATIONS.md`:

   ```text
   create a new Supabase project and apply all migrations
   empty the seeded tables, then restore the dump
   copy the photos into its bucket
   create admin users and apply the dashboard settings
   point our own address to the new project
   ```

**Done when**
- [ ] An outside backup was restored into a temporary project. Product count, Tamil text and photos match, and Expo Go works with it.
- [ ] A deliberately failed backup triggers an alert.
- [ ] The restore steps and time taken are written down.

### Task 5.4 Monitoring and cleanup

| Check | Alert when |
|---|---|
| Outside monitor calling `get_status` every 5 minutes, sending the publishable key | Two checks fail in a row |
| Backup success report | None received for 26 hours |
| Usage at Supabase and other providers | A plan limit is 80% used, where they offer alerts |
| Sentry | New type of crash |

Send alerts to at least two people or addresses. Build `scripts/clean-photos.ts` from section 5.10, and review its first production list by hand. Run it monthly.

**Tests for the cleanup:** used photo kept; unused recent photo kept; unused old photo listed, and deleted only with `--apply`; files with unexpected names untouched.

**Done when**
- [ ] A deliberately broken test monitor sends a real alert.
- [ ] Cleanup tests pass.

### Task 5.5 Real content

Start production with an empty catalog. Never import the sample data there.

- [ ] Real business details entered (Q6).
- [ ] Real products and photos uploaded by the business user.
- [ ] Tamil text approved (Q7).
- [ ] Privacy policy on our own web address, at `/privacy`, in English and Tamil. It names the business and a contact, and covers crash reports, update checks, the service providers used (Supabase, Expo, Sentry and any web host), their logs, and the move to WhatsApp for orders. The owner approves it, with professional advice if needed.
- [ ] Trademark and name checks finished.

### Task 5.6 Production build

Confirm Q5 first.

1. In `app.config.ts`, set light mode, `app-icon.png`, the adaptive icon (`adaptive-foreground.png` on `#7A1E3A`) and the splash screen (`splash-mark.png` on `#FBF8F3`).
2. Set the production EAS environment to `https://api.<domain>`. Set `EXPO_PUBLIC_PRIVACY_URL` there to `https://<domain>/privacy`; the build stops without it.
3. Run `npx eas-cli@latest build --platform android --profile production`. This creates an app bundle, the format the Play Store needs.
4. Use Play App Signing, so Google protects the final signing key. Keep a copy of the upload key in two safe places.

**Done when**
- [ ] The build uploads to Play Console's internal test track, installs from the Play Store and works on mobile data.

### Task 5.7 Play Store

1. Re-read Google's current requirements for target API level, testing and developer verification.
2. Prepare the listing in English and Tamil: name, descriptions, 512 px icon, 1024 x 500 feature graphic, and phone screenshots using **real** products.
3. Complete the content rating, target audience, data safety and privacy policy sections. Data safety answers must match what Sentry, Expo, Supabase and any web host really collect.
4. Check nightwear photos against Google's current content policy.
5. For a new personal account, run the closed test with at least 12 people for 14 days in a row. Ask testers to use the app and give feedback; keep notes, because Google asks about the test.
6. Apply for production access. Release to a small share of customers first, if available, watch Sentry, then to everyone.
7. After release, set `latest_version` in `app_release` and check the store address used by the update button.

**Done when**
- [ ] Someone outside the project installs the app from the Play Store and sends a WhatsApp order.

### Task 5.8 Guides

| File | Reader | Contents |
|---|---|---|
| `docs/BUSINESS_USER_GUIDE.md` | Shop staff | Signing in, quick edit, CSV and photos, confirmations, errors, business details, with screenshots |
| `docs/SETUP_WINDOWS.md` | Developer | Running everything on a PC |
| `docs/OPERATIONS.md` | Technical helper | Accounts and dashboard settings, deploy, roll back, app updates, backup, restore, alerts, adding an admin user or category |

**Done when**
- [ ] Someone who did not write each guide has followed it successfully.

> **Gate 5:** run the acceptance script with the owner. Launch only when it passes.

---

## Running the service

### Which kind of release?

| Change | Do this |
|---|---|
| Products, prices, business details | Admin page; no release |
| Database or admin page | Merge, tag, and run the production workflow |
| App text, layout or JavaScript fix | Publish an update to `preview`, test, then to `production`:<br>`npx eas-cli@latest update --channel production --environment production --message "..."` |
| New native package, Expo SDK, icon, permission or `app.config.ts` native setting | Increase `version`, build, and release through the Play Store |

- An update reaches only apps with the same `version`, because of the `runtimeVersion` rule. Never publish a native change as an update.
- If an update is faulty, republish the last good one using EAS Update's rollback instructions.
- Check the plan's user limit. The free plan covered 1,000 monthly users when checked.
- Raise `min_version` only when an old version truly cannot work, and only after the new version is available to everyone.

### Regular work

| When | Task |
|---|---|
| Weekly | Look at Sentry and Supabase's advisors |
| Monthly | Update packages, testing on development first; run the photo cleanup |
| Every three months | Restore a backup into a temporary project; review admin users |
| Yearly | Renew the domain; check Play Store target API requirements; upgrade the Expo SDK |

If the development project was paused, resume it in the Supabase dashboard.

---

## Acceptance test script

Use the Play Store test version, a real phone and production. Do changes on development when they would confuse real customers. Record the date, tester and result.

| # | Do this | Expect |
|---|---|---|
| 1 | Change a price in Excel, save as CSV UTF-8, upload and publish. Refresh the app | New price appears without an app update |
| 2 | Mark a product sold out from a phone | App shows "Sold out" after a refresh |
| 3 | Upload an older export that would put it back on sale | Confirmation is required, naming the product |
| 4 | Replace a photo shared by two products, with only one in the CSV | Both are named before publishing |
| 5 | Upload a CSV with errors on three rows | Three clear errors; catalog unchanged |
| 6 | Export, save in Excel as CSV UTF-8, then upload | Everything unchanged; Tamil intact |
| 7 | Save a Tamil CSV in Excel's plain CSV format and upload | Rejected with the correct advice |
| 8 | Order a product with size and colour and `&` in its name | WhatsApp message is exactly right |
| 9 | Tap Call to order | Dialler opens with the right number |
| 10 | Load the catalog, turn on airplane mode, close and reopen **twice**, then search | Full catalog, search and offline notice work |
| 11 | Sign in to the admin page without the second step, and as a user who is not an admin | Nothing can be seen or changed |
| 12 | Raise the latest and minimum versions on development | Notice, then update screen |
| 13 | Publish a small text fix with EAS Update | Appears without reinstalling |
| 14 | Use the app and admin page on a network where `supabase.co` is blocked, for example with a DNS filter | Both work normally |
| 15 | Restore the latest outside backup into a temporary project | Products and photos match |
| 16 | Search production for placeholders and reference photos | None found |

## Troubleshooting

| Problem | Check |
|---|---|
| App shows no data on development | Development project may be paused; resume it in the dashboard |
| Expo Go cannot load the app code | Phone and PC on the same Wi-Fi, not a guest network; Windows network is Private; otherwise use `npx expo start --tunnel` |
| Expo Go says the project is incompatible | SDK and Expo Go versions differ; see task 1.3 |
| App never shows a change | Did the function change the catalog revision? Compare `get_status` before and after |
| `permission denied for function` | A new function was not opened to the right role; see section 3.1 |
| Admin function returns `NOT_ALLOWED` | User is not in `admin_users`, or did not complete the second step |
| `supabase start` fails | Docker Desktop is not running |
| `db push` reports different history | Someone changed the database outside a migration. Stop and ask; do not force it |
| Tamil shows as `à®` | A UTF-8 file was read with the wrong encoding |
| Tamil shows as `????` | The text was already lost when saved. Start from the original spreadsheet |
| Published update does not arrive | Channel and `version` must match the installed app; reopen the app twice |
| Preview and Play Store apps conflict | They must use different package IDs; see task 1.4 |

## Progress

| Phase | Tasks | Gate approved by | Date |
|---|---|---|---|
| 0 Setup | 0.1-0.4 | | |
| 1 Thin version | 1.1-1.5 | | |
| 2 Database | 2.1-2.4 | | |
| 3 Admin | 3.1-3.8 | | |
| 4 App | 4.1-4.10 | | |
| 5 Release | 5.1-5.8 | | |

## Appendix A: review changes

| Review point | How it is covered | Where |
|---|---|---|
| Saved data could be deleted by an overflowing timer | No data-fetching library; saved catalog never expires | Task 4.3 |
| Failed refresh could drop the saved catalog | Failures never touch it; tested with two offline restarts | Task 4.3 |
| Development and production shared a database | Separate Supabase projects and keys | Section 2.2; tasks 5.1, 5.2 |
| Shared photo changed silently | Every affected product is listed and must be confirmed | Section 5.6; task 2.2 |
| Old spreadsheet could undo newer changes | `row_version` and quick-edit checks, with confirmation | Sections 5.4, 5.6, 5.7 |
| APK distribution | Play Store, started early because of testing rules | Tasks 0.4, 5.6, 5.7 |
| Home PC hosting | Supabase; no server to maintain | Section 2 |
| Published apps could not be fixed | EAS Update and version messages in the first release | Tasks 1.4, 4.9 |
| Paging was unnecessary | One catalog download with instant offline search | Section 4; tasks 4.3, 4.6 |
| No quick way to mark items sold | Quick edit page | Section 5.9; task 3.3 |
| Admin protected by a password only | Authenticator code required, checked by the database | Section 3.1; tasks 2.1, 3.1 |
| No monitoring or crash reports | Outside checks, backup alerts, Sentry | Tasks 4.9, 5.4 |
| No automated checks | GitHub Actions | Task 1.5 |
| Old photos never deleted | Safe monthly cleanup | Section 5.10; task 5.4 |
| Biggest risks tested last | Installed app on mobile data in Phase 1 | Phase 1 |
| Too much in version 1 | Zoom, themed icon and history paging postponed | Section 1.4 |
