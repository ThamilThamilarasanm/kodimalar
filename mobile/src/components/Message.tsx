import { StyleSheet, View } from 'react-native';
import { flowers, space } from '../theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { Flower } from './Flower';

/** Explains why there is nothing to see, with the next step when there is one. */
export function Message({ text, action }: { text: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.message}>
      <View style={styles.flowers}>
        <Flower flower={flowers.samandhi} width={48} />
        <Flower flower={flowers.thamarai} width={80} />
        <Flower flower={flowers.sanguPoo} width={48} />
      </View>
      <AppText style={styles.text}>{text}</AppText>
      {action && <Button kind="secondary" {...action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  message: { gap: space.md, paddingVertical: space.xl },
  flowers: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  text: { textAlign: 'center' },
});
