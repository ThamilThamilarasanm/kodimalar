# Kodimalar brand and design guidelines

Version 1.0. Open [brand-sheet.html](brand-sheet.html) in a browser for a visual overview. Exact values for developers are in [tokens.json](tokens.json).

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

**Customer:** women in Tamil Nadu buying for daily wear, work, festivals and family functions, mostly on their phones.

**Personality:** warm, graceful, honest, rooted. Not flashy, not formal, not discount-driven.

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
| **Rose tint** | `#F5E6EA` | Soft fills, image placeholders |
| **Ink** | `#2B1B20` | Main text |
| **Muted ink** | `#6B5A5F` | Secondary text, struck-through MRP |
| **Line** | `#E6DDD6` | Decorative borders and dividers |
| **Error** | `#B3261E` | Errors only |

**Balance:** about 70% Malli and white, 20% Arakku, 10% Kodi and Manjal together. Product photos should be the most colourful thing on screen.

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
| Caption | Mukta Malar 400 | 14 / 22 |

- Nothing smaller than 14. Line heights are generous so Tamil letters are not clipped.
- Do not use all capitals or added letter spacing; neither suits Tamil.
- Write prices as `₹1,499`, with Indian grouping (`₹1,25,000`), no decimals and no space.

## 5. Design standards

**Layout**
- Spacing scale: 4, 8, 12, 16, 24, 32, 48. Screen side margin 16, gap between cards 12.
- Corner radius: cards 12, buttons and inputs 10, chips fully rounded.
- Use a thin Line border on cards. Shadows only for the fixed order bar.
- Light theme only.

**Components**

| Component | Standard |
|---|---|
| Primary button | Arakku fill, white text, 52 high; one per screen |
| Secondary button | White fill, Arakku border and text, 52 high |
| WhatsApp button | Primary button style with a WhatsApp icon; do not use WhatsApp green as a brand colour |
| Category chip | At least 48 touch height; selected is Arakku with white text, otherwise white with a Line border |
| Product card | 3:4 photo, name up to 2 lines, price in Arakku, MRP struck through in Muted ink |
| Size option | At least 48 x 48; selected is Arakku with white text |
| Sold out | Photo at 50% opacity with a "Sold out" label in Ink; never colour alone |
| Missing photo | Rose tint with the colour mark in the centre |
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
