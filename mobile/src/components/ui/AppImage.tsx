import { Image, type ImageProps } from 'expo-image';
import { ImageIcon } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';

import { imageUrl } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';

type Props = Omit<ImageProps, 'source' | 'style'> & { src?: string | null; style?: StyleProp<ImageStyle>; iconSize?: number };

/** A cached photo with a neutral placeholder when it is missing or won't load. */
export function AppImage({ src, style, iconSize = 28, ...props }: Props) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState<string | null>(null);
  const uri = imageUrl(src);
  return (
    <View style={[{ backgroundColor: colors.muted, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      <ImageIcon size={iconSize} color={colors.placeholder} />
      {uri && failed !== uri ? (
        <Image source={{ uri }} contentFit="cover" transition={150} onError={() => setFailed(uri)} style={StyleSheet.absoluteFill} {...props} />
      ) : null}
    </View>
  );
}
