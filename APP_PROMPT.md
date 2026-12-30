# Build prompt: women's clothing catalog app (India)

## 1. Business inputs

For anything still marked `TODO`, use sample data, keep it marked, and list it at the end of each phase. Never present invented contact details as real.

| Input | Value |
|---|---|
| Business | Home-based women's clothing business in India |
| Business name | Kodimalar |
| Categories | Sarees, Chudidhars, Kurtis & Tops, Lehengas, Blouses, Nightwear |
| Languages | English and Tamil |
| Currency | INR (₹), Indian digit grouping, e.g. ₹1,25,000 |
| WhatsApp number, with country code | `TODO`: placeholder `910000000000` |
| Phone number for calls | `TODO`: placeholder `+910000000000` |
| Operating hours | `TODO`: placeholder Monday to Saturday, 10 am to 7 pm |
| Location and delivery area | Delivers across Tamil Nadu. Exact location `TODO` |
| Business story | `TODO`: placeholder in `brand/BRAND_GUIDELINES.md`, section 8 |
| Logo, colours, fonts and design standards | `brand/BRAND_GUIDELINES.md`, `brand/tokens.json`, `brand/logo/` |
| Domain name for the server | `TODO` (see section 8) |
| Android package ID (permanent once published) | `com.kodimalar.app`, to confirm before release |

## 2. Role and goal

Act as a senior full-stack engineer. Build a small, production-quality system with three parts:

1. **Android app** for customers to browse the catalog and order through WhatsApp.
2. **API and PostgreSQL database** on a small Linux cloud server, as the single source of catalog data.
3. **Admin web page** where business users upload the catalog as a CSV file with photos, and quickly mark items sold out or change a price.

```text
Business user -> Admin page -> API -> PostgreSQL + image folder
Customer      -> Android app -> API (read only)
Customer      -> WhatsApp    -> Business
```

**Success means:**
- A business user can update the catalog without a developer, and customers see it without updating the app.
- A customer can go from opening the app to a pre-filled WhatsApp message in about four taps, including choosing a size.

## 3. Scope

**In scope:** everything described below.

**Out of scope for v1:** cart, payments, customer accounts, order tracking, stock counts, push notifications, analytics, iOS, photo zoom, and a public web catalog. Do not add these or build scaffolding for them.

**Distribution:** Google Play Store. APK files are for testing only.

## 4. Android app

**Navigation:** bottom tabs for *Catalog* and *About*. Product Details is pushed on a native stack from Catalog.

### 4.1 Catalog (home)
- Business name, language switch, and search by product name or code.
- Category filter chips, using categories from the API.
- Two-column product grid: portrait photo, name, price, and MRP struck through when it is higher than the price.
- Unavailable items stay visible with a "Sold out" label.
- Search and filters work on the saved catalog, so they are instant and work offline.
- Pull to refresh, and clear loading, empty and error states.

### 4.2 Product Details
- Swipeable photos.
- Name, product code, price, MRP, fabric, description and care instructions. Hide empty fields.
- Size and colour choices when the product has them. Require a choice before ordering; sarees normally have no size.
- Primary button: **Order via WhatsApp**. Secondary button: **Call to order**. Both stay reachable without scrolling.
- For unavailable items, replace the order action with **Ask about availability**.

### 4.3 About / Contact
- Business story, hours, location and delivery information, with WhatsApp and call buttons. All of it comes from the API.

### 4.4 Ordering
- One product per message, containing name, product code, price, and chosen size and colour. The product code always appears so staff can identify the item.
- Open `https://wa.me/<number>?text=<message>`: digits only in the number, URL-encoded message.
- Call with a `tel:` link, which opens the dialler without needing call permission.
- If a link cannot be opened, show a readable message with the phone number.

### 4.5 Language
- Translate all app text. Default to Tamil when the phone is set to Tamil, otherwise English. Remember the customer's choice.
- If a product has no Tamil text, show the English text.
- Tamil words are often longer: check that buttons and cards do not cut them off.
- Have a Tamil speaker review the translations before release.

### 4.6 When the server is unreachable
The app downloads the whole catalog at once and keeps it on the phone. When the server is unreachable, keep the last loaded catalog and show it with an "offline, may be out of date" notice. This is only a cache; the server database remains the source of truth. A failed refresh must never remove it. On a first launch without a connection, show a retry screen.

### 4.7 Updates and crash reports
- The first release must support remote JavaScript updates, a dismissible "update available" notice, and a required-update screen controlled by the server.
- Send crash reports without personal data. Do not add usage analytics.

## 5. Catalog upload

### 5.1 CSV format

One row per product. Provide a downloadable template with sample rows.

| Column | Required | Notes |
|---|---|---|
| `product_code` | Yes | Unique and never reused, e.g. `SAR-001` |
| `category` | Yes | Must match an existing category |
| `name_en` | Yes | |
| `name_ta` | No | |
| `description_en` | Yes | |
| `description_ta` | No | |
| `price` | Yes | Number only, e.g. `1499` |
| `mrp` | No | Must not be lower than `price` |
| `fabric` | No | e.g. `Cotton` |
| `sizes` | No | Separated by `\|`, e.g. `S\|M\|L\|XL` |
| `colours` | No | Separated by `\|` |
| `care` | No | |
| `images` | Yes | File names separated by `\|`; the first is the main photo |
| `available` | Yes | `yes` or `no`; `no` shows "Sold out" |
| `active` | Yes | `yes` or `no`; `no` hides the product |
| `row_version` | No | Included in exports; used to detect an outdated file |

### 5.2 Upload flow
1. The user signs in and selects a CSV, plus a ZIP of photos when there are new ones.
2. The server checks everything and shows a preview: new, changed and unchanged products, and errors with row number, column and a plain-language fix.
3. The user confirms, and the import runs as a single transaction. If there are any errors, nothing is imported.

### 5.3 Import rules
- Match products by `product_code`: update existing ones and add new ones.
- A product missing from the CSV is **not** deleted. Hide it with `active = no`.
- Images may come from the ZIP or already exist on the server. A missing image is an error.
- Accept UTF-8 with or without a byte order mark. Reject other encodings with a message explaining Excel's **CSV UTF-8** format, because Excel's plain CSV format can destroy Tamil text.
- Provide an export of the current catalog in the same CSV format, so users can download, edit and upload again.
- Require confirmation when a file is older than the current product, would undo a quick edit, or replaces a photo used by other products.
- Keep an upload history: date, file name, result and counts.

### 5.4 Quick edit
A phone-friendly product list where staff can mark a product available or sold out, or change its price, without a CSV.

### 5.5 Business settings
A simple admin form edits the contact numbers, hours, location, story and WhatsApp message template, with English and Tamil versions of customer-facing text.

## 6. Technical decisions

**App:** Expo with strict TypeScript, starting from the blank TypeScript template. Use the newest stable SDK that the Play Store version of Expo Go supports; check this at setup time. Use React Navigation, not Expo Router. Install packages with `npx expo install`, stay Expo Go compatible, and add no UI component library.

**Server:** Node.js LTS, TypeScript, Fastify, PostgreSQL, versioned database migrations, and schema validation of all input. Serve the admin page from the same server and keep it simple. Use an established CSV parser; do not split lines by hand.

**Packaging:** Docker Compose, with separate development, staging and production environments that never share data or passwords. Keep secrets in `.env` files that are not committed, with example files.

**Detailed design:** `docs/IMPLEMENTATION_PLAN.md` decides the exact schema, API and file layout.

### Structure

```text
brand/          guidelines, design tokens, logos, fonts (already created)
mobile/         Expo app
server/         API, admin page, migrations, seed data
sample-data/    products.csv, images/, IMAGE_SOURCES.md
docs/           implementation plan and guides
scripts/        brand copy, deploy, backup, restore
compose.dev.yml, compose.prod.yml
```

### Database
- `categories`: key, English and Tamil names, display order. Seed the six categories.
- `products`: the CSV fields, plus created and updated times. Store prices as exact values, not floating point.
- `product_images`: product, file name, display order.
- Business settings, admin users and sessions, import history, and the catalog revision.

### API

| Endpoint | Access |
|---|---|
| `GET /api/v1/status` (catalog revision and app versions) | Public |
| `GET /api/v1/catalog` (categories, products and business details) | Public |
| `GET /privacy` | Public |
| `GET /images/...` | Public |
| `GET /health` | Public |
| Admin sign-in, quick edit, upload preview, confirm, export, history, settings | Signed-in admin only, on a separate address |

Resize photos on upload into a grid thumbnail and a larger detail version, so the app stays fast on mobile data.

## 7. Sample data and reference images
- Create 18 sample products, three per category, in the same CSV format users will upload. Load them through the real import process.
- Use internet images only from sources whose licence allows commercial use, such as Pexels or Unsplash. Do not copy from other shops, brands, Pinterest or image search results.
- Download the images rather than linking to them, and record each source URL, author and licence in `IMAGE_SOURCES.md`.
- They are for **development only**. Replace them with photos of the actual products before launch, so customers are not misled about what they are buying.

## 8. Hosting

- Production runs on a small Linux cloud server in an Indian region. The Windows PC is for development only.
- Customers reach the API through **HTTPS on a permanent address**, because the address is built into the app.
- Use a Cloudflare Tunnel with the owner's domain, so no web ports are open. Never expose PostgreSQL to the internet.
- Restart everything automatically after a server restart.
- Back up the database and images daily, keep an encrypted copy away from the server, and test a restore.
- Monitor the service from outside, and send alerts for downtime, failed backups and low disk space.

## 9. Security
- Hash admin passwords, limit sign-in attempts, use secure session cookies, and protect forms against cross-site requests. Provide no default password.
- Limit upload sizes, including the unpacked ZIP size. Accept only JPG, PNG and WebP, verified by content, and block ZIP paths that escape the target folder.
- Escape cell values that could run as spreadsheet formulas in exported CSV files, and make sure they import back unchanged.
- Rate-limit the public API.
- Put the admin page on its own address behind a second sign-in step, such as Cloudflare Access.

## 10. Design and quality
- Follow `brand/BRAND_GUIDELINES.md` for the app and the admin page. If it conflicts with this file on visual design, the brand guidelines win.
- Take app and admin page styles from `brand/tokens.json`; light theme only. Do not hardcode colours, spacing or font sizes in screens.
- Bundle the fonts and logo files from `brand/`. Do not redraw the logo.
- Works on 360dp-wide phones, with touch targets of at least 48dp, readable contrast, screen reader labels and support for larger system fonts.
- Automated tests for CSV validation, import rules and WhatsApp message building.

## 11. Delivery phases

Stop after each phase, summarise what was done and how to check it, and wait for approval.

The plan is complete: follow `docs/IMPLEMENTATION_PLAN.md`.

0. **Setup:** tools, repository, and slow items such as the Play Store account.
1. **Thin version:** one product shown in an installed app on mobile data, with WhatsApp.
2. **Server:** public API, sample data and import logic with tests.
3. **Admin page:** sign-in, quick edit, upload with preview, export, history and settings.
4. **App:** all three screens in both languages, ordering, offline use, updates and crash reports.
5. **Release:** cloud server, backups, monitoring, real content, Play Store and guides.

## 12. Guides

- **Business user guide**, no technical knowledge assumed: fill in the CSV in Excel or Google Sheets, name and zip photos, upload, fix errors, hide a product, mark items sold out, change business details.
- **Setup guide for Windows**, with exact commands and expected results: prerequisites, running the server and app, and connecting a phone with Expo Go.
- **Operations guide:** deploy, roll back, release app updates, back up, restore and respond to alerts.

Check current Expo documentation and Google Play requirements.

## 13. Acceptance checklist

- [ ] A changed price in the CSV appears in the app after a refresh, without an app update.
- [ ] A product marked sold out from a phone shows as sold out in the app.
- [ ] An outdated CSV cannot undo newer changes without confirmation.
- [ ] A CSV with errors changes nothing and reports the exact rows to fix.
- [ ] Tamil text survives the full cycle: Excel, upload, database, app, export.
- [ ] The WhatsApp message has the correct product code, price, size and colour, including for names with `&` or Tamil text.
- [ ] The app installed from the Play Store works on mobile data.
- [ ] In airplane mode, after two restarts, the app shows the full saved catalog and an offline notice.
- [ ] Admin functions cannot be used without signing in.
- [ ] The service recovers after a server restart, and an off-server backup has been restored successfully.
- [ ] No reference images or `TODO` details remain at launch.

Report which items were actually tested and which still need checking on a physical phone.
