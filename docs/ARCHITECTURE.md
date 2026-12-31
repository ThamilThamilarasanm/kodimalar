# Architecture and decisions

A summary. The [implementation plan](IMPLEMENTATION_PLAN.md) has the full detail.

## Overview

```mermaid
flowchart LR
  Customer([Customer]) --> App
  Staff([Shop staff]) --> Admin
  App["Android app<br/>Expo, React Native<br/>saved catalog"]
  Admin["Admin page<br/>React, Vite<br/>checks CSV, prepares photos"]
  subgraph Supabase
    Public["Public functions<br/>get_status, get_catalog"]
    Private["admin_* functions<br/>check the user every time"]
    DB[("PostgreSQL<br/>closed tables")]
    Photos[("Storage<br/>photos")]
    Auth["Auth<br/>password and code"]
  end
  App -->|read only| Public --> DB
  App --> Photos
  Admin --> Auth
  Admin --> Private --> DB
  Admin -->|add only| Photos
  App -->|pre-filled order| WhatsApp([WhatsApp])
```

| Part | Knows | Does not know |
|---|---|---|
| App | Two public functions and the photo address | Tables, admin functions |
| Admin page | `admin_*` functions | Tables; the database does not trust its checks |
| Database | All business rules | Sentences: it returns codes, and the page writes the text |

## Uploading a catalog

```mermaid
sequenceDiagram
  participant S as Staff
  participant A as Admin page
  participant D as Database
  participant P as Photo storage
  S->>A: CSV and photos
  A->>A: check every row, resize photos, drop location data
  A->>D: admin_preview_import
  D-->>A: new, changed, issues, revision
  A-->>S: exact changes and warnings
  S->>A: confirm and publish
  A->>P: new photos, named by content
  A->>D: admin_apply_import with ID and revision
  D->>D: lock, check again, save all or nothing
  D-->>A: counts
```

| What could go wrong | What happens |
|---|---|
| One row has an error | Nothing is imported; every problem is listed with its row and a fix |
| Double click, or a retry after losing the connection | The same import ID returns the first result |
| Someone else changed the catalog after the preview | Refused; the user checks again |
| An old spreadsheet would undo a newer change | The user must confirm, seeing old and new values |
| A replaced photo is also used by another product | Every affected product is named first |

## Offline catalog

The app asks for the catalog's revision and downloads the catalog only when it has changed. A download is checked before it is saved, and **a failure never touches the saved copy**. Search and filters run on that copy, so they are instant and work without a connection. See [`store.ts`](../mobile/src/catalog/store.ts).

## Security

| Layer | Protection |
|---|---|
| Tables | Row level security with no policies, and no grants: closed even if one is opened by mistake |
| Functions | Closed by default; granted by name; fixed `search_path` |
| Admin access | Listed user **and** authenticator code, checked in the database on every call |
| Photos | Decoded and redrawn in the browser; WebP only, 2 MB limit; can be added but not replaced |
| Admin page | Strict Content Security Policy, used in the browser tests as well |
| CSV export | Cells that a spreadsheet could run as formulas are escaped |
| Crash reports | Links, numbers and emails removed; no recordings or usage tracking |

[`access.test.ts`](../db-tests/access.test.ts) tests these database rules from the outside, as a visitor, a signed-in user and an admin without the second step.

## Decisions and their cost

| Decision | Why | What it costs |
|---|---|---|
| Business rules in SQL functions | One transaction and one set of rules, whoever calls | SQL is harder to read than TypeScript; needs its own tests |
| Download the whole catalog | Offline use and instant search with little code; 500 products take 192 KB | Must be reconsidered for thousands of products |
| Own offline store, about 100 lines | One download does not need a library with cache expiry | We maintain it |
| CSV upload instead of a full product editor | The owner already works in spreadsheets | Validation and conflict handling are the largest part of the code |
| Orders through WhatsApp | Customers already use it; no payments or accounts to secure | No order history in the system |
| Supabase instead of our own server | No server to maintain; phones can test from anywhere | Depends on one provider; an own web address is required before launch |

## Not solved yet

Our own web address, production project, backups outside Supabase, monitoring and photo cleanup belong to phase 5. The free development project has no automatic backups.
