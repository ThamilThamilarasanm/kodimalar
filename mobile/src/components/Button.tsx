import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { color, radius, size, space } from '../theme';
import { AppText } from './AppText';

type Props = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  icon?: ComponentProps<typeof Ionicons>['name'];
};

export function Button({ label, onPress, kind = 'primary', icon }: Props) {
  const tone = kind === 'primary' ? 'onPrimary' : 'primary';
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.button, kind === 'secondary' && styles.secondary, pressed && styles.pressed]}
    >
      {icon && <Ionicons name={icon} size={size.icon} color={color[tone]} />}
      <AppText variant="label" tone={tone} style={styles.label}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs,
    minHeight: size.button, paddingHorizontal: space.md, paddingVertical: space.xs,
    borderWidth: 1, borderColor: color.primary, borderRadius: radius.control, backgroundColor: color.primary,
  },
  secondary: { backgroundColor: color.surface },
  pressed: { opacity: 0.8 },
  label: { flexShrink: 1, textAlign: 'center' },
});
