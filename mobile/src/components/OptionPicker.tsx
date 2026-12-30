import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import { color, radius, size, space } from '../theme';
import { AppText } from './AppText';

type Props = {
  title: string;
  options: string[];
  chosen: string | undefined;
  onChoose: (option: string) => void;
  problem?: string; // shown when an order needs this choice first
};

export function OptionPicker({ title, options, chosen, onChoose, problem }: Props) {
  return (
    <View style={styles.picker}>
      <AppText variant="section" accessibilityRole="header">{title}</AppText>
      {problem && (
        <View style={styles.problem}>
          <Ionicons name="alert-circle-outline" size={size.icon} color={color.error} />
          <AppText tone="error" accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.text}>{problem}</AppText>
        </View>
      )}
      <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.options}>
        {options.map((option) => {
          const selected = option === chosen;
          return (
            <Pressable
              key={option} accessibilityRole="radio" accessibilityLabel={option} accessibilityState={{ checked: selected }}
              onPress={() => onChoose(option)} style={[styles.option, selected && styles.selected]}
            >
              <AppText variant="label" tone={selected ? 'onPrimary' : 'text'}>{option}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: space.xs },
  problem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  text: { flexShrink: 1 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  option: {
    alignItems: 'center', justifyContent: 'center', minWidth: size.touchMin, minHeight: size.touchMin,
    paddingHorizontal: space.md, borderWidth: 1, borderColor: color.textMuted, borderRadius: radius.control,
    backgroundColor: color.surface,
  },
  selected: { borderColor: color.primary, backgroundColor: color.primary },
});
