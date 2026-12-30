# Kodimalar implementation plan

Version 2, 30 December 2026. This version includes every change from the architecture review; [Appendix A](#appendix-a-review-changes) lists where each one was made.

| Document | Decides |
|---|---|
| [APP_PROMPT.md](../APP_PROMPT.md) | What the product must do |
| [BRAND_GUIDELINES.md](../brand/BRAND_GUIDELINES.md) | How it looks and sounds |
| This plan | How to build it, and in what order |

## How to use this plan

1. Do tasks in order unless a task says otherwise.
2. One task = one Git branch = one reviewed merge, with automated checks passing.
3. A task is finished only when every **Done when** line is true. Run the check; do not assume.
4. Stop at each **Gate** and show the result to the owner.
5. If a step does not work as written, or documents disagree, ask before inventing a different approach.
6. Commands for the development PC use **PowerShell**. Commands for the production server use **Bash**. Both start from the project root unless a `cd` is shown.

**Contents:** [1 Decisions](#1-decisions) · [2 Architecture](#2-architecture) · [3 Database](#3-database) · [4 Public API](#4-public-api) · [5 Catalog changes](#5-catalog-changes) · [Phase 0 Setup](#phase-0-setup) · [Phase 1 Thin version](#phase-1-thin-version-end-to-end) · [Phase 2 Server](#phase-2-server) · [Phase 3 Admin](#phase-3-admin-page) · [Phase 4 App](#phase-4-android-app) · [Phase 5 Release](#phase-5-release) · [Running the service](#running-the-service) · [Acceptance](#acceptance-test-script) · [Troubleshooting](#troubleshooting)

---

## 1. Decisions

### 1.1 Decided by the owner

| Topic | Decision |
|---|---|
| Prices | One price per product, for all sizes |
| Tamil text | Product names and descriptions only. Fabric, colour and care appear as typed |
| Distribution | Google Play Store. APK files are for testing only |
| Hosting | A small Linux cloud server. The PC is for development only |
| Selling out | A quick switch in the admin page, without uploading a CSV |
| Catalog loading | The app downloads the whole catalog at once |

### 1.2 Still open

| # | Question | Default | Needed by |
|---|---|---|---|
| Q1 | Who may use the admin page, and which email addresses? | One owner account; more can be added with equal rights | Task 5.2 |
| Q2 | Which domain name? | Must be bought | Task 5.1 |
| Q3 | Which cloud provider? | Any provider with an Indian region | Task 5.1 |
| Q4 | Personal or organisation Google Play account? | Personal | Task 0.4 |
| Q5 | Is `com.kodimalar.app` the final package ID? It can never change after publishing | Yes | Task 5.6 |
| Q6 | Real WhatsApp and phone numbers, hours, location, story | Placeholders from the brand guidelines | Task 5.5 |
| Q7 | Who approves the Tamil text? | Not assigned | Task 5.5 |

### 1.3 Technology

| Area | Choice | Reason |
|---|---|---|
| Runtime | Node.js 24 LTS | One version for app tools and server |
| App | Expo, strict TypeScript, React Navigation | SDK 58 was the stable release when checked, and SDK 59 was in beta. Task 1.3 picks one; do not upgrade during the project |
| Saved catalog | About 100 lines of our own code on `expo-sqlite/kv-store` | One download needs no data-fetching library, and avoids its cache-expiry problems |
| App photos | `expo-image` | Keeps viewed photos on the phone |
| App fixes | Expo EAS Update | Delivers JavaScript fixes without a new install |
| Crash reports | Sentry, crash data only | We learn about failures without waiting for complaints |
| Server | Fastify, `pg`, plain SQL | Few layers, easy to debug |
| Migrations | `node-pg-migrate` with SQL files | Versioned and readable |
| Validation | `zod` | Used for settings, forms and CSV rows |
| CSV / ZIP / photos | `csv-parse`, `csv-stringify` / `yauzl` / `sharp` | Established libraries |
| Admin pages | Eta templates and plain CSS | No second frontend to build |
| Tests | Vitest (server), `jest-expo` (app), GitHub Actions | |
| Database | PostgreSQL 17 in Docker | |
| Public access | Cloudflare Tunnel, with Cloudflare Access in front of the admin page | No open web ports; second sign-in step for staff |

Use the latest stable package versions when installing, commit lock files, and follow the documentation for the installed version.

### 1.4 Postponed to a later version

Pinch-to-zoom photos, themed Android icon, history paging, a public web catalog and product links. Do not build scaffolding for them.

### 1.5 Known risks

| Risk | Response |
|---|---|
| Play Store approval takes time. New personal accounts must run a closed test with at least 12 people for 14 days in a row | Create the account in Phase 0 and recruit testers early |
| Cloud server failure | App keeps a saved catalog; daily off-server backups; tested restore |
| Google rules change | Check official pages at tasks 0.4 and 5.7 |
| Reference photos could mislead customers | Used in development and staging only |
| Running costs: server, domain, Play account | Owner approves current prices before task 5.1 |

---

## 2. Architecture

```text
                                      Cloud server (Linux, Docker)
 Customer phone                     +--------------------------------+
+---------------+   api.<domain>    | cloudflared                    |
| Android app   |---------+         |    |                           |
| saved catalog |         v         |    v                           |
+------+--------+    Cloudflare --->|  api (Fastify: API and admin)  |
       | wa.me            ^         |    |                |          |
       v                  |         |    v                v          |
   WhatsApp        admin.<domain>   | PostgreSQL     /data/images    |
                   + Access sign-in +----------------|---------------+
                          ^                          v
                    Business user            off-server backups
```

- The app only reads. All changes go through the admin page.
- `admin.<domain>` needs two sign-ins: Cloudflare Access, then our own password.
- `/admin` does not exist on `api.<domain>`; the server returns 404 there.
- PostgreSQL has no public port.

### 2.1 Environments

These must never share a database, password, photo folder or tunnel.

| | Development | Staging | Production |
|---|---|---|---|
| Where | PC | Cloud server | Cloud server |
| Compose project | `kodimalar-dev` | `kodimalar-staging` | `kodimalar` |
| Settings file | `.env`, `server/.env` | `.env.staging` | `.env.prod` |
| Data | Sample | Sample | Real only |
| Address | PC's Wi-Fi address | `api-staging.<domain>` | `api.<domain>` |
| App | Expo Go | `com.kodimalar.app.preview` (APK) | `com.kodimalar.app` (Play Store) |

Never connect development tools to the production database.

### 2.2 Repository layout

```text
.
├── .github/workflows/ci.yml
├── compose.dev.yml           development database only
├── compose.prod.yml          full stack, for staging and production
├── .env.example              development
├── .env.prod.example         staging and production
├── brand/                    exists; source for logos, fonts and tokens
├── docs/
├── sample-data/              products.csv, images/, IMAGE_SOURCES.md
├── scripts/                  sync-brand.ps1, deploy.sh, backup.sh, restore.sh
├── server/
│   ├── Dockerfile
│   ├── migrations/
│   ├── public/  views/
│   ├── src/
│   │   ├── index.ts          starts the server
│   │   ├── app.ts            buildApp(): plugins and routes; used by tests too
│   │   ├── config.ts         checks environment settings
│   │   ├── db.ts             pool, withTransaction(), withCatalogChange()
│   │   ├── catalog/          queries, mapper, routes
│   │   ├── importer/         csv, rowSchema, zip, photos, diff,
│   │   │                     preview, apply, export
│   │   ├── admin/            auth, password, routes, quickEdit, business
│   │   └── cli/              create-admin, import-file, clean-photos
│   └── test/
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

### 2.3 Coding rules

- TypeScript `strict: true`. No `any`; use `unknown` and validate.
- SQL always uses parameters (`$1`), never string joining.
- Routes handle HTTP only. Rules live in plain functions that can be tested alone.
- Every write that customers can see goes through `withCatalogChange()` (section 3.1).
- No colours, sizes or customer-facing text typed directly into screens.
- API changes may add fields but never remove or rename them, because older apps stay installed.
- Never commit `.env` files, backups or keys.

---

## 3. Database

First migration, up section:

```sql
CREATE TABLE categories (
  id          smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key         text NOT NULL UNIQUE,
  name_en     text NOT NULL,
  name_ta     text NOT NULL,
  sort_order  smallint NOT NULL
);

CREATE TABLE products (
  id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code            text NOT NULL UNIQUE,
  category_id     smallint NOT NULL REFERENCES categories(id),
  name_en         text NOT NULL,
  name_ta         text,
  description_en  text NOT NULL,
  description_ta  text,
  price           integer NOT NULL CHECK (price > 0),
  mrp             integer CHECK (mrp >= price),
  fabric          text,
  sizes           text[] NOT NULL DEFAULT '{}',
  colours         text[] NOT NULL DEFAULT '{}',
  care            text,
  available       boolean NOT NULL,
  active          boolean NOT NULL,
  row_version     integer NOT NULL DEFAULT 1,  -- +1 at every change
  quick_edited_at timestamptz,                 -- set by quick edit, cleared by import
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE images (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  file_name  text NOT NULL UNIQUE,   -- lower case, as written in the CSV
  hash       text NOT NULL,          -- SHA-256 of the original photo
  width      integer NOT NULL,       -- of the large version
  height     integer NOT NULL
);

CREATE TABLE product_images (
  product_id integer NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_id   integer NOT NULL REFERENCES images(id),
  position   smallint NOT NULL,      -- 0 is the main photo
  PRIMARY KEY (product_id, position)
);
CREATE INDEX product_images_image_idx ON product_images (image_id);

CREATE TABLE business_settings (
  id                  smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  whatsapp_number     text NOT NULL,
  phone_number        text NOT NULL,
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

CREATE TABLE catalog_state (
  id       smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  revision uuid NOT NULL DEFAULT gen_random_uuid()
);
INSERT INTO catalog_state DEFAULT VALUES;

CREATE TABLE admin_users (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username      text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE admin_sessions (
  token_hash text PRIMARY KEY,
  admin_id   integer NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE TABLE import_batches (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id        integer REFERENCES admin_users(id) ON DELETE SET NULL,
  csv_file_name   text NOT NULL,
  zip_file_name   text,
  status          text NOT NULL CHECK (status IN
                    ('processing','has_errors','ready','applied','failed','expired')),
  base_revision   uuid NOT NULL,     -- the catalog the preview was compared with
  rows            jsonb,             -- checked rows, ready to apply
  photos          jsonb,             -- new photos: file name, hash, size
  issues          jsonb NOT NULL DEFAULT '[]',
  added_count     integer NOT NULL DEFAULT 0,
  changed_count   integer NOT NULL DEFAULT 0,
  unchanged_count integer NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  finished_at     timestamptz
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

### 3.1 The catalog revision

The app downloads the catalog again only when `catalog_state.revision` differs from its saved copy. If a write forgets to change it, customers never see that write. All three writers (import, quick edit, business details) must therefore use one helper:

```text
withCatalogChange(work):
  BEGIN
  SELECT revision FROM catalog_state WHERE id = 1 FOR UPDATE  -- one writer at a time
  result = work(client, currentRevision)
  if result.changed:
    UPDATE catalog_state SET revision = gen_random_uuid()
  COMMIT, or ROLLBACK on any error
```

It is a random ID, not a counter. After a restore, a counter could reuse an old number for different content, and phones would keep outdated data.

---

## 4. Public API

| Request | Purpose |
|---|---|
| `GET /health` | `{"status":"ok"}` after `SELECT 1`; 503 if the database fails |
| `GET /api/v1/status` | Small check made often by the app |
| `GET /api/v1/catalog` | Everything the app shows |
| `GET /images/<hash>-thumb.webp`, `-large.webp` | Photos |
| `GET /privacy` | Privacy policy page, required by the Play Store |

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
- Photo addresses are paths such as `/images/abc-thumb.webp`. The app adds the server address.
- Build the catalog in one `REPEATABLE READ` transaction, so the revision always matches the content.
- `app` values come from the server settings `MIN_APP_VERSION`, `LATEST_APP_VERSION` and `APP_UPDATE_URL`, controlled by the developer. They are not in the admin page, because a mistake could lock out every customer.
- JSON uses `Cache-Control: no-cache`. Photos use `public, max-age=31536000, immutable`, because a changed photo gets a new address.
- Errors always look like `{ "error": { "code": "NOT_FOUND", "message": "..." } }`, never with stack traces or SQL.

**Size budget:** at most 300 KB compressed with 500 realistic products in both languages. If the business approaches this, reconsider paging before adding more products.

---

## 5. Catalog changes

There are two ways to change products: CSV import for bulk work, and quick edit for price and availability. Read this whole section before task 2.4.

### 5.1 Import flow

```text
Upload -> save files -> processing -> redirect to the import page
                            |
                  check CSV, ZIP and photos
                     |                  |
                has_errors            ready -> user confirms -> applied
               (nothing changed)        |
                                  1 hour passes -> expired
```

Checking runs **in the background**, and the page refreshes every two seconds, because a large ZIP can take longer than one request through the tunnel may last. Process one import at a time. When the server starts, mark leftover `processing` batches as `failed`.

### 5.2 Limits

| Item | Limit |
|---|---|
| CSV | 5 MB, 2,000 rows |
| ZIP | 90 MB, below the tunnel's request limit (confirm for the current Cloudflare plan) |
| Files in ZIP | 500 |
| One unpacked photo | 20 MB, 60 megapixels |
| Total unpacked | 300 MB |

### 5.3 Reading the CSV

1. Decode using `new TextDecoder('utf-8', { fatal: true })`. It removes the byte order mark and throws if the file is not UTF-8.
2. Parse with `csv-parse`: `columns` (trimmed, lower-cased headers), `skip_empty_lines`, `trim`, and `info: true` for line numbers.
3. A missing required column is an error. An unknown column is a warning. Duplicate headers are an error.
4. Apply `restoreCell` (section 5.9), convert text to Unicode NFC form, and turn empty cells into `null`.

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
| | Each exists in the ZIP or in `images` | sar-001-2.jpg is not in the ZIP or already uploaded. |
| `available`, `active` | `yes` or `no`, ignoring case | |
| `row_version` | Optional; blank or a whole number. Included in exports, not in the template | Leave this column as it was exported. |

> **Why the `??` check matters:** Excel's plain CSV format replaces Tamil letters with question marks. That file is still valid UTF-8, so decoding cannot catch it.

Collect **all** problems, not only the first:

```ts
type Issue = {
  level: 'error' | 'confirm' | 'warning';
  row: number | null;      // spreadsheet row; the header is row 1
  column: string | null;
  message: string;         // plain language, including how to fix it
};
```

`error` blocks the import. `confirm` needs a ticked box before publishing. `warning` is information.

### 5.5 Reading the ZIP

Use `yauzl` with `lazyEntries: true`. For each entry:

1. Skip folders, `__MACOSX/` and names starting with a dot.
2. Use only the last part of the path, lower-cased. Never use the ZIP's own path to write a file.
3. Two entries with the same final name are an error.
4. Count bytes **while unpacking** and stop at the limit. Do not trust the size written in the ZIP.
5. A photo no CSV row mentions is a warning, and is not stored.

For each needed photo, one at a time:

1. Open it with `sharp`, setting `limitInputPixels`. Accept only JPEG, PNG and WebP, based on the detected format, not the file extension.
2. Compute the SHA-256 of the original bytes.
3. Call `.rotate()` so phone photos are upright.
4. Save WebP files at quality 80 in `/data/staging/<batchId>/`: `<hash>-thumb.webp` (480 px wide) and `<hash>-large.webp` (1200 px wide), never enlarging.
5. Keep no metadata, because phone photos can contain the owner's home location. `sharp` removes it by default; do not switch that off.

### 5.6 Preview

Compare each row with the database, including photo order. Label it **new**, **changed** (with old and new values) or **unchanged**. Then look for these situations, and add a `confirm` issue for each:

| Situation | How to detect it | Message example |
|---|---|---|
| **Old file:** the product changed after the file was exported | `row_version` is present and lower than the database's, and the row changes something | SAR-004 changed after you downloaded this file. Price is now ₹1,299; your file will set ₹1,499. |
| **Undoing a quick edit** | `row_version` is blank, `quick_edited_at` is set, and the row changes `price` or `available` | SAR-009 was marked sold out on 4 Jan. Your file will put it back on sale. |
| **Shared photo:** a replaced photo is also used by other products | A new photo's hash differs from the stored hash for the same name. Find **every** product using it, including those not in the CSV | sar-001-1.jpg will also change on SAR-014, which is not in your file. |

Store the results and current revision in the batch.

### 5.7 Apply

Run inside `withCatalogChange()`:

```text
SELECT the batch FOR UPDATE
  status is not 'ready'                  -> stop: already handled
  older than 1 hour                      -> stop, then mark expired
  base_revision differs from current     -> stop: "The catalog changed. Upload again."
  has 'confirm' issues, box not ticked   -> stop: checked on the server, not only in the page
copy staged photos to /data/images and set their file time to now
upsert images by file_name
upsert new and changed products by code:
  row_version + 1, quick_edited_at = NULL, updated_at = now()
  replace their product_images
batch status = 'applied', finished_at = now()
```

Delete the staging folder after the commit. An error rolls back the database; copied files may remain unused, and the monthly cleanup removes them. Products not in the CSV are never edited, apart from the shared-photo case shown in the preview.

### 5.8 Quick edit

For everyday changes from a phone: switch **Available / Sold out**, or change the price.

1. The form sends the product's `row_version`. If it no longer matches, change nothing and say: "This product was just changed. Check it and try again."
2. Price follows the CSV price rules. If it would be above the MRP, ask the user to correct the price or use a CSV to change the MRP.
3. Save through `withCatalogChange()`: `row_version + 1`, `quick_edited_at = now()`.

### 5.9 Export

Export **all** products, including hidden ones, with the template's columns followed by `row_version`. Start the file with a UTF-8 byte order mark so Excel displays Tamil correctly.

A cell starting with `=`, `+`, `-`, `@`, tab or carriage return could run as a formula:

```ts
export const protectCell = (v: string) => (/^'*[=+\-@\t\r]/.test(v) ? `'${v}` : v);
export const restoreCell = (v: string) => (/^'+[=+\-@\t\r]/.test(v) ? v.slice(1) : v);
```

### 5.10 Photo cleanup

`cli/clean-photos.ts` deletes files in `/data/images` whose hash is not in the `images` table **and** which are more than 30 days old. The wait protects phones showing an older saved catalog and imports in progress. It lists files by default and deletes only with `--apply`.

---

## Phase 0: Setup

### Task 0.1 Install tools

Git, Node.js and Docker were not found on this PC. It has 16 GB of memory and a 4-core processor, which is enough for development.

1. Open PowerShell **as administrator**:

   ```powershell
   wsl --install --no-distribution
   winget install --id Git.Git -e
   winget install --id OpenJS.NodeJS.24 -e
   winget install --id Docker.DockerDesktop -e
   winget install --id Microsoft.VisualStudioCode -e
   ```

   If an ID is not found, run `winget search <name>` or use the product's official website.
2. Restart. Open Docker Desktop, check that its licence suits the business, accept, and wait until the engine is running.
3. If PowerShell blocks `npm`, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
4. On the phone, install **Expo Go** and WhatsApp.

**Done when**
- [ ] `git --version`, `node --version` (v24) and `docker compose version` print versions.
- [ ] `docker run --rm hello-world` prints a welcome message.

### Task 0.2 Repository

1. Create `.gitignore`:

   ```text
   node_modules/
   dist/
   .env
   .env.*
   !.env.example
   !.env.*.example
   .expo/
   server/data/
   *.dump
   *.jks
   *.keystore
   *.apk
   *.aab
   ```
2. Create `.gitattributes` with `*.sh text eol=lf`, so server scripts work on Linux.
3. Run `git init -b main`, check `git status`, and commit the existing documents and `brand/`.
4. Push to a **private** GitHub repository. It is needed for automated checks and deployment. Turn on two-step sign-in.

**Done when**
- [ ] The private repository contains the project and no `.env` file.

### Task 0.3 Brand copy script

The app and server cannot read files outside their own folders. Create `scripts/sync-brand.ps1`:

| From | To |
|---|---|
| `brand/fonts/*.ttf`, `*OFL.txt` | `mobile/assets/fonts/`, `server/public/fonts/` |
| `brand/logo/*` | `mobile/assets/logo/`, `server/public/logo/` |
| `brand/tokens.json` | `mobile/src/theme/tokens.json`, `server/public/tokens.json` |

Skip a destination whose project does not exist yet. Always edit `brand/` and rerun; never edit the copies. Commit the copies.

**Done when**
- [ ] Running it twice gives the same result with no errors.

### Task 0.4 Start the slow items (owner)

These depend on other companies or people. Start now; they do not block development.

- [ ] Read the current [Google Play testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en-IN) and decide Q4. An organisation account needs a D-U-N-S number; guides say it is generally exempt from the 12-tester rule, so confirm this with Google.
- [ ] Create the Play Console account and finish identity checks.
- [ ] List at least 15 people with Android phones and Google accounts who agree to test for 14 days. This allows for people dropping out.
- [ ] Do the name and trademark checks in the brand guidelines **before** buying the domain.
- [ ] Find a Tamil reviewer (Q7).
- [ ] Start taking real product photos following the brand guidelines.

> **Gate 0:** tools work, code is backed up online, and the slow items have started.

---

## Phase 1: Thin version, end to end

The goal is to prove the riskiest connections early: phone to server over mobile data, inside an installed app. Keep it plain; no styling or CSV yet. Build it as the real project, because later tasks extend it.

### Task 1.1 Server project and database

1. Create the project:

   ```powershell
   mkdir server; cd server
   npm init -y
   npm install fastify @fastify/helmet @fastify/rate-limit @fastify/static @fastify/multipart @fastify/cookie @fastify/formbody @fastify/view eta pg zod csv-parse csv-stringify yauzl sharp node-pg-migrate
   npm install -D typescript tsx vitest @types/node @types/pg @types/yauzl
   ```
2. Set `"type": "module"` and add scripts:

   | Script | Command |
   |---|---|
   | `dev` | `tsx watch --env-file=.env src/index.ts` |
   | `build` | `tsc -p tsconfig.build.json` |
   | `start` | `node dist/index.js` |
   | `typecheck` | `tsc --noEmit` |
   | `test` | `vitest run` |
   | `migrate` | `node-pg-migrate up -m migrations` |

   `tsconfig.json` is strict, uses `NodeNext` modules and covers `src` and `test`. `tsconfig.build.json` extends it with `rootDir: src`, `outDir: dist` and only `src`.
3. Create `compose.dev.yml` in the project root:

   ```yaml
   name: kodimalar-dev
   services:
     db:
       image: postgres:17
       environment:
         POSTGRES_USER: kodimalar
         POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set in .env}
         POSTGRES_DB: kodimalar_dev
       ports:
         - "127.0.0.1:5432:5432"
       volumes:
         - db-data:/var/lib/postgresql/data
       healthcheck:
         test: ["CMD-SHELL", "pg_isready -U kodimalar -d kodimalar_dev"]
         interval: 5s
         timeout: 3s
         retries: 10
   volumes:
     db-data:
   ```

   `127.0.0.1` keeps the database unreachable from other machines.
4. Create the root `.env` with a random `POSTGRES_PASSWORD` (letters and numbers only), and `server/.env`. Commit example files without real values.

   | `server/.env` | Development value |
   |---|---|
   | `DATABASE_URL` | `postgres://kodimalar:<password>@localhost:5432/kodimalar_dev` |
   | `PORT` | `3000` |
   | `DATA_DIR` | `./data` |
   | `ADMIN_HOST` | `localhost:3000` |
   | `ADMIN_ORIGIN` | `http://localhost:3000` |
   | `COOKIE_SECURE` | `false` |
   | `TRUST_CLOUDFLARE` | `false` |
   | `MIN_APP_VERSION`, `LATEST_APP_VERSION` | `1.0.0` |
   | `APP_UPDATE_URL` | `https://play.google.com/store/apps/details?id=com.kodimalar.app` |

5. `config.ts` checks these with `zod` and stops with a clear message if one is missing.
6. `app.ts` exports `buildApp()`. `index.ts` listens on host `0.0.0.0` so a phone on the same Wi-Fi can connect. Add `/health`. Close the server and pool cleanly on `SIGTERM` and `SIGINT`.

**Done when**
- [ ] `docker compose -f compose.dev.yml up -d`, then `npm run dev` in `server`, starts without errors.
- [ ] `http://localhost:3000/health` works, and returns 503 without crashing when the database is stopped.
- [ ] Removing `DATABASE_URL` gives a readable error.

### Task 1.2 Schema and first catalog response

1. Create migrations with `npx node-pg-migrate create initial-schema --migration-file-language sql -m migrations`, and the same for `seed-reference-data`. Use section 3, and write down sections too.
2. Run them. The tool reads the address from the shell:

   ```powershell
   $env:DATABASE_URL = "postgres://kodimalar:<password>@localhost:5432/kodimalar_dev"
   npm run migrate
   ```
3. Insert one test product by hand with SQL.
4. Build `/api/v1/status` and `/api/v1/catalog` in the final format from section 4. An empty photo list is fine for now.

Never edit a migration after it is merged; add a new one.

**Done when**
- [ ] Six categories appear with readable Tamil in the catalog response.
- [ ] Running the migrations again changes nothing.

### Task 1.3 App project

1. In the [Expo documentation](https://docs.expo.dev), choose the newest **stable** SDK that supports Node.js 24 and meets Google Play's current target API requirement. Record the choice here: `SDK ____`.
2. Create the project:

   ```powershell
   npx create-expo-app@latest mobile --template blank-typescript
   cd mobile
   npx expo install react-native-screens react-native-safe-area-context expo-image expo-font expo-splash-screen expo-localization expo-sqlite expo-application expo-constants expo-updates @expo/vector-icons
   npm install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs
   npx expo install --dev jest-expo jest @types/jest
   npx expo-doctor
   ```

   If the created project uses a different SDK from your choice, recreate it with the template for the chosen SDK.
3. If the Play Store version of Expo Go does not support this SDK, install the matching one from the link `npx expo start` offers.
4. Find the PC's Wi-Fi address with `ipconfig`, and create `mobile/.env` with `EXPO_PUBLIC_API_URL=http://192.168.1.20:3000`. Values starting with `EXPO_PUBLIC_` are visible to anyone with the app; never put a secret there.
5. When Windows asks, allow Node.js on **private** networks only.
6. Build one plain screen: product name, price, and a button that opens WhatsApp with the product code. Set your **own** number in the development database.

**Done when**
- [ ] The screen shows the product in Expo Go, and WhatsApp opens with the message.
- [ ] `npx tsc --noEmit` and `npx expo-doctor` report no problems.

### Task 1.4 Installed app on mobile data

1. Create a free Expo account and run `npx eas-cli@latest login`, then `init`.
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
4. Store `APP_VARIANT` and `EXPO_PUBLIC_API_URL` in the matching EAS environments, with plain-text visibility. Local `.env` files are for Expo Go only.
5. Make `app.config.ts` stop with an error when `APP_VARIANT` is `production` and the address does not start with `https://`. This prevents publishing an app that points to the home network.
6. Start a temporary public address for the development server using Cloudflare's quick tunnel (see its current guide). Quick tunnels are for testing only, and the address changes each time.
7. Set that address in the `preview` environment, then build and install:

   ```powershell
   npx eas-cli@latest build --platform android --profile preview
   ```
8. Prove remote updates work: change a word on the screen, then publish and reopen the app twice.

   ```powershell
   npx eas-cli@latest update --channel preview --environment preview --message "Test update"
   ```
9. Stop the tunnel when finished.

**Done when**
- [ ] The installed app loads the product with Wi-Fi **off** and opens WhatsApp.
- [ ] The changed word appears without installing a new APK.
- [ ] A deliberate production configuration with an `http://` address fails.

### Task 1.5 Automated checks

Create `.github/workflows/ci.yml`, running on every pull request and on `main`:

| Job | Steps |
|---|---|
| Server | `npm ci`, type check, tests with a PostgreSQL 17 service, build |
| App | `npm ci`, type check, tests, `npx expo-doctor` |

Protect `main` so changes need passing checks, if the GitHub plan allows it for private repositories. Otherwise, reviewers must check the result.

**Done when**
- [ ] A pull request with a deliberate type error shows as failed.

> **Gate 1:** the owner opens the installed preview app on mobile data and sees a product from the database.

---

## Phase 2: Server

### Task 2.1 Database helpers and test setup

1. `db.ts` exports the pool, `withTransaction()` and `withCatalogChange()` from section 3.1. Both always release the client.
2. Tests use a separate `kodimalar_test` database. Setup migrates it and empties changing tables before each test.
3. Setup must stop if the database name does not end in `_test`, so tests can never wipe other data.
4. Run database test files one after another (`fileParallelism: false`).

**Tests:** an error leaves no data behind; the revision changes after a change, stays the same when nothing changed, and stays the same after an error; two simultaneous changes run one after the other.

**Done when**
- [ ] All tests pass, and tests refuse to run against `kodimalar_dev`.

### Task 2.2 Complete the public API

1. Load photos for all products in one query, not one query per product.
2. Serve `DATA_DIR/images` at `/images` with its caching header.
3. Add shared error and not-found handlers. Log full errors on the server only.
4. Return 404 for every `/admin` path unless the request's host equals `ADMIN_HOST`.
5. Add `@fastify/helmet` with two changes:
   - `referrerPolicy: { policy: 'same-origin' }`. The default can make browsers send `Origin: null`, which breaks the form protection in task 3.1.
   - Remove `upgrade-insecure-requests`, which breaks plain HTTP in development.
6. Add `@fastify/rate-limit` at 300 requests a minute per address for `/api`. Mobile customers often share an address, so do not set it low. When `TRUST_CLOUDFLARE` is true, use the `CF-Connecting-IP` header; otherwise all customers would look like one.

**Tests:** hidden products missing; sold-out products present; order is newest first; photo order; revision matches between status and catalog; `/admin` gives 404 on the wrong host; errors reveal nothing internal.

**Done when**
- [ ] All tests pass.
- [ ] With 500 generated products containing realistic text in both languages, the gzip-compressed catalog is at most 300 KB. Record the size here: `____ KB`. If it is higher, stop and ask.

### Task 2.3 CSV checks

Build `csv.ts` and `rowSchema.ts` from sections 5.3 and 5.4, with no database or file access. Pass in the categories and known photo names.

**Tests:** at least one passing and one failing case for **every** rule in the 5.4 table, plus: with and without a byte order mark; UTF-16 rejected; quoted cells with commas and line breaks, with later row numbers still correct; several errors reported together; `protectCell` then `restoreCell` returns the original for `=1+1`, `-5`, `'=x` and normal text.

**Done when**
- [ ] All tests pass, and every message says how to fix the problem.

### Task 2.4 ZIP and photos

Build `zip.ts` and `photos.ts` from section 5.5.

**Tests:** two files with the right widths; a sideways photo becomes upright; location metadata is gone; a text file named `.jpg` rejected; `../../evil.jpg` never writes outside staging; duplicate names rejected; oversized content stopped while unpacking; a damaged ZIP gives a readable issue.

**Done when**
- [ ] All tests pass, and no staging folder remains after a failed check.

### Task 2.5 Preview, apply and export

1. Build `diff.ts`, `preview.ts`, `apply.ts` and `export.ts` from sections 5.6, 5.7 and 5.9.
2. Build `cli/import-file.ts`: takes a CSV and an optional ZIP, prints issues and counts, and changes data only with `--apply`. `confirm` issues also need `--accept-conflicts`. It uses the same functions as the admin page.

| Test | Expected |
|---|---|
| Import into an empty catalog | Every product is new |
| Same file again | Every product unchanged; revision unchanged |
| One price changed | One changed product, listing `price` |
| Same photo name, different photo | Photo address changes |
| Replaced photo also used by a product **not in the CSV** | That product is named in a `confirm` issue |
| Export, change a product elsewhere, then upload the old export with another price | `confirm` issue with both prices |
| Product marked sold out by quick edit, then uploaded as available without `row_version` | `confirm` issue |
| Apply with `confirm` issues but no confirmation | Refused by the server |
| One bad row among good ones | Nothing is written |
| Product missing from the file | Untouched |
| Forced error halfway through | Everything rolled back |
| Apply the same batch twice | Second attempt refused |
| Two previews, both applied | Second refused as out of date |
| Export, then import | Every product unchanged, including Tamil |

**Done when**
- [ ] All tests pass.

### Task 2.6 Sample data

1. Create `sample-data/products.csv` with 18 products, three per category. Include one sold out, one hidden, one without Tamil text, one with `&` in its name, one without an MRP, one with several photos, and two sharing a photo.
2. Download portrait photos from Pexels or Unsplash after reading the current licence. Avoid visible brands. For nightwear, choose modest or product-only photos.
3. Record the file name, page address, photographer, licence and date in `IMAGE_SOURCES.md`.
4. Import with the command-line tool.

**Done when**
- [ ] `/api/v1/catalog` contains 17 products, because one is hidden.
- [ ] Photos open in the browser, and each has a source entry.

### Task 2.7 Photo cleanup

Build section 5.10.

**Tests:** used photo kept; unused recent photo kept; unused old photo listed, and deleted only with `--apply`; files with unexpected names untouched.

**Done when**
- [ ] All tests pass.

> **Gate 2:** show the owner the catalog output, passing tests, and an import with deliberate errors.

---

## Phase 3: Admin page

### Task 3.1 Sign-in

1. `password.ts`: hash with `crypto.scrypt`, a random 16-byte salt and `N=2^17, r=8, p=1`. Set `maxmem` to 256 MB, because Node's default is too low. Store the settings and salt with the hash. Compare with `timingSafeEqual`. Run at most two hashes at once, because each uses about 128 MB of memory.
2. `cli/create-admin.ts`: asks for a username and a password of at least 12 characters without showing it. For an existing user, it resets the password and ends their sessions. Never accept a password as a command argument, because it would stay in the command history.
3. Sessions: create a random 32-byte token, send it in a cookie, and store only its SHA-256. Expire after 12 hours. Cookie: `HttpOnly`, `SameSite=Strict`, `Path=/admin`, and `Secure` when `COOKIE_SECURE` is true.
4. Protect everything under `/admin` except the sign-in page and its static files.
5. For every `POST` under `/admin`, including sign-in, return 403 unless the `Origin` header equals `ADMIN_ORIGIN`. Together with `SameSite=Strict`, this stops other websites submitting our forms.
6. Allow five failed sign-ins per address in 15 minutes. Show the same message for a wrong username or password, and run a dummy hash for unknown users.
7. Signing out deletes the session from the database.

**Tests:** each protected page redirects when signed out; wrong password; sixth attempt blocked; expired session; wrong or missing `Origin` gives 403; signed-out cookie no longer works.

**Done when**
- [ ] All tests pass, and no password or token appears in the logs.

### Task 3.2 Layout

1. Create a shared template with the logo and navigation: **Products, Upload, History, Business details, Sign out**.
2. Generate CSS variables from the brand tokens, and follow the brand guidelines.
3. Output data with `<%= %>`, which escapes it. Never use the raw form `<%~ %>` with user data.
4. Set `X-Robots-Tag: noindex` on all admin pages.

**Done when**
- [ ] Pages work at 360 px and 1280 px wide, and by keyboard alone with visible focus.

### Task 3.3 Products and quick edit

`GET /admin` shows all products, including hidden ones, with a photo, code, name, price and status. Add search and an availability filter. Follow section 5.8.

1. Design for one-handed phone use, with a large **Mark sold out / Mark available** button on each product.
2. After saving, return to the same place in the list with a clear message.
3. Price has its own small form with a Save button.

**Tests:** old `row_version` changes nothing; price above MRP rejected; the revision changes after a successful edit.

**Done when**
- [ ] On a phone, a signed-in user finds a product and marks it sold out in under 20 seconds.
- [ ] The change appears in the app after a refresh.

### Task 3.4 Upload and preview

| Route | Does |
|---|---|
| `GET /admin/upload` | Upload form, template, export button, short instructions |
| `GET /admin/template.csv` | Headers and two example rows |
| `GET /admin/export.csv` | Current catalog |
| `POST /admin/imports` | Saves files, creates the batch, redirects |
| `GET /admin/imports/:id` | Progress, errors or preview |
| `POST /admin/imports/:id/apply` | Applies, then redirects |

1. Stream uploads to disk with the size limits. Do not hold a ZIP in memory.
2. While processing, refresh with `<meta http-equiv="refresh" content="2">`.
3. On errors, show row, column and message, and state clearly: **"Nothing was changed."**
4. When ready, show in this order: items needing confirmation with one tick box, warnings, then new and changed products with old and new values. The button reads **"Publish 5 changes"**, using the real number. With no changes, show no button.
5. Expire old batches and delete their staging folders at startup and at each upload.
6. Instructions recommend: download the current catalog, edit it, and upload it the same day.

**Done when**
- [ ] A changed price is published and appears in the catalog response.
- [ ] A file with three errors lists all three and changes nothing.
- [ ] Double-clicking Publish applies the import once.
- [ ] Restarting during processing leaves a `failed` batch, and a new upload works.

### Task 3.5 History and business details

1. History shows the latest 50 imports: date, user, file, status and counts.
2. The business form edits every field in `business_settings`, using `withCatalogChange()`:
   - WhatsApp number: digits only with country code, 11 to 15 digits.
   - Phone number: `+` followed by digits.
   - Templates must contain `{code}`, and may use only `{name}`, `{code}`, `{price}`, `{size}` and `{colour}`.
   - Keep what the user typed when there is an error.
3. Show a warning on every admin page while the number is `910000000000`.

**Done when**
- [ ] Changed opening hours appear in the app after a refresh.
- [ ] An unknown placeholder such as `{prise}` is rejected with a helpful message.

> **Gate 3:** a business user, not the developer, uploads a changed CSV and marks an item sold out using only the instructions on screen. Fix the places where they hesitate.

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
  status = GET /api/v1/status
  if saved revision differs from status.revision:
    catalog = GET /api/v1/catalog
    check its structure          -- before saving anything
    save it, then show it
  offline = false
  on any error: keep the current catalog, offline = true, report nothing to the user
                except the notice
```

1. **A failed refresh must never delete or replace the saved catalog.** Saved data has no expiry date.
2. Refresh on start, on pull-down, and when the app returns to the foreground after more than one minute.
3. `getJson()` adds the server address, stops after 15 seconds, and reports whether the failure was the network, the server or an invalid response.
4. Show the offline notice only when a refresh failed and saved data is shown. Show a full-screen retry when there is no data.
5. Photos already viewed stay on the phone. Others show the brand placeholder offline. Do not download every photo in advance, because that uses customers' mobile data.

**Tests**, with a fake server and storage: first start online; first start offline; saved catalog with the same revision does not download again; new revision replaces it; **offline restarted twice in a row still has the catalog**; server error 500 keeps it; invalid response keeps it; damaged saved record is ignored; two simultaneous refreshes make one request.

**Done when**
- [ ] All tests pass.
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
- [ ] All tests pass.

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
- [ ] Raising `MIN_APP_VERSION` on the server shows the update screen.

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

### Task 5.1 Domain and cloud server

Needs answers to Q2 and Q3, and the owner's approval of the current costs.

1. Buy the domain, add it to Cloudflare, and turn on two-step sign-in everywhere.
2. Create a server with the current Ubuntu LTS, 2 processors and 4 GB of memory, in an Indian region. This fits staging and production together.
3. Secure it:
   - Sign in with SSH keys only; disable passwords and direct root sign-in.
   - Allow only SSH through the provider's firewall. Ports 80 and 443 stay closed, because the tunnel connects outwards. Docker can bypass the server's own firewall rules, so also check that Compose publishes no ports.
   - Turn on automatic security updates.
4. Install Docker Engine and the Compose plugin from Docker's official instructions, and set Docker to start with the server.
5. Create `/srv/kodimalar/prod` and `/srv/kodimalar/staging`. Each holds its own copy of the repository in `app/`, and a `data/` folder owned by user ID 1000. Use a read-only GitHub deploy key.

**Done when**
- [ ] SSH with a password is refused.
- [ ] An outside port check finds only SSH open.

### Task 5.2 Containers, tunnel and admin protection

1. Write `server/Dockerfile` with two stages based on `node:24-slim`: build with `npm ci`, then copy `dist`, `migrations`, `views`, `public` and production dependencies. Run as the `node` user (ID 1000). Add a `.dockerignore`.
2. On start, run migrations, then the server. If migrations fail, the server must not start.
3. Create `compose.prod.yml`:

   ```yaml
   x-logging: &logging
     driver: json-file
     options: { max-size: "10m", max-file: "5" }

   services:
     db:
       image: postgres:17
       restart: unless-stopped
       logging: *logging
       environment:
         POSTGRES_USER: kodimalar
         POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?}
         POSTGRES_DB: kodimalar
       volumes:
         - db-data:/var/lib/postgresql/data
       healthcheck:
         test: ["CMD-SHELL", "pg_isready -U kodimalar"]
         interval: 5s
         timeout: 3s
         retries: 10

     api:
       build: ./server
       restart: unless-stopped
       logging: *logging
       depends_on:
         db: { condition: service_healthy }
       environment:
         DATABASE_URL: postgres://kodimalar:${POSTGRES_PASSWORD}@db:5432/kodimalar
         PORT: "3000"
         DATA_DIR: /data
         ADMIN_HOST: ${ADMIN_HOST:?}
         ADMIN_ORIGIN: https://${ADMIN_HOST}
         COOKIE_SECURE: "true"
         TRUST_CLOUDFLARE: "true"
         MIN_APP_VERSION: ${MIN_APP_VERSION:?}
         LATEST_APP_VERSION: ${LATEST_APP_VERSION:?}
         APP_UPDATE_URL: ${APP_UPDATE_URL:?}
       volumes:
         - ${DATA_PATH:?}:/data
       healthcheck:
         test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
         interval: 15s
         timeout: 5s
         retries: 5

     cloudflared:
       image: cloudflare/cloudflared:${CLOUDFLARED_VERSION:?}
       restart: unless-stopped
       logging: *logging
       command: tunnel --no-autoupdate run
       environment:
         TUNNEL_TOKEN: ${TUNNEL_TOKEN:-}
       depends_on:
         api: { condition: service_healthy }
       profiles: [public]

   volumes:
     db-data:
   ```

   There are deliberately no `ports`.
4. Create a separate Cloudflare Tunnel for staging and production, using the [current guide](https://developers.cloudflare.com/tunnel/get-started/). Point both the `api` and `admin` addresses of each to `http://api:3000`.
5. In Cloudflare Access, protect both admin addresses **before** starting the tunnel. Allow only the email addresses from Q1, using a [one-time PIN](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/). Do not add Access or browser challenges to the `api` addresses; the app cannot complete them.
6. Fill in `.env.staging` and `.env.prod` on the server, with different passwords and tokens, readable only by the deploy user (`chmod 600`).
7. `scripts/deploy.sh <staging|prod> <git tag>`:
   - Production only: run a backup first, and stop if it fails.
   - Fetch and check out the tag, then start with the matching project name and settings file:

     ```bash
     docker compose -p kodimalar --env-file .env.prod -f compose.prod.yml --profile public up -d --build --wait
     ```
   - Check the public health address, and report failure clearly.
8. To roll back, deploy the previous tag. Migrations must therefore work with the previous version of the code: add first, and remove old columns only in a later release.
9. Create an admin user:

   ```bash
   docker compose -p kodimalar --env-file .env.prod -f compose.prod.yml exec api node dist/cli/create-admin.js
   ```

Deploy to staging first, import the sample data there, and point the EAS `preview` environment to staging.

**Done when**
- [ ] The preview app works against staging on mobile data.
- [ ] The admin address asks for the Cloudflare sign-in and then our password; an unlisted email gets nowhere.
- [ ] `https://api.<domain>/admin` returns 404.
- [ ] A 60 MB upload works through the public address.
- [ ] The compressed catalog size over the public address is within budget.
- [ ] After a server restart, both environments return without help.
- [ ] Changing a product in staging does not affect production.

### Task 5.3 Backup and restore

1. `scripts/backup.sh`, daily for production:

   ```text
   stop at the first error
   dump the database to a temporary file:
     docker compose ... exec -T db pg_dump -U kodimalar -Fc kodimalar > file.partial
   check it with pg_restore --list, then rename it
   copy the dump off the server with rclone, encrypted
   copy new photos off the server with rclone copy (never sync, which can delete)
   fail if the disk is more than 80% full
   only now: delete local dumps older than 14 days
   report success to the monitoring service
   ```

   Copy photos after the dump, so every photo the dump mentions is included.
2. Use a storage account separate from the server provider. Store the encryption password somewhere other than the server. Keep 30 days of dumps there.
3. `scripts/restore.sh <dump> <target project>` refuses to overwrite `kodimalar` unless `--production` is also given and the user types the project name. It stops `api`, restores with `pg_restore --clean --if-exists`, copies the photos back and starts `api`.

**Done when**
- [ ] A backup downloaded from the **off-server** copy was restored into a separate project named `kodimalar-restore`. Product count, Tamil text and photos match.
- [ ] A deliberately failed backup deletes nothing and triggers an alert.
- [ ] The restore steps and time taken are written in `docs/OPERATIONS.md`.

### Task 5.4 Monitoring

| Check | Alert when |
|---|---|
| Outside monitor on `https://api.<domain>/health` every 5 minutes | Two checks fail in a row |
| Backup success report | None received for 26 hours |
| Disk space, checked by the backup | More than 80% full |
| Sentry | New type of crash |

Send alerts to at least two people or addresses. Schedule `clean-photos --apply` monthly, after reviewing its first list by hand.

**Done when**
- [ ] Stopping the production API sends a real alert.

### Task 5.5 Real content

Start production with an empty catalog. Never import the sample data there.

- [ ] Real business details entered (Q6).
- [ ] Real products and photos uploaded by the business user.
- [ ] Tamil text approved (Q7).
- [ ] Privacy policy at `/privacy` in English and Tamil. It names the business and a contact, and covers crash reports, update checks, server logs and the move to WhatsApp for orders. The owner approves it, with professional advice if needed.
- [ ] Trademark and name checks finished.

### Task 5.6 Production build

Confirm Q5 first.

1. In `app.config.ts`, set light mode, `app-icon.png`, the adaptive icon (`adaptive-foreground.png` on `#7A1E3A`) and the splash screen (`splash-mark.png` on `#FBF8F3`).
2. Set the production EAS environment to `https://api.<domain>`.
3. Run `npx eas-cli@latest build --platform android --profile production`. This creates an app bundle, the format the Play Store needs.
4. Use Play App Signing, so Google protects the final signing key. Keep a copy of the upload key in two safe places.

**Done when**
- [ ] The build uploads to Play Console's internal test track, installs from the Play Store and works on mobile data.

### Task 5.7 Play Store

1. Re-read Google's current requirements for target API level, testing and developer verification.
2. Prepare the listing in English and Tamil: name, descriptions, 512 px icon, 1024 x 500 feature graphic, and phone screenshots using **real** products.
3. Complete the content rating, target audience, data safety and privacy policy sections. Data safety answers must match what Sentry, Expo and our server really collect.
4. Check nightwear photos against Google's current content policy.
5. For a new personal account, run the closed test with at least 12 people for 14 days in a row. Ask testers to use the app and give feedback; keep notes, because Google asks about the test.
6. Apply for production access. Release to a small share of customers first, if available, watch Sentry, then to everyone.
7. After release, set `LATEST_APP_VERSION` and check the store address used by the update button.

**Done when**
- [ ] Someone outside the project installs the app from the Play Store and sends a WhatsApp order.

### Task 5.8 Guides

| File | Reader | Contents |
|---|---|---|
| `docs/BUSINESS_USER_GUIDE.md` | Shop staff | Quick edit, CSV and photos, confirmations, errors, business details, with screenshots |
| `docs/SETUP_WINDOWS.md` | Developer | Running everything on a PC |
| `docs/OPERATIONS.md` | Technical helper | Deploy, roll back, app updates, backup, restore, alerts, adding an admin user or category |

**Done when**
- [ ] Someone who did not write each guide has followed it successfully.

> **Gate 5:** run the acceptance script with the owner. Launch only when it passes.

---

## Running the service

### Which kind of app release?

| Change | Do this |
|---|---|
| Text, layout or JavaScript fix | Publish an update to `preview`, test, then to `production`:<br>`npx eas-cli@latest update --channel production --environment production --message "..."` |
| New native package, Expo SDK, icon, permission or `app.config.ts` native setting | Increase `version`, build, and release through the Play Store |

- An update reaches only apps with the same `version`, because of the `runtimeVersion` rule. Never publish a native change as an update.
- If an update is faulty, republish the last good one using EAS Update's rollback instructions.
- Check the plan's user limit. The free plan covered 1,000 monthly users when checked.
- Raise `MIN_APP_VERSION` only when an old version truly cannot work, and only after the new version is available to everyone.

### Regular work

| When | Task |
|---|---|
| Weekly | Look at Sentry and import failures |
| Monthly | Update server packages, base images and `cloudflared`; test on staging first |
| Every three months | Restore a backup into a test project; review admin users |
| Yearly | Renew the domain; check Play Store target API requirements; upgrade the Expo SDK |

---

## Acceptance test script

Use the Play Store test version, a real phone and production. Do changes on staging when they would confuse real customers. Record the date, tester and result.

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
| 11 | Open the admin address in a private window with an unlisted email | No access |
| 12 | Raise the latest and minimum versions on staging | Notice, then update screen |
| 13 | Publish a small text fix with EAS Update | Appears without reinstalling |
| 14 | Restart the cloud server | Service returns by itself |
| 15 | Restore the latest off-server backup into a test project | Products and photos match |
| 16 | Search production for placeholders and reference photos | None found |

## Troubleshooting

| Problem | Check |
|---|---|
| Phone cannot reach the PC | Same Wi-Fi, not a guest network; PC address changed; Windows network is Private; firewall allows Node.js. If only Expo is affected, try `npx expo start --tunnel` |
| Expo Go says the project is incompatible | SDK and Expo Go versions differ; see task 1.3 |
| App never shows a change | Did the write use `withCatalogChange()`? Compare `/api/v1/status` before and after |
| Tamil shows as `à®` | A UTF-8 file was read with the wrong encoding |
| Tamil shows as `????` | The text was already lost when saved. Start from the original spreadsheet |
| Admin page returns 404 | Address does not equal `ADMIN_HOST`, including the port in development |
| Admin form returns 403 | Address does not equal `ADMIN_ORIGIN` |
| Sign-in succeeds but returns to the sign-in page | `COOKIE_SECURE` is true on a plain HTTP address |
| Published update does not arrive | Channel and `version` must match the installed app; reopen the app twice |
| Preview and Play Store apps conflict | They must use different package IDs; see task 1.4 |
| `docker` cannot connect | On the PC, start Docker Desktop. On the server, check the Docker service |

## Progress

| Phase | Tasks | Gate approved by | Date |
|---|---|---|---|
| 0 Setup | 0.1-0.4 | | |
| 1 Thin version | 1.1-1.5 | | |
| 2 Server | 2.1-2.7 | | |
| 3 Admin | 3.1-3.5 | | |
| 4 App | 4.1-4.10 | | |
| 5 Release | 5.1-5.8 | | |

## Appendix A: review changes

| Review point | What changed | Where |
|---|---|---|
| Saved data could be deleted by an overflowing timer | Data-fetching library removed; saved catalog never expires | Task 4.3 |
| Failed refresh could drop the saved catalog | Failures never touch it; tested with two offline restarts | Task 4.3 |
| Development and production shared a database | Separate machines, projects, passwords, storage and tunnels | Section 2.1; tasks 1.1, 5.2 |
| Shared photo changed silently | Every affected product is listed and must be confirmed | Section 5.6; task 2.5 |
| Old spreadsheet could undo newer changes | `row_version` and quick-edit checks, with confirmation | Sections 5.4, 5.6, 5.7 |
| APK distribution | Play Store, started early because of testing rules | Tasks 0.4, 5.6, 5.7 |
| Home PC hosting | Linux cloud server | Tasks 5.1, 5.2 |
| Published apps could not be fixed | EAS Update and version messages in the first release | Tasks 1.4, 4.9 |
| Paging was unnecessary | One catalog download with instant offline search | Section 4; tasks 4.3, 4.6 |
| No quick way to mark items sold | Quick edit page | Section 5.8; task 3.3 |
| Admin protected by a password only | Separate address behind Cloudflare Access | Tasks 2.2, 5.2 |
| No monitoring or crash reports | Outside checks, backup and disk alerts, Sentry | Tasks 4.9, 5.3, 5.4 |
| No automated checks | GitHub Actions | Task 1.5 |
| Old photos never deleted | Safe monthly cleanup | Section 5.10; task 2.7 |
| Biggest risks tested last | Installed app on mobile data in Phase 1 | Phase 1 |
| Too much in version 1 | Zoom, themed icon and history paging postponed | Section 1.4 |
