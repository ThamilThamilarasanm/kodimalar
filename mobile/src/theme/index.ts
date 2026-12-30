// Turns the brand tokens into values the app can use. Change brand/tokens.json, never tokens.json here.
import type { TextStyle } from 'react-native';
import tokens from './tokens.json';

export const { color, space, radius, size } = tokens;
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
