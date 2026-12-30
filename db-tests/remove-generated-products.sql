-- Removes only what generated-products.sql added.
delete from public.products where code ~ '^GEN-10[0-9]{3}$';
delete from public.images where file_name ~ '^gen-10[0-9]{3}-[1-3]\.jpg$';
update public.catalog_state set revision = gen_random_uuid() where id = 1;
