-- Tables for the Kodimalar catalog. See docs/IMPLEMENTATION_PLAN.md, section 3.

create schema private; -- helpers; not reachable through the API

create table public.categories (
  id          smallint generated always as identity primary key,
  key         text not null unique,
  name_en     text not null,
  name_ta     text not null,
  sort_order  smallint not null
);

create table public.products (
  id              integer generated always as identity primary key,
  code            text not null unique check (code ~ '^[A-Z]{3}-[0-9]{3,5}$'),
  category_id     smallint not null references public.categories (id),
  name_en         text not null check (char_length(name_en) between 1 and 120),
  name_ta         text check (char_length(name_ta) <= 120),
  description_en  text not null check (char_length(description_en) between 1 and 2000),
  description_ta  text check (char_length(description_ta) <= 2000),
  price           integer not null check (price between 1 and 1000000), -- whole rupees
  mrp             integer check (mrp between price and 1000000),
  fabric          text check (char_length(fabric) <= 200),
  sizes           text[] not null default '{}' check (cardinality(sizes) <= 20),
  colours         text[] not null default '{}' check (cardinality(colours) <= 20),
  care            text check (char_length(care) <= 500),
  available       boolean not null,
  active          boolean not null,
  row_version     integer not null default 1, -- +1 at every change
  quick_edited_at timestamptz,                -- set by quick edit, cleared by import
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);

create table public.images (
  id         integer generated always as identity primary key,
  file_name  text not null unique, -- lower case, as written in the CSV
  hash       text not null check (hash ~ '^[0-9a-f]{64}$'), -- SHA-256 of the original
  width      integer not null check (width > 0), -- of the large version
  height     integer not null check (height > 0)
);

create table public.product_images (
  product_id integer not null references public.products (id) on delete cascade,
  image_id   integer not null references public.images (id),
  position   smallint not null, -- 0 is the main photo
  primary key (product_id, position)
);
create index product_images_image_idx on public.product_images (image_id);

create table public.business_settings (
  id                  smallint primary key default 1 check (id = 1),
  whatsapp_number     text not null check (whatsapp_number ~ '^[0-9]{11,15}$'),
  phone_number        text not null check (phone_number ~ '^\+[0-9]{11,15}$'),
  hours_en            text not null,
  hours_ta            text not null,
  location_en         text not null,
  location_ta         text not null,
  delivery_en         text not null,
  delivery_ta         text not null,
  story_en            text not null,
  story_ta            text not null,
  order_template_en   text not null,
  order_template_ta   text not null,
  enquiry_template_en text not null,
  enquiry_template_ta text not null,
  updated_at          timestamptz not null default now()
);

-- The app downloads the catalog again only when this value changes.
create table public.catalog_state (
  id       smallint primary key default 1 check (id = 1),
  revision uuid not null default gen_random_uuid()
);
insert into public.catalog_state default values;

-- Changed by the developer only.
create table public.app_release (
  id             smallint primary key default 1 check (id = 1),
  min_version    text not null default '1.0.0',
  latest_version text not null default '1.0.0',
  update_url     text not null
    default 'https://play.google.com/store/apps/details?id=com.kodimalar.app'
);
insert into public.app_release default values;

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.import_history (
  id              uuid primary key, -- made by the browser; stops double publishing
  admin_email     text not null,
  csv_file_name   text not null,
  added_count     integer not null,
  changed_count   integer not null,
  unchanged_count integer not null,
  created_at      timestamptz not null default now()
);
