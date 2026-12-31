# Kodimalar brand and design guidelines

Version 2.0. Open [brand-sheet.html](brand-sheet.html) in a browser for a visual overview.

| Document | Decides |
|---|---|
| This file | Brand, colour, type and design standards |
| [DESIGN_PATTERNS.md](DESIGN_PATTERNS.md) | Reusable parts, and when to use each |
| [PAGE_DESIGNS.md](../docs/PAGE_DESIGNS.md) | How the parts make up each page, with pictures |
| [tokens.json](tokens.json) | Exact values for developers |

**New in 2.0:** a younger customer, and a flower with its own colours for each category. The name, logo, fonts, Arakku and voice are unchanged.

## 1. Brand

| | |
|---|---|
| **Name** | Kodimalar |
| **Tamil** | கொடிமலர் |
| **Say it** | KO-di-ma-lar |
| **Meaning** | "Flower on the vine", a motif also woven into saree borders |
| **Tagline** | Grace in every thread |
| **Tamil tagline** | இழைதோறும் அழகு |
| **Promise** | Clothes that feel like you, chosen with care and sold by a person you can talk to |

**Customer:** Gen Z women in Tamil Nadu, about 18 to 29, buying for college, work, festivals and family functions, almost always on their phones. Their mothers and sisters shop here too, so nothing may depend on knowing app conventions.

**Personality:** warm, graceful, honest, rooted, and playful. Colourful like a flower market, not loud like a sale. Not formal, not discount-driven.

**What we believe about this customer.** These are design assumptions, not research. Check them with at least five customers before launch.

| We assume she | So the design |
|---|---|
| Decides from photos, in seconds | Puts photos first, including in the category list |
| Is proud of Tamil culture and wants it to look current | Uses real local flowers and saree borders, drawn simply |
| Switches between Tamil and English | Works equally well in both, with the switch always at the top |
| Distrusts fake offers | Has no countdowns, flashing badges or "only 2 left" |
| Often has a small phone and limited data | Shows prices without scrolling at 360 px wide, and draws decoration without downloads |

Write the name as **Kodimalar**: one word, capital K only. Never "KodiMalar" or "Kodi Malar".

## 2. Logo

The mark is a flowering vine that forms the letter **K**. The vine also reads as a thread.

| File in `logo/` | Use for |
|---|---|
| `logo-horizontal.svg` | Default: website, bills, app header |
| `logo-stacked.svg` | Square or tall spaces: labels, shopping bags |
| `logo-horizontal-reversed.svg` | On Arakku or dark backgrounds |
| `mark-colour.svg`, `mark-reversed.svg` | Where the name already appears nearby |
| `mark-mono.svg` | Single-colour printing, stamps |
| `app-icon.png` | Android app icon, WhatsApp and Instagram profile photo |
| `adaptive-foreground.png`, `adaptive-monochrome.png` | Android adaptive and themed icons, on an Arakku background |
| `splash-mark.png` | Splash screen, on a Malli background |

**Rules**
- Keep clear space around the logo equal to the width of the flower.
- Minimum size: horizontal logo 120 px or 30 mm wide; mark 24 px or 8 mm.
- Do not stretch, rotate, recolour, outline or add shadows.
- Do not place the logo on a busy photo. Use a solid colour behind it.

## 3. Colour

| Name | Hex | Role |
|---|---|---|
| **Arakku** (deep lac red) | `#7A1E3A` | Main brand colour, primary buttons, prices, selected items |
| **Kodi** (vine green) | `#2F5D50` | Secondary accents, available and success states |
| **Manjal** (turmeric) | `#E3A72F` | Small highlights only |
| **Malli** (jasmine white) | `#FBF8F3` | Page background |
| **Surface** | `#FFFFFF` | Cards and inputs |
| **Rose tint** | `#F5E6EA` | Behind the open tab's icon, sample text |
| **Ink** | `#2B1B20` | Main text |
| **Muted ink** | `#6B5A5F` | Secondary text, struck-through MRP |
| **Line** | `#E6DDD6` | Decorative borders and dividers |
| **Error** | `#B3261E` | Errors only |

### Category flowers

Kodimalar means "flower on the vine". Each category has a flower that women in Tamil Nadu wear in their hair or string into garlands, so colour tells customers where they are.

| Category | Flower | Petal | Soft | Deep |
|---|---|---|---|---|
| Sarees | **Thamarai** தாமரை, lotus | `#E5397F` | `#FFD3E3` | `#A3124F` |
| Chudidhars | **Sangu poo** சங்குப்பூ, butterfly pea | `#4457D6` | `#DAE0FF` | `#2C3BA0` |
| Kurtis & Tops | **Samandhi** சாமந்தி, chrysanthemum | `#F7B500` | `#FFE9A8` | `#6E4A00` |
| Lehengas | **Kanakambaram** கனகாம்பரம், firecracker flower | `#F26B3A` | `#FFD9C7` | `#96330A` |
| Blouses | **Marikozhundhu** மரிக்கொழுந்து, scented garland leaf | `#2FA36B` | `#CDF0DB` | `#155C39` |
| Nightwear | **December poo** டிசம்பர் பூ, violet winter flower | `#8A56D0` | `#E8DAFB` | `#5D2F9E` |
| All, and any new category | **Kodimalar**, the flower in our logo | `#7A1E3A` | `#FBDDE6` | `#7A1E3A` |

The Tamil flower names appear only in these documents and still need review by a fluent speaker.

| Shade | Use for | Never for |
|---|---|---|
| **Petal** | Flower and petal shapes | Text, or anything a customer must see to use the app |
| **Soft** | Large fills: page tops, icon tiles, photo placeholders | Buttons |
| **Deep** | Text and icons on Soft, white or Malli | Large fills |

**The rule to remember: Arakku acts, flowers guide.** Buttons, prices, chosen sizes and the open tab are always Arakku. Flower colours only show the category, or decorate. A pink button would break this rule.

- On a category or product page, use only that category's flower. Mix flowers only on pages about the whole shop: All, About, empty and update pages.
- Always show the category's name with its colour.
- For a new category, add a flower to `tokens.json`. Until then it uses the brand flower.

**Balance:** about 60% Malli and white, 20% flower colours, 15% Arakku, 5% Kodi and Manjal. Below the page top, product photos must stay the most colourful thing on screen.

**Checked contrast** (normal text needs at least 4.5:1)

| Combination | Ratio |
|---|---|
| Ink on Malli | 15.5 |
| White on Arakku | 10.1 |
| Arakku on Malli | 9.6 |
| Ink on Manjal | 7.7 |
| White on Kodi | 7.5 |
| Error on Malli | 6.2 |
| Muted ink on Malli | 6.1 |
| Manjal on Malli | **2.0: never use for text or essential icons** |
| Each flower's Deep on its own Soft | 5.7 to 8.0 |
| Each flower's Deep on Malli | 7.1 to 9.6 |
| Arakku on any Soft | 7.6 to 8.4 |
| Muted ink on any Soft | 4.8 to 5.4 |

The app's tests check the flower colours, so an unreadable change fails.

## 4. Typography

| Font | Use | Weight |
|---|---|---|
| **Arima** | Brand name, screen titles, product name on the details screen | 600 |
| **Mukta Malar** | Everything else, including prices | 400, 600, 700 |

Both fonts cover English, Tamil and the ₹ sign, and are free under the SIL Open Font License. Files and licences are in `fonts/`.

| Style | Font | Size / line height |
|---|---|---|
| Display | Arima 600 | 28 / 38 |
| Title | Arima 600 | 22 / 32 |
| Section heading | Mukta Malar 700 | 18 / 28 |
| Body | Mukta Malar 400 | 16 / 26 |
| Label and button | Mukta Malar 600 | 16 / 24 |
| Price | Mukta Malar 700 | 18 / 26 |
| Large price, on the details screen | Mukta Malar 700 | 24 / 34 |
| Caption | Mukta Malar 400 | 14 / 22 |
| Strong caption, for category names | Mukta Malar 600 | 14 / 22 |

- Nothing smaller than 14. Line heights are generous so Tamil letters are not clipped.
- Do not use all capitals or added letter spacing; neither suits Tamil.
- Write prices as `₹1,499`, with Indian grouping (`₹1,25,000`), no decimals and no space.

## 5. Design standards

**Layout**
- Spacing scale: 4, 8, 12, 16, 24, 32, 48. Screen side margin 16, gap between cards 12.
- Corner radius: cards 16, buttons and inputs 14, tags fully rounded.
- Use a thin Line border on cards. Shadows only for the fixed order bar.
- Light theme only.
- Every page starts with a coloured top that ends in a scalloped edge, like a saree border. The product page is the exception: its photo comes first, below a bar in the category's Soft colour.

**Components.** [DESIGN_PATTERNS.md](DESIGN_PATTERNS.md) explains how to use the newer ones.

| Component | Standard |
|---|---|
| Primary button | Arakku fill, white text, 52 high; one per screen |
| Secondary button | White fill, Arakku border and text, 52 high |
| WhatsApp button | Primary button style with a WhatsApp icon; do not use WhatsApp green as a brand colour |
| Category rail | Round 64 photo with the name below; the chosen one has a Deep ring, a tick and a strong name |
| Category tag | A petal and the category name in Deep |
| Product card | 3:4 photo, category tag, name up to 2 lines, price in Arakku, MRP struck through in Muted ink |
| Size option | At least 48 x 48; selected is Arakku with white text |
| Sold out | Photo at 50% opacity with a "Sold out" label in Ink; never colour alone |
| Fact card | White card with an icon on a 48 tile in a Soft colour |
| Notice | White card with a Samandhi border and an icon, for news that is not an error |
| Missing photo | The category's Soft colour with the colour mark in the centre |
| Error message | Error text with an icon and a clear next step |

**Icons:** simple rounded outlines, 24 px, one icon family throughout.

**Motion:** 150-250 ms, gentle fades and slides, respecting the phone's reduced-motion setting.

**Accessibility:** touch targets at least 48 x 48, screen reader labels on icon buttons, layouts that work at 200% font size, and never colour alone to show meaning.

## 6. Photography

- Portrait 3:4, at least 1200 x 1600 px, saved as JPG.
- Soft daylight on a plain cream, white or light grey background.
- Show the true fabric colour. No beauty filters or heavy editing.
- **Main photo:** the full garment. **Then:** fabric close-up, border or neckline, back view. For sarees, add the pallu and blouse piece.
- No text, prices or logos on photos.
- Photograph nightwear on a hanger, mannequin or flat surface.
- Get written permission from anyone who appears in a photo.
- File names use the product code: `SAR-001-1.jpg`, `SAR-001-2.jpg`.

## 7. Voice

Speak like a helpful friend at a good shop: short, warm and specific.

| Say | Avoid |
|---|---|
| Soft cotton saree, easy to drape for a full workday. | Must-have luxury saree for the modern diva! |
| This one is sold out. Ask us when it will be back. | Out of stock. |
| We couldn't load the catalog. Check your connection and try again. | Error 503 |

- State fabric and size facts plainly. Never say "pure silk" or "handloom" unless it is true.
- No false urgency or invented discounts. MRP must be genuine.
- Write Tamil naturally for Tamil readers instead of translating word for word.

**WhatsApp order message**

```text
Hello Kodimalar, I'd like to order:
{name} ({code})
Size: {size} | Colour: {colour}
Price: {price}
Is it available?
```

Leave out the size or colour when the product has none.

## 8. Placeholder business details

Replace all of these before launch.

| Detail | Placeholder |
|---|---|
| WhatsApp and phone | `+91 00000 00000`, deliberately not a working number so test messages cannot reach a stranger |
| Delivery area | All of Tamil Nadu |
| Hours | Monday to Saturday, 10 am to 7 pm |
| Story | Kodimalar is a home-based clothing business in Tamil Nadu. We choose sarees, chudidhars and everyday wear for comfort, colour and lasting quality. Message us on WhatsApp and we will help you find the right piece. |

## 9. Before launch

- [ ] Search the Indian trademark register for the name in class 25 (clothing) and class 35 (retail), and get professional advice before spending on labels or signage.
- [ ] Check that the domain, Instagram and Facebook names are available.
- [ ] Have a fluent Tamil speaker approve the Tamil name, tagline and app text.
- [ ] Replace all placeholder details.
