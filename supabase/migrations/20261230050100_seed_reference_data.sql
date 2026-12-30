-- Categories, and placeholder business details from brand/BRAND_GUIDELINES.md.
-- All Tamil text here still needs review by a fluent speaker.

insert into public.categories (key, name_en, name_ta, sort_order) values
  ('sarees',      'Sarees',        'புடவைகள்',           1),
  ('chudidhars',  'Chudidhars',    'சுடிதார்கள்',          2),
  ('kurtis-tops', 'Kurtis & Tops', 'குர்திகள் & டாப்ஸ்',   3),
  ('lehengas',    'Lehengas',      'லெஹங்காக்கள்',        4),
  ('blouses',     'Blouses',       'பிளவுஸ்கள்',          5),
  ('nightwear',   'Nightwear',     'இரவு உடைகள்',        6);

insert into public.business_settings (
  whatsapp_number, phone_number,
  hours_en, hours_ta,
  location_en, location_ta,
  delivery_en, delivery_ta,
  story_en, story_ta,
  order_template_en, order_template_ta,
  enquiry_template_en, enquiry_template_ta
) values (
  '910000000000', '+910000000000', -- deliberately not a working number
  'Monday to Saturday, 10 am to 7 pm',
  'திங்கள் முதல் சனி வரை, காலை 10 முதல் மாலை 7 வரை',
  'Tamil Nadu', 'தமிழ்நாடு',
  'We deliver across Tamil Nadu', 'தமிழ்நாடு முழுவதும் டெலிவரி செய்கிறோம்',
  'Kodimalar is a home-based clothing business in Tamil Nadu. We choose sarees, chudidhars and everyday wear for comfort, colour and lasting quality. Message us on WhatsApp and we will help you find the right piece.',
  'கொடிமலர் தமிழ்நாட்டில் வீட்டிலிருந்து நடத்தப்படும் ஆடை வணிகம். வசதி, நிறம், நீடித்த தரம் ஆகியவற்றைப் பார்த்து புடவைகள், சுடிதார்கள், அன்றாட உடைகளைத் தேர்வு செய்கிறோம். வாட்ஸ்அப்பில் எங்களைத் தொடர்பு கொள்ளுங்கள்; உங்களுக்கு ஏற்ற உடையைத் தேர்வு செய்ய உதவுகிறோம்.',
  E'Hello Kodimalar, I''d like to order:\n{name} ({code})\nSize: {size} | Colour: {colour}\nPrice: {price}\nIs it available?',
  E'வணக்கம் கொடிமலர், நான் ஆர்டர் செய்ய விரும்புவது:\n{name} ({code})\nஅளவு: {size} | நிறம்: {colour}\nவிலை: {price}\nஇது கிடைக்குமா?',
  E'Hello Kodimalar, when will this be available?\n{name} ({code})',
  E'வணக்கம் கொடிமலர், இது எப்போது கிடைக்கும்?\n{name} ({code})'
);
