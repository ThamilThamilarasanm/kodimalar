import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { flowers, space, type FlowerColors } from '../theme';
import { Flower } from './Flower';

const scallop = 24;

type Props = { flower: FlowerColors; mixed?: boolean; children: ReactNode };

/** Room a heading leaves on its right, so words stay off the flowers. */
export const flowerRoom = 80;

/** The coloured top of a page, ending in the scalloped edge of a saree border. "mixed" shows several flowers. */
export function FlowerHeader({ flower, mixed = false, children }: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const count = Math.ceil(width / scallop);
  const fill = { backgroundColor: flower.soft };
  return (
    <View style={styles.header}>
      <View style={[styles.block, fill, { paddingTop: insets.top + space.sm }]}>
        <View style={[styles.flowers, { top: insets.top + space.xxl }]}>
          <Flower flower={mixed ? flowers.thamarai : flower} width={104} style={styles.large} />
          <Flower flower={mixed ? flowers.samandhi : flower} width={44} style={styles.medium} />
          <Flower flower={mixed ? flowers.sanguPoo : flower} width={24} style={styles.small} />
        </View>
        {children}
      </View>
      <View style={styles.edge}>
        {Array.from({ length: count }, (_, index) => <View key={index} style={[styles.scallop, fill, { width: width / count }]} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { overflow: 'hidden' },
  block: { overflow: 'hidden', gap: space.sm, paddingHorizontal: space.md, paddingBottom: space.sm },
  flowers: { position: 'absolute', right: 0, width: 104, height: 104, pointerEvents: 'none' },
  large: { position: 'absolute', right: -40, top: 0 },
  medium: { position: 'absolute', right: 44, top: 60 },
  small: { position: 'absolute', right: 56, top: 8 },
  // One pixel up, so no line shows between the block and its edge.
  edge: { flexDirection: 'row', marginTop: -1 },
  scallop: { height: scallop / 2, borderBottomLeftRadius: scallop / 2, borderBottomRightRadius: scallop / 2 },
});
