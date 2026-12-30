-- Everyday admin functions. Rules are in sections 5.8 and 5.9 of the plan.

-- One JSON value, so a row limit can never cut the list short. Includes hidden products.
create function public.admin_list_products() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'code', p.code, 'category', c.key, 'name_en', p.name_en, 'name_ta', p.name_ta,
      'description_en', p.description_en, 'description_ta', p.description_ta,
      'price', p.price, 'mrp', p.mrp, 'fabric', p.fabric,
      'sizes', p.sizes, 'colours', p.colours, 'care', p.care,
      'images', coalesce(photos.names, '[]'::jsonb), 'thumb', photos.thumb,
      'available', p.available, 'active', p.active,
      'row_version', p.row_version, 'quick_edited_at', p.quick_edited_at
    ) order by p.id desc)
    from public.products p
    join public.categories c on c.id = p.category_id
    left join (
      select pi.product_id,
             jsonb_agg(i.file_name order by pi.position) as names,
             max(i.hash || '-thumb.webp') filter (where pi.position = 0) as thumb
      from public.product_images pi
      join public.images i on i.id = pi.image_id
      group by pi.product_id
    ) photos on photos.product_id = p.id
  ), '[]'::jsonb);
end;
$$;

create function public.admin_quick_edit(
  product_code text, known_version integer, new_price integer, new_available boolean
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  product public.products;
begin
  if not private.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;

  perform 1 from public.catalog_state where id = 1 for update; -- one writer at a time

  select * into product from public.products p where p.code = product_code;
  if not found then
    raise exception 'PRODUCT_NOT_FOUND';
  end if;
  if product.row_version is distinct from known_version then
    raise exception 'PRODUCT_CHANGED';
  end if;
  if new_price > product.mrp then
    raise exception 'PRICE_ABOVE_MRP';
  end if;

  if (product.price, product.available) is distinct from (new_price, new_available) then
    update public.products p
    set price = new_price, available = new_available,
        row_version = p.row_version + 1, quick_edited_at = now(), updated_at = now()
    where p.id = product.id
    returning * into product;
    update public.catalog_state set revision = gen_random_uuid() where id = 1;
  end if;

  return jsonb_build_object('code', product.code, 'price', product.price,
                            'available', product.available, 'row_version', product.row_version);
end;
$$;

-- "details" has the same names as the columns of business_settings.
create function public.admin_save_business(details jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  saved public.business_settings;
  wanted public.business_settings;
  field record;
  placeholder text;
begin
  if not private.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;

  perform 1 from public.catalog_state where id = 1 for update; -- one writer at a time

  select * into saved from public.business_settings where id = 1;
  wanted := jsonb_populate_record(null::public.business_settings, details);
  wanted.id := saved.id;
  wanted.updated_at := saved.updated_at;

  for field in select key, value from jsonb_each_text(to_jsonb(wanted)) loop
    if coalesce(trim(field.value), '') = '' then
      raise exception 'FIELD_EMPTY' using detail = field.key;
    end if;
    if field.key like '%\_template\_%' then
      if strpos(field.value, '{code}') = 0 then
        raise exception 'TEMPLATE_NEEDS_CODE' using detail = field.key;
      end if;
      select m[1] into placeholder
      from regexp_matches(field.value, '\{[^{}]*\}', 'g') as m
      where m[1] not in ('{name}', '{code}', '{price}', '{size}', '{colour}')
      limit 1;
      if found then
        raise exception 'UNKNOWN_PLACEHOLDER'
          using detail = field.key || ' ' || placeholder;
      end if;
    end if;
  end loop;

  if wanted is distinct from saved then
    update public.business_settings set
      whatsapp_number = wanted.whatsapp_number, phone_number = wanted.phone_number,
      hours_en = wanted.hours_en, hours_ta = wanted.hours_ta,
      location_en = wanted.location_en, location_ta = wanted.location_ta,
      delivery_en = wanted.delivery_en, delivery_ta = wanted.delivery_ta,
      story_en = wanted.story_en, story_ta = wanted.story_ta,
      order_template_en = wanted.order_template_en,
      order_template_ta = wanted.order_template_ta,
      enquiry_template_en = wanted.enquiry_template_en,
      enquiry_template_ta = wanted.enquiry_template_ta,
      updated_at = now()
    where id = 1;
    update public.catalog_state set revision = gen_random_uuid() where id = 1;
  end if;
end;
$$;

create function public.admin_list_imports() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(latest) order by latest.created_at desc, latest.id)
    from (
      select * from public.import_history h order by h.created_at desc, h.id limit 50
    ) latest
  ), '[]'::jsonb);
end;
$$;

grant execute on function public.admin_list_products() to authenticated;
grant execute on function public.admin_quick_edit(text, integer, integer, boolean) to authenticated;
grant execute on function public.admin_save_business(jsonb) to authenticated;
grant execute on function public.admin_list_imports() to authenticated;
