import { Heart } from 'lucide-react-native';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import type { FavouriteTarget } from '@/api/social';
import { useToast } from '@/context/ToastContext';
import { useFavouriteIds, useToggleFavourite } from '@/hooks/queries';
import { useRequireLogin } from '@/hooks/useRequireLogin';
import { useTheme } from '@/theme/ThemeProvider';

export function FavouriteButton({ target, size = 20, color, style }: { target: FavouriteTarget; size?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const toast = useToast();
  const ids = useFavouriteIds();
  const toggle = useToggleFavourite();
  const requireLogin = useRequireLogin();
  const saved = 'serviceId' in target ? !!ids?.serviceIds.includes(target.serviceId) : !!ids?.artisanIds.includes(target.artisanId);
  return (
    <Pressable
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Remove from saved' : 'Save'}
      accessibilityState={{ selected: saved }}
      onPress={() => requireLogin() && toggle.mutate({ target, saved }, { onError: (e) => toast.error(e.message) })}
      style={style}
    >
      <Heart size={size} color={saved ? colors.brand : (color ?? colors.textMuted)} fill={saved ? colors.brand : 'transparent'} />
    </Pressable>
  );
}
