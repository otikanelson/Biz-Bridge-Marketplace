import { Star } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

type Props = { value?: number; count?: number; size?: number; onChange?: (n: number) => void };

/** A read-only rating, or an input when onChange is given. */
export function Stars({ value = 0, count, size = 16, onChange }: Props) {
  const { colors } = useTheme();
  const star = (n: number) => {
    const on = n <= Math.round(value);
    return <Star size={size} color={on ? colors.star : colors.borderStrong} fill={on ? colors.star : 'transparent'} />;
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: onChange ? 8 : 1 }} accessible={!onChange} accessibilityLabel={onChange ? undefined : `${value} out of 5 stars${count !== undefined ? `, ${count} reviews` : ''}`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <Pressable key={n} onPress={() => onChange(n)} hitSlop={6} accessibilityRole="radio" accessibilityState={{ checked: n === value }} accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}>
            {star(n)}
          </Pressable>
        ) : (
          <View key={n}>{star(n)}</View>
        ),
      )}
      {count !== undefined && <Text size={12} color="link" style={{ marginLeft: 4 }}>{count}</Text>}
    </View>
  );
}
