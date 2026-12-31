# Kodimalar design patterns

Version 1.0. The reusable parts of the app and admin page. The rules behind them are in [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md); complete pages are in [PAGE_DESIGNS.md](../docs/PAGE_DESIGNS.md).

**Before adding a new part,** check whether one below already does the job. All colours and sizes come from [tokens.json](tokens.json), never from a screen.

## 1. Which part do I need?

| I want to | Use | In the app |
|---|---|---|
| Start a page | Flower header | `FlowerHeader` |
| Let customers move between categories | Category rail | `CategoryRail` |
| Say which category something is in | Category tag | `CategoryTag` |
| Show a product in a list | Product card | `ProductCard` |
| State one fact, such as fabric or opening hours | Fact card | `FactCard` |
| Give news that is not an error | Notice | `Notice` |
| Explain an empty page | Message | `Message` |
| Offer the main action | Primary button, one per screen | `Button` |
| Ask for a size or colour | Option picker | `OptionPicker` |
| Decorate | Flower | `Flower` |

`flowerFor(categoryKey)` in `mobile/src/theme` gives the colours for a category. `flowerFor(null)` gives the brand's own.

## 2. Flower and petal

Five pointed petals around a Manjal centre, like the flower in the logo.

- Decoration only: hidden from screen readers and never tappable.
- At most three together, in different sizes, near an edge. Do not scatter them behind text or repeat them as wallpaper.
- Never put one on a product photo.
- A flower is not the logo. Do not use it in place of the mark.
- A single petal stands beside a category name. It never appears without the name.

The app draws flowers from plain views, so they cost no download and need no new native package.

## 3. Flower header

A page top in one Soft colour, ending in a scalloped edge like a saree border.

| | |
|---|---|
| **Contains** | Brand or mark, language switch, heading, and search where needed |
| **Colour** | The chosen category's Soft. On pages about the whole shop, the brand flower's Soft with three different flowers |
| **Heading** | Display size in the flower's Deep colour; Title size on phones narrower than 380 |
| **Large text** | Above 130% the heading uses the full width, so Tamil words are not split |

Do not put a primary button in it, and do not use two on one page.

## 4. Category rail

Round photos with the name below, in the same order as the catalog.

| State | Looks like |
|---|---|
| Normal | Ring in the category's Soft colour, name in Ink |
| Chosen | Ring in Deep, a tick, and the name in strong Deep |
| No photo | The category's flower on its Soft colour |
| All | The brand flower, never a photo |

- The photo is the category's newest product, so the rail stays fresh without extra work.
- It uses the small photo that the product list already downloads.
- Choosing a category changes the page top to its colour and name.

## 5. Category tag

A petal and the category name in Deep. **Plain** on product cards; **filled** with Soft on the product page. It is a label, not a button.

## 6. Product card

From top to bottom: photo, category tag, name, price.

- The photo fills the width. Nothing sits on it except "Sold out".
- The price is always Arakku. MRP is struck through in Muted ink.
- Do not add discount percentages, ratings, "trending" labels or hearts that do nothing.

## 7. Fact card

An icon on a coloured tile, a heading, and the text. Leave the card out when there is no text.

| Page | Tile colour |
|---|---|
| Product | The product's category flower for every card |
| About | A different flower for each fact |

## 8. Notice, error or message?

| Situation | Use | Example |
|---|---|---|
| Something to know; the page still works | **Notice** with a Samandhi border | You are offline. Showing the saved catalog. |
| Something failed, or a choice is missing | **Error text** in Error red with an icon and the next step | Choose a size |
| There is nothing to show | **Message** with three flowers and one button | No products match your search. |

Never use flower colours for an error, or red for decoration.

## 9. Actions

- One primary button per screen, always Arakku. A notice may add its own small one.
- On the product page the order button stays fixed at the bottom.
- Chosen sizes and colours are filled with Arakku, because they are part of ordering.
- The open tab has a filled icon on a Rose tint pill, plus an Arakku label.

## 10. Loading

Blocks with the shape of the real cards, each in a different Soft colour. Photos fade in over the category's Soft colour. No spinning flowers.

## 11. Admin page

Staff need speed, so the admin page uses less colour:

- a thin stripe of the six flowers at the top;
- the open page as an Arakku pill;
- success messages in Marikozhundhu Soft and Deep;
- no flower headers or illustrations.

## 12. Checklist for a new page

- [ ] One primary button, in Arakku.
- [ ] One flower colour, or a mix only on a page about the whole shop.
- [ ] Every coloured sign also has words, a tick or another shape.
- [ ] Photos are more colourful than everything around them.
- [ ] The most important content shows without scrolling at 360 x 740, in Tamil.
- [ ] Works with text at 200%.
- [ ] Empty, loading, offline and error states are designed.
- [ ] No new words without a Tamil version in [TAMIL_REVIEW.md](../docs/TAMIL_REVIEW.md).
