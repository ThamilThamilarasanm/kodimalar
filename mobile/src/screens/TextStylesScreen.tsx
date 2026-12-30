// Shows every text style in both languages, to check on real phones that nothing is cut off.
import { View } from 'react-native';
import { AppText } from '../components/AppText';
import { color, space, textVariants } from '../theme';

const samples = ['Grace in every thread, gently', 'கொடிமலர் பட்டுப் புடவை ஸ்ரீ கூந்தல்', '₹1,499   ₹1,25,000'];

export function TextStylesScreen() {
  return (
    <View style={{ gap: space.lg }}>
      {textVariants.map((variant) => (
        <View key={variant} style={{ gap: space.xxs }}>
          <AppText variant="caption" tone="textMuted">{variant}</AppText>
          {samples.map((sample) => (
            <AppText key={sample} variant={variant} style={{ backgroundColor: color.tint }}>
              {sample}
            </AppText>
          ))}
        </View>
      ))}
    </View>
  );
}
