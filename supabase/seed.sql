-- Test rows for local and development databases only. Never run this on production.

insert into public.products (
  code, category_id, name_en, name_ta, description_en, description_ta,
  price, mrp, fabric, colours, care, available, active
)
select
  'SAR-001', c.id,
  'Test cotton saree', 'சோதனை பருத்திப் புடவை',
  'Sample product for testing. Not for sale.',
  'சோதனைக்கான மாதிரிப் பொருள். விற்பனைக்கு அல்ல.',
  1499, 1899, 'Cotton', array['Maroon', 'Green'], 'Hand wash separately in cold water',
  true, true
from public.categories c
where c.key = 'sarees'
on conflict (code) do nothing;

update public.catalog_state set revision = gen_random_uuid() where id = 1;
