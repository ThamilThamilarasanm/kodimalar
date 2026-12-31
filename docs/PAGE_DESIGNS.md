# Page designs

How each page uses the [design patterns](../brand/DESIGN_PATTERNS.md) and [brand guidelines](../brand/BRAND_GUIDELINES.md).

The pictures show the real app code in a web browser with the sample catalog. Android draws text and the status bar slightly differently, so the final check is on a phone (task 4.10 of the [plan](IMPLEMENTATION_PLAN.md)).

## 1. Shop

**Goal:** see something she likes within seconds, and find the right category in one tap.

![Before, All, Kurtis & Tops, and Tamil on a small phone](page-designs/shop.webp)

*Before · All · a chosen category · Tamil at 360 x 740*

| Part | Design | Why |
|---|---|---|
| Top | Flower header with the tagline; the category name once one is chosen | Colour and heading both say where she is |
| Search | White, inside the header | Stands out from the colour |
| Categories | Category rail with photos | The photo explains the category, even if the word is new to her |
| Products | Two columns of product cards | Same size photos as before, so they stay the main thing |

The header and rail are taller than the old search box and chips. The first row of prices still shows without scrolling on a 360 x 740 phone.

### Other states

![Loading, offline, update ready, and no results](page-designs/shop-states.webp)

*Loading · offline · an update is ready · no search results*

## 2. Product

**Goal:** be sure about the piece, choose, and order on WhatsApp.

![Before, new top, whole page, and sold out](page-designs/product.webp)

*Before · first view · whole page after tapping Order too early · sold out*

| Part | Design | Why |
|---|---|---|
| Bar | The category's Soft colour | Continues from the shop page |
| Photo | Full width, with only the photo count on it | The true colour of the fabric matters most |
| Heading | Filled category tag with the code beside it, then the name | Saves a line, so the price still shows below the photo |
| Price | Large, Arakku, with MRP beside it | The second question after "do I like it?" |
| Size and colour | Arakku when chosen; error text when missing | Unchanged: it is part of ordering |
| Description, fabric, care | Fact cards in the category's colour | Easier to scan than paragraphs |
| Order | Fixed primary button | Unchanged |

## 3. About us

**Goal:** trust that a real person runs the shop, and reach her.

![Before, after, and Tamil](page-designs/about.webp)

*Before · after · Tamil at 360 wide*

| Part | Design | Why |
|---|---|---|
| Top | Flower header with mixed flowers, the mark, name and tagline | This page is about the whole shop |
| Story | Plain text | A personal note, not an advertisement |
| Hours, location, delivery | Fact cards, one flower each | Each answer can be found at a glance |
| Contact | WhatsApp first, then call | Unchanged |

## 4. Update the app

**Goal:** update, or still reach the shop.

![Update page, and no connection on first start](page-designs/update.webp)

*This version no longer works · no connection on the first start*

The same header as About us, one primary button, then the two ways to contact the shop.

## 5. Admin page

**Goal:** quick, calm daily work.

![Admin sign-in and products on a phone, and products on a computer](page-designs/admin.webp)

*Sign in · products on a phone · products on a computer, after marking one sold out*

Only the flower stripe, the open-page pill, rounder corners and the green success message are new. Layouts and wording are unchanged.

## Not included

| Idea | Why not now |
|---|---|
| Colour dots beside colour names | Colours are typed freely in the catalog ("Teal", "Mustard"). A guessed dot could show the wrong fabric colour |
| Wishlist and sharing | New features, not a new look |
| Dark theme | The brand is light only, and fabric colours are harder to judge on dark |
| New icon or splash screen | The logo is unchanged; a change also needs a new Play Store build |
