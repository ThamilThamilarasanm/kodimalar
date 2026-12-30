import { StyleSheet, View } from 'react-native';
import { space } from '../theme';
import { AppText } from './AppText';
import { Button } from './Button';

/** Explains why there is nothing to see, with the next step when there is one. */
export function Message({ text, action }: { text: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.message}>
      <AppText style={styles.text}>{text}</AppText>
      {action && <Button kind="secondary" {...action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  message: { gap: space.md, paddingVertical: space.xl },
  text: { textAlign: 'center' },
});
