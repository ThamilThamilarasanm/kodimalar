import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { color, radius, size, space, type FlowerColors } from '../theme';
import { AppText } from './AppText';

type Props = { title: string; text: string; icon: ComponentProps<typeof Ionicons>['name']; flower: FlowerColors };

/** One fact with a coloured icon, such as the fabric or the opening hours. */
export function FactCard({ title, text, icon, flower }: Props) {
  return (
    <View style={styles.card}>
      <View style={[styles.icon, { backgroundColor: flower.soft }]}>
        <Ionicons name={icon} size={size.icon} color={flower.deep} />
      </View>
      <View style={styles.words}>
        <AppText variant="section" accessibilityRole="header">{title}</AppText>
        <AppText>{text}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', gap: space.sm, padding: space.sm, borderWidth: 1, borderColor: color.line,
    borderRadius: radius.card, backgroundColor: color.surface,
  },
  icon: {
    width: size.iconTile, height: size.iconTile, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.control,
  },
  words: { flex: 1 },
});
