import { Text, type TextProps } from 'react-native';
import { color, textStyles, type TextVariant } from '../theme';

type Props = TextProps & { variant?: TextVariant; tone?: keyof typeof color };

/** All text in the app goes through here, so fonts, sizes and line heights stay consistent. */
export function AppText({ variant = 'body', tone = 'text', style, ...props }: Props) {
  return <Text {...props} style={[textStyles[variant], { color: color[tone] }, style]} />;
}
