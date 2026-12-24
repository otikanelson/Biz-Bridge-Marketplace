import { View } from 'react-native';

import { Text } from '@/components/ui/Text';

/** The website's wordmark: a mirrored red B, a white B, then the name. For dark backgrounds. */
export function Logo({ size = 24 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }} accessible accessibilityRole="image" accessibilityLabel="bizzbridge">
      <Text allowFontScaling={false} size={size} weight="800" color="brand" style={{ transform: [{ scaleX: -1 }] }}>B</Text>
      <Text allowFontScaling={false} size={size} weight="800" color="onHeader">B</Text>
      <Text allowFontScaling={false} size={Math.round(size * 0.68)} weight="600" color="brand" style={{ marginLeft: 6 }}>bizzbridge</Text>
    </View>
  );
}
