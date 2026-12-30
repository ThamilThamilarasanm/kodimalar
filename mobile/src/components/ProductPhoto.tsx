import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { photoUrl } from '../api/client';
import { color, productImageAspectRatio } from '../theme';

/** The brand mark shows while the photo loads, and stays when there is none. Viewed photos stay on the phone. */
export function ProductPhoto({ name, faded = false }: { name?: string; faded?: boolean }) {
  const [loaded, setLoaded] = useState<string>();
  return (
    <View style={styles.frame}>
      {(name === undefined || loaded !== name) && (
        <Image source={require('../../assets/logo/splash-mark.png')} style={styles.mark} contentFit="contain" />
      )}
      {name !== undefined && (
        <Image
          source={photoUrl(name)} cachePolicy="disk" contentFit="cover" transition={150}
          onLoad={() => setLoaded(name)} style={[StyleSheet.absoluteFill, faded && styles.faded]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%', aspectRatio: productImageAspectRatio, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', backgroundColor: color.tint,
  },
  mark: { width: '40%', aspectRatio: 1, opacity: 0.6 },
  faded: { opacity: 0.5 },
});
