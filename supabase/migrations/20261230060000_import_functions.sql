-- CSV import. Rules are in sections 5.4, 5.6 and 5.7 of the plan.
-- The preview and the import share private.compare_import, so they cannot disagree.

-- Turns the rows sent by the browser into columns. "ord" is the position in the file.
create function private.read_import_rows(product_rows jsonb)
returns table (
  ord bigint, code text, category text, name_en text, name_ta text,
  description_en text, description_ta text, price integer, mrp integer, fabric text,
  sizes text[], colours text[], care text, images text[],
  available boolean, active boolean, row_version integer
)
language sql stable set search_path = ''
as $$
  select e.ord, r.code, r.category, r.name_en, r.name_ta,
         r.description_en, r.description_ta, r.price, r.mrp, r.fabric,
         coalesce(r.sizes, '{}'), coalesce(r.colours, '{}'), r.care, coalesce(r.images, '{}'),
         r.available, r.active, r.row_version
  from jsonb_array_elements(product_rows) with ordinality as e(item, ord)
  cross join lateral jsonb_to_record(e.item) as r(
    code text, category text, name_en text, name_ta text,
    description_en text, description_ta text, price integer, mrp integer, fabric text,
    sizes text[], colours text[], care text, images text[],
    available boolean, active boolean, row_version integer
  );
$$;

-- Only the photos that a row mentions; the browser does not upload the others.
create function private.read_import_photos(product_rows jsonb, photos jsonb)
returns table (file_name text, hash text, width integer, height integer)
language sql stable set search_path = ''
as $$
  select p.file_name, p.hash, p.width, p.height
  from jsonb_to_recordset(photos) as p(file_name text, hash text, width integer, height integer)
  where p.file_name in (
    select unnest(r.images) from private.read_import_rows(product_rows) r
  );
$$;

-- Returns { products: [{code, status, changes}], issues: [{level, type, ...}] }.
-- Returns codes and values only; the admin page writes the sentences.
create function private.compare_import(product_rows jsonb, photos jsonb) returns jsonb
language sql stable set search_path = ''
as $$
  with
  file_rows as materialized (
    select * from private.read_import_rows(product_rows)
  ),
  file_photos as materialized (
    select * from private.read_import_photos(product_rows, photos)
  ),
  row_images as (
    select r.ord,
           jsonb_agg(jsonb_build_object('name', n.name, 'hash', coalesce(f.hash, i.hash))
                     order by n.pos) as images,
           array_agg(n.name order by n.pos)
             filter (where coalesce(f.hash, i.hash) is null) as unknown
    from file_rows r
    cross join lateral unnest(r.images) with ordinality as n(name, pos)
    left join file_photos f on f.file_name = n.name
    left join public.images i on i.file_name = n.name
    group by r.ord
  ),
  wanted as (
    select r.ord, r.code, r.category, r.row_version, cardinality(r.images) as image_count,
           c.id is not null as category_known, ri.unknown,
           jsonb_build_object(
             'category', r.category, 'name_en', r.name_en, 'name_ta', r.name_ta,
             'description_en', r.description_en, 'description_ta', r.description_ta,
             'price', r.price, 'mrp', r.mrp, 'fabric', r.fabric,
             'sizes', r.sizes, 'colours', r.colours, 'care', r.care,
             'images', coalesce(ri.images, '[]'::jsonb),
             'available', r.available, 'active', r.active
           ) as data
    from file_rows r
    left join public.categories c on c.key = r.category
    left join row_images ri on ri.ord = r.ord
  ),
  stored_images as (
    select pi.product_id,
           jsonb_agg(jsonb_build_object('name', i.file_name, 'hash', i.hash)
                     order by pi.position) as images
    from public.product_images pi
    join public.images i on i.id = pi.image_id
    group by pi.product_id
  ),
  stored as (
    select p.code, p.row_version, p.quick_edited_at,
           jsonb_build_object(
             'category', c.key, 'name_en', p.name_en, 'name_ta', p.name_ta,
             'description_en', p.description_en, 'description_ta', p.description_ta,
             'price', p.price, 'mrp', p.mrp, 'fabric', p.fabric,
             'sizes', p.sizes, 'colours', p.colours, 'care', p.care,
             'images', coalesce(si.images, '[]'::jsonb),
             'available', p.available, 'active', p.active
           ) as data
    from public.products p
    join public.categories c on c.id = p.category_id
    left join stored_images si on si.product_id = p.id
  ),
  compared as materialized (
    select w.*, s.row_version as stored_version, s.quick_edited_at,
           case when s.code is null then 'new'
                when w.data = s.data then 'unchanged'
                else 'changed' end as status,
           case when w.data <> s.data then (
             select jsonb_object_agg(n.key, jsonb_build_object('old', o.value, 'new', n.value))
             from jsonb_each(w.data) n
             join jsonb_each(s.data) o on o.key = n.key
             where n.value <> o.value
           ) end as changes
    from wanted w
    left join stored s on s.code = w.code
  ),
  -- Which products will use each replaced photo after the import.
  photo_users as (
    select f.file_name, u.code, u.in_file
    from file_photos f
    join public.images i on i.file_name = f.file_name and i.hash <> f.hash
    cross join lateral (
      select r.code, true as in_file from file_rows r where f.file_name = any (r.images)
      union
      select p.code, false
      from public.product_images pi
      join public.products p on p.id = pi.product_id
      where pi.image_id = i.id and not exists (select 1 from file_rows r where r.code = p.code)
    ) u
  ),
  issues as (
    select 1 as rank, min(ord) as ord,
           jsonb_build_object('level', 'error', 'type', 'DUPLICATE_CODE', 'code', code) as issue
    from file_rows group by code having count(*) > 1
    union all
    select 2, ord, jsonb_build_object(
      'level', 'error', 'type', 'UNKNOWN_CATEGORY', 'code', code, 'category', category)
    from compared where not category_known
    union all
    select 3, ord, jsonb_build_object(
      'level', 'error', 'type', 'PHOTO_COUNT', 'code', code, 'count', image_count)
    from compared where image_count not between 1 and 8
    union all
    select 4, ord, jsonb_build_object(
      'level', 'error', 'type', 'PHOTO_UNKNOWN', 'code', code, 'photos', to_jsonb(unknown))
    from compared where unknown is not null
    union all
    select 5, ord, jsonb_build_object(
      'level', 'confirm', 'type', 'OLD_FILE', 'code', code, 'changes', changes)
    from compared where status = 'changed' and row_version < stored_version
    union all
    select 6, ord, jsonb_build_object(
      'level', 'confirm', 'type', 'UNDOES_QUICK_EDIT', 'code', code,
      'quick_edited_at', quick_edited_at, 'changes', changes)
    from compared
    where status = 'changed' and row_version is null and quick_edited_at is not null
      and changes ?| array['price', 'available']
    union all
    select 7, null, jsonb_build_object(
      'level', 'confirm', 'type', 'SHARED_PHOTO', 'photo', file_name,
      'codes', jsonb_agg(code order by code),
      'codes_not_in_file', coalesce(jsonb_agg(code order by code) filter (where not in_file), '[]'))
    from photo_users group by file_name having count(*) > 1
  )
  select jsonb_build_object(
    'products', coalesce((
      select jsonb_agg(jsonb_build_object('code', code, 'status', status, 'changes', changes)
                       order by ord)
      from compared), '[]'::jsonb),
    'issues', coalesce((select jsonb_agg(issue order by rank, ord, issue) from issues), '[]'::jsonb)
  );
$$;

create function private.check_import_size(product_rows jsonb, photos jsonb) returns void
language plpgsql stable set search_path = ''
as $$
begin
  if jsonb_typeof(product_rows) is distinct from 'array'
     or jsonb_typeof(photos) is distinct from 'array' then
    raise exception 'BAD_REQUEST';
  end if;
  if jsonb_array_length(product_rows) not between 1 and 1000 then
    raise exception 'ROW_LIMIT';
  end if;
  if jsonb_array_length(photos) > 200 then
    raise exception 'PHOTO_LIMIT';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(photos) as p(file_name text)
    group by p.file_name having count(*) > 1
  ) then
    raise exception 'DUPLICATE_PHOTO';
  end if;
end;
$$;

-- Changes nothing. STABLE makes the revision and the comparison see the same moment.
create function public.admin_preview_import(product_rows jsonb, photos jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;
  perform private.check_import_size(product_rows, photos);
  return private.compare_import(product_rows, photos)
    || jsonb_build_object('revision', (select revision from public.catalog_state));
end;
$$;

-- All or nothing. Sending the same import_id again returns the first result.
create function public.admin_apply_import(
  import_id uuid, csv_name text, product_rows jsonb, photos jsonb,
  base_revision uuid, confirmed boolean
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  current_revision uuid;
  earlier public.import_history;
  comparison jsonb;
  missing jsonb;
  added integer;
  changed integer;
  unchanged integer;
begin
  if not private.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;
  if import_id is null or csv_name is null then
    raise exception 'BAD_REQUEST';
  end if;
  perform private.check_import_size(product_rows, photos);

  -- One writer at a time. Later statements see everything the previous writer saved.
  select s.revision into current_revision
  from public.catalog_state s where s.id = 1 for update;

  select * into earlier from public.import_history h where h.id = import_id;
  if found then
    return jsonb_build_object('added', earlier.added_count, 'changed', earlier.changed_count,
                              'unchanged', earlier.unchanged_count);
  end if;

  if base_revision is distinct from current_revision then
    raise exception 'CATALOG_CHANGED';
  end if;

  comparison := private.compare_import(product_rows, photos);

  if comparison -> 'issues' @> '[{"level": "error"}]' then
    raise exception 'IMPORT_HAS_ERRORS' using detail = (comparison -> 'issues')::text;
  end if;
  if comparison -> 'issues' @> '[{"level": "confirm"}]' and confirmed is not true then
    raise exception 'CONFIRMATION_NEEDED';
  end if;

  select jsonb_agg(p.file_name order by p.file_name) into missing
  from private.read_import_photos(product_rows, photos) p
  left join public.images i on i.file_name = p.file_name
  where i.hash is distinct from p.hash
    and (select count(*) from storage.objects o
         where o.bucket_id = 'photos'
           and o.name in (p.hash || '-thumb.webp', p.hash || '-large.webp')) < 2;
  if missing is not null then
    raise exception 'PHOTO_MISSING' using detail = missing::text;
  end if;

  select count(*) filter (where p.status = 'new'),
         count(*) filter (where p.status = 'changed'),
         count(*) filter (where p.status = 'unchanged')
  into added, changed, unchanged
  from jsonb_to_recordset(comparison -> 'products') as p(status text);

  if added + changed = 0 then
    return jsonb_build_object('added', 0, 'changed', 0, 'unchanged', unchanged);
  end if;

  insert into public.images as i (file_name, hash, width, height)
  select p.file_name, p.hash, p.width, p.height
  from private.read_import_photos(product_rows, photos) p
  on conflict (file_name) do update
    set hash = excluded.hash, width = excluded.width, height = excluded.height
    where i.hash <> excluded.hash;

  update public.products p
  set category_id = c.id, name_en = r.name_en, name_ta = r.name_ta,
      description_en = r.description_en, description_ta = r.description_ta,
      price = r.price, mrp = r.mrp, fabric = r.fabric,
      sizes = r.sizes, colours = r.colours, care = r.care,
      available = r.available, active = r.active,
      row_version = p.row_version + 1, quick_edited_at = null, updated_at = now()
  from private.read_import_rows(product_rows) r
  join public.categories c on c.key = r.category
  join jsonb_to_recordset(comparison -> 'products') as s(code text, status text)
    on s.code = r.code and s.status = 'changed'
  where p.code = r.code;

  insert into public.products (
    code, category_id, name_en, name_ta, description_en, description_ta,
    price, mrp, fabric, sizes, colours, care, available, active
  )
  select r.code, c.id, r.name_en, r.name_ta, r.description_en, r.description_ta,
         r.price, r.mrp, r.fabric, r.sizes, r.colours, r.care, r.available, r.active
  from private.read_import_rows(product_rows) r
  join public.categories c on c.key = r.category
  join jsonb_to_recordset(comparison -> 'products') as s(code text, status text)
    on s.code = r.code and s.status = 'new'
  order by r.ord;

  delete from public.product_images pi
  using public.products p,
        jsonb_to_recordset(comparison -> 'products') as s(code text, status text)
  where pi.product_id = p.id and p.code = s.code and s.status = 'changed';

  insert into public.product_images (product_id, image_id, position)
  select p.id, i.id, n.pos - 1
  from private.read_import_rows(product_rows) r
  join jsonb_to_recordset(comparison -> 'products') as s(code text, status text)
    on s.code = r.code and s.status in ('new', 'changed')
  join public.products p on p.code = r.code
  cross join lateral unnest(r.images) with ordinality as n(name, pos)
  join public.images i on i.file_name = n.name;

  insert into public.import_history (
    id, admin_email, csv_file_name, added_count, changed_count, unchanged_count
  ) values (
    import_id, (select u.email from auth.users u where u.id = auth.uid()), csv_name,
    added, changed, unchanged
  );

  update public.catalog_state set revision = gen_random_uuid() where id = 1;

  return jsonb_build_object('added', added, 'changed', changed, 'unchanged', unchanged);
end;
$$;

grant execute on function public.admin_preview_import(jsonb, jsonb) to authenticated;
grant execute on function public.admin_apply_import(uuid, text, jsonb, jsonb, uuid, boolean)
  to authenticated;
