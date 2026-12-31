import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { photoUrl } from '../api/client';
import { flowerFor, productImageAspectRatio, type FlowerColors } from '../theme';

type Props = {
  name?: string;
  small?: string; // shown until the large photo is there, and offline if it was seen in the list
  faded?: boolean;
  flower?: FlowerColors; // the colour behind the photo while it loads
};

/** The brand mark shows while the photo loads, and stays when there is none. Viewed photos stay on the phone. */
export function ProductPhoto({ name, small, faded = false, flower = flowerFor(null) }: Props) {
  const [loaded, setLoaded] = useState<string>();
  return (
    <View style={[styles.frame, { backgroundColor: flower.soft }]}>
      {(name === undefined || loaded !== name) && (
        <Image source={require('../../assets/logo/splash-mark.png')} style={styles.mark} contentFit="contain" />
      )}
      {name !== undefined && (
        <Image
          source={photoUrl(name)} cachePolicy="disk" contentFit="cover" transition={150}
          placeholder={small === undefined ? undefined : photoUrl(small)} placeholderContentFit="cover"
          onLoad={() => setLoaded(name)} style={[StyleSheet.absoluteFill, faded && styles.faded]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%', aspectRatio: productImageAspectRatio, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  mark: { width: '40%', aspectRatio: 1, opacity: 0.6 },
  faded: { opacity: 0.5 },
});
