import { color, flowerFor, flowers, fontFiles, textStyles, textVariants, type FlowerName } from '.';
import tokens from './tokens.json';

test.each(textVariants)('%s uses a font we ship, without a separate weight', (variant) => {
  const style = textStyles[variant];
  expect(Object.keys(fontFiles)).toContain(style.fontFamily);
  expect(style.fontWeight).toBeUndefined();
  expect(style.fontSize).toBeGreaterThanOrEqual(14);
  // Tamil letters are taller than English ones.
  expect(style.lineHeight! / style.fontSize!).toBeGreaterThan(1.3);
});

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [dark, bright] = [light(a), light(b)].sort((x, y) => x - y);
  return (bright + 0.05) / (dark + 0.05);
};

test.each(Object.keys(flowers) as FlowerName[])('text is readable in the %s colours', (name) => {
  const { soft, deep } = flowers[name];
  for (const background of [soft, color.background, color.surface]) {
    expect(contrast(deep, background)).toBeGreaterThanOrEqual(4.5);
  }
  for (const text of [color.text, color.textMuted, color.primary, color.error]) {
    expect(contrast(text, soft)).toBeGreaterThanOrEqual(4.5);
  }
});

test('every category has a flower of its own, and an unknown one gets the brand flower', () => {
  const used = Object.values(tokens.categoryFlower);
  for (const name of used) expect(Object.keys(flowers)).toContain(name);
  expect(new Set(used).size).toBe(used.length);
  expect(flowerFor('sarees')).toBe(flowers.thamarai);
  expect(flowerFor(null)).toBe(flowers.kodimalar);
  expect(flowerFor('added-later')).toBe(flowers.kodimalar);
});
