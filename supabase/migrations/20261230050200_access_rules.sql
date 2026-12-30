-- Close everything first. Later migrations open single functions by name.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- The same for anything later migrations create.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- No policies are added, so rows stay hidden even if a grant is added by mistake.
alter table public.categories        enable row level security;
alter table public.products          enable row level security;
alter table public.images            enable row level security;
alter table public.product_images    enable row level security;
alter table public.business_settings enable row level security;
alter table public.catalog_state     enable row level security;
alter table public.app_release       enable row level security;
alter table public.admin_users       enable row level security;
alter table public.import_history    enable row level security;

-- True only for a listed admin who also completed the second sign-in step.
create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

-- The storage rule below runs as the signed-in user, so that role needs access.
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 2097152, array['image/webp']);

-- Admins may add photos. Nobody may replace or delete them through the API.
create policy "Admins can add photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and name ~ '^[0-9a-f]{64}-(thumb|large)\.webp$'
    and (select private.is_admin())
  );
