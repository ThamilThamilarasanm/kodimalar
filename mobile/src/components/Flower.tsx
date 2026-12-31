import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { color, flowers, type FlowerColors } from '../theme';

const angles = [0, 72, 144, 216, 288];

/** One petal: a square with two opposite corners rounded. Marks a category next to its name. */
export function Petal({ fill, width, turn = 0 }: { fill: string; width: number; turn?: number }) {
  return (
    <View
      style={{
        width, height: width, backgroundColor: fill, transform: [{ rotate: `${turn}deg` }],
        borderTopLeftRadius: width * 0.8, borderBottomRightRadius: width * 0.8,
      }}
    />
  );
}

type Props = { flower: FlowerColors; width: number; style?: StyleProp<ViewStyle> };

/** Decoration only, so screen readers skip it. Drawn with plain views, which needs no new native package. */
export function Flower({ flower, width, style }: Props) {
  const petal = width * 0.33;
  const reach = width * 0.27; // from the middle of the flower to the middle of a petal
  const centre = width * 0.17;
  return (
    <View
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[styles.flower, { width, height: width }, style]}
    >
      {angles.map((angle) => {
        const radians = (angle * Math.PI) / 180;
        return (
          <View
            key={angle}
            style={[styles.part, {
              left: width / 2 + reach * Math.sin(radians) - petal / 2,
              top: width / 2 - reach * Math.cos(radians) - petal / 2,
            }]}
          >
            <Petal fill={flower.petal} width={petal} turn={angle - 45} />
          </View>
        );
      })}
      <View
        style={[styles.part, {
          left: (width - centre) / 2, top: (width - centre) / 2, width: centre, height: centre,
          // A yellow flower needs a darker middle to be seen.
          borderRadius: centre / 2, backgroundColor: flower === flowers.samandhi ? flower.deep : color.highlight,
        }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flower: { pointerEvents: 'none' },
  part: { position: 'absolute' },
});
