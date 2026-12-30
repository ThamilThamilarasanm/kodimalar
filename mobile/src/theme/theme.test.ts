import { fontFiles, textStyles, textVariants } from '.';

test.each(textVariants)('%s uses a font we ship, without a separate weight', (variant) => {
  const style = textStyles[variant];
  expect(Object.keys(fontFiles)).toContain(style.fontFamily);
  expect(style.fontWeight).toBeUndefined();
  expect(style.fontSize).toBeGreaterThanOrEqual(14);
  // Tamil letters are taller than English ones.
  expect(style.lineHeight! / style.fontSize!).toBeGreaterThan(1.3);
});
