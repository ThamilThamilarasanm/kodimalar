-- Adds 500 made-up products (GEN-10001 to GEN-10500) to measure the catalog size.
-- Development and local databases only. Remove them with remove-generated-products.sql.
-- Words are mixed at random and every photo has its own name, because repeated text
-- would compress far better than real products do.

with
words as (
  select string_to_array('soft cotton saree with woven border and matching blouse piece light enough for daily wear festive colours temple design hand finished pallu gentle fall easy to drape breathable fabric rich look family functions office simple elegant traditional pattern fine thread work small motifs contrast edge smooth feel lasting quality washes well summer comfort perfect gift mothers daughters wedding season new arrival limited pieces graceful bright deep maroon green mustard cream peacock blue floral checks stripes printed zari silk blend kurti lehenga nightwear chudidhar sleeve neck length regular fit pockets lining', ' ') as en,
         string_to_array('மென்மையான பருத்திப் புடவை நெய்த கரை பொருத்தமான பிளவுஸ் துணி தினசரி அணிய ஏற்றது பண்டிகை நிறங்கள் கோயில் வடிவம் கைவேலை முந்தானை எளிதாக உடுத்தலாம் காற்றோட்டமான அழகான தோற்றம் குடும்ப விழாக்கள் அலுவலகம் எளிமையான பாரம்பரிய வேலைப்பாடு சிறிய பூக்கள் மாறுபட்ட ஓரம் நீடித்த தரம் கோடை வசதி சிறந்த பரிசு அம்மா மகள் திருமணம் புதிய வரவு குறைந்த எண்ணிக்கை பிரகாசமான அடர் சிவப்பு பச்சை மஞ்சள் நீலம் கட்டங்கள் கோடுகள் அச்சிட்ட ஜரிகை பட்டு கலவை சுடிதார் குர்தி லெஹங்கா', ' ') as ta
),
generated as (
  select n, w.en, w.ta,
         (select string_agg(w.en[1 + (k + floor(random() * 1000)::int) % cardinality(w.en)], ' ')
          from generate_series(1, 30) k where n > 0) as text_en,
         (select string_agg(w.ta[1 + (k + floor(random() * 1000)::int) % cardinality(w.ta)], ' ')
          from generate_series(1, 22) k where n > 0) as text_ta
  from generate_series(1, 500) n cross join words w
),
products as (
  insert into public.products (
    code, category_id, name_en, name_ta, description_en, description_ta,
    price, mrp, fabric, sizes, colours, care, available, active
  )
  select 'GEN-' || (10000 + n),
         (select id from public.categories order by id offset n % 6 limit 1),
         initcap(array_to_string((string_to_array(text_en, ' '))[1:5], ' ')),
         array_to_string((string_to_array(text_ta, ' '))[1:4], ' '),
         text_en, text_ta,
         499 + (n * 37) % 4500, 5999, 'Cotton blend',
         case when n % 6 = 0 then '{}'::text[] else array['S', 'M', 'L', 'XL'] end,
         array[initcap(en[1 + n % 60]), initcap(en[1 + (n * 7) % 60])],
         'Hand wash separately in cold water', n % 9 <> 0, true
  from generated
  returning id, code
),
images as (
  insert into public.images (file_name, hash, width, height)
  select lower(p.code) || '-' || k || '.jpg',
         encode(sha256(convert_to(p.code || '-' || k, 'UTF8')), 'hex'), 1200, 1600
  from products p cross join generate_series(1, 3) k
  returning id, file_name
)
insert into public.product_images (product_id, image_id, position)
select p.id, i.id, right(split_part(i.file_name, '.', 1), 1)::int - 1
from images i
join products p on lower(p.code) = left(i.file_name, 9);

update public.catalog_state set revision = gen_random_uuid() where id = 1;
