import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { color, flowers, radius, size, space } from '../theme';
import { AppText } from './AppText';

type Props = { text: string; icon: ComponentProps<typeof Ionicons>['name']; children?: ReactNode };

/** News that is not an error, such as being offline. Buttons go inside, below the text. */
export function Notice({ text, icon, children }: Props) {
  return (
    <View style={styles.notice}>
      <View style={styles.row}>
        <Ionicons name={icon} size={size.icon} color={flowers.samandhi.deep} />
        <AppText accessibilityRole="alert" style={styles.text}>{text}</AppText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: space.sm, padding: space.sm, borderWidth: 1, borderColor: flowers.samandhi.petal,
    borderRadius: radius.card, backgroundColor: color.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  text: { flex: 1 },
});
