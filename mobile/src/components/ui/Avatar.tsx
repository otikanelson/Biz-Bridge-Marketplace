import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import { imageUrl, initials } from '@/lib/format';
import { Text } from './Text';

export function Avatar({ src, name, size = 40 }: { src?: string | null; name?: string; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  const uri = imageUrl(src);
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (uri && failed !== uri) {
    return <Image source={{ uri }} style={shape} contentFit="cover" onError={() => setFailed(uri)} accessible={false} />;
  }
  return (
    <View style={[shape, { backgroundColor: '#1f2937', alignItems: 'center', justifyContent: 'center' }]} accessible={false}>
      <Text allowFontScaling={false} weight="600" size={Math.round(size * 0.38)} color="onHeader">{initials(name)}</Text>
    </View>
  );
}
