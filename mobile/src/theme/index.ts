// Turns the brand tokens into values the app can use. Change brand/tokens.json, never tokens.json here.
import type { TextStyle } from 'react-native';
import tokens from './tokens.json';

export const { color, space, radius, size } = tokens;

/** petal: shapes only, never text. soft: large fills. deep: text and icons on soft, white or the page. */
export type FlowerColors = { petal: string; soft: string; deep: string };
export type FlowerName = keyof typeof tokens.flower;
export const flowers: Record<FlowerName, FlowerColors> = tokens.flower;

/** Each category has its own flower. "All", and a category added later, get the brand's own. */
export const flowerFor = (categoryKey: string | null): FlowerColors => {
  const names: Partial<Record<string, string>> = tokens.categoryFlower;
  return flowers[(names[categoryKey ?? ''] ?? 'kodimalar') as FlowerName];
};

export const productImageAspectRatio = tokens.productImageAspectRatio;

/** One family per file. Android then never has to guess or fake a weight. */
export const fontFiles = {
  'Arima-600': require('../../assets/fonts/Arima-600.ttf'),
  'MuktaMalar-400': require('../../assets/fonts/MuktaMalar-400.ttf'),
  'MuktaMalar-600': require('../../assets/fonts/MuktaMalar-600.ttf'),
  'MuktaMalar-700': require('../../assets/fonts/MuktaMalar-700.ttf'),
};

export type TextVariant = keyof typeof tokens.type;

const textStyle = (variant: TextVariant): TextStyle => {
  const { font, weight, size: fontSize, lineHeight } = tokens.type[variant];
  const family = tokens.font[font as keyof typeof tokens.font].replace(' ', '');
  // No fontWeight here: the family name already chooses the weight.
  return { fontFamily: `${family}-${weight}`, fontSize, lineHeight };
};

export const textVariants = Object.keys(tokens.type) as TextVariant[];
export const textStyles = Object.fromEntries(
  textVariants.map((variant) => [variant, textStyle(variant)]),
) as Record<TextVariant, TextStyle>;
