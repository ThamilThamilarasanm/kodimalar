import { StyleSheet, View } from 'react-native';
import { radius, space, type FlowerColors } from '../theme';
import { AppText } from './AppText';
import { Petal } from './Flower';

type Props = { name: string; flower: FlowerColors; filled?: boolean };

/** The category's name with its petal, so colour is never the only sign. */
export function CategoryTag({ name, flower, filled = false }: Props) {
  return (
    <View style={[styles.tag, filled && [styles.filled, { backgroundColor: flower.soft }]]}>
      <Petal fill={flower.petal} width={10} />
      <AppText variant="captionStrong" numberOfLines={1} style={[styles.name, { color: flower.deep }]}>{name}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  filled: { alignSelf: 'flex-start', paddingHorizontal: space.sm, paddingVertical: space.xxs, borderRadius: radius.pill },
  name: { flexShrink: 1 },
});
