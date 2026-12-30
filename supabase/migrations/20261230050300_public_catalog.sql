-- The only two functions the app can call. Response types are in section 4 of the plan.
-- STABLE is required for GET requests.

create function public.get_status() returns json
language sql stable security definer set search_path = ''
as $$
  select json_build_object(
    'revision', s.revision,
    'app', json_build_object(
      'minVersion', r.min_version,
      'latestVersion', r.latest_version,
      'updateUrl', r.update_url
    )
  )
  from public.catalog_state s
  cross join public.app_release r;
$$;

-- One statement, so the revision always matches the content.
create function public.get_catalog() returns json
language sql stable security definer set search_path = ''
as $$
  select json_build_object(
    'schema', 1,
    'revision', (select revision from public.catalog_state),
    'categories', coalesce((
      select json_agg(
        json_build_object(
          'key', c.key,
          'name', json_build_object('en', c.name_en, 'ta', c.name_ta)
        ) order by c.sort_order
      )
      from public.categories c
    ), '[]'::json),
    'products', coalesce((
      select json_agg(
        json_build_object(
          'code', p.code,
          'categoryKey', c.key,
          'name', json_build_object('en', p.name_en, 'ta', p.name_ta),
          'description', json_build_object('en', p.description_en, 'ta', p.description_ta),
          'price', p.price,
          'mrp', p.mrp,
          'fabric', p.fabric,
          'sizes', p.sizes,
          'colours', p.colours,
          'care', p.care,
          'available', p.available,
          'images', coalesce(photos.list, '[]'::json)
        ) order by p.id desc
      )
      from public.products p
      join public.categories c on c.id = p.category_id
      left join (
        select pi.product_id,
               json_agg(
                 json_build_object(
                   'thumb', i.hash || '-thumb.webp',
                   'large', i.hash || '-large.webp',
                   'width', i.width,
                   'height', i.height
                 ) order by pi.position
               ) as list
        from public.product_images pi
        join public.images i on i.id = pi.image_id
        group by pi.product_id
      ) photos on photos.product_id = p.id
      where p.active
    ), '[]'::json),
    'business', (
      select json_build_object(
        'whatsappNumber', b.whatsapp_number,
        'phoneNumber', b.phone_number,
        'hours', json_build_object('en', b.hours_en, 'ta', b.hours_ta),
        'location', json_build_object('en', b.location_en, 'ta', b.location_ta),
        'delivery', json_build_object('en', b.delivery_en, 'ta', b.delivery_ta),
        'story', json_build_object('en', b.story_en, 'ta', b.story_ta),
        'orderTemplate', json_build_object('en', b.order_template_en, 'ta', b.order_template_ta),
        'enquiryTemplate', json_build_object('en', b.enquiry_template_en, 'ta', b.enquiry_template_ta)
      )
      from public.business_settings b
    )
  );
$$;

grant execute on function public.get_status() to anon, authenticated;
grant execute on function public.get_catalog() to anon, authenticated;
