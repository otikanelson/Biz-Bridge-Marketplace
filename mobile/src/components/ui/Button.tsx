// The website's buttons: primary (amber, like a checkout button), dark, outline, danger, link.
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, type Colors } from '@/theme/tokens';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'dark' | 'outline' | 'danger' | 'link';
type Props = {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const look = (c: Colors): Record<ButtonVariant, { bg: string; pressed: string; border: string; text: keyof Colors }> => ({
  primary: { bg: c.primary, pressed: c.primaryPressed, border: c.primaryBorder, text: 'onPrimary' },
  dark: { bg: c.inverse, pressed: c.textMuted, border: c.inverse, text: 'onInverse' },
  outline: { bg: c.surface, pressed: c.surfaceAlt, border: c.borderStrong, text: 'text' },
  danger: { bg: c.surface, pressed: c.dangerBg, border: c.dangerBorder, text: 'danger' },
  link: { bg: 'transparent', pressed: 'transparent', border: 'transparent', text: 'link' },
});

export function Button({ title, onPress, variant = 'outline', size = 'md', icon: Icon, loading, disabled, style, accessibilityLabel }: Props) {
  const { colors } = useTheme();
  const v = look(colors)[variant];
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      hitSlop={size === 'sm' ? 6 : 0}
      style={({ pressed }) => [
        s.base,
        size === 'sm' ? s.sm : s.md,
        { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border },
        variant === 'link' && s.link,
        off && { opacity: 0.6 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={colors[v.text]} /> : Icon ? <Icon size={size === 'sm' ? 14 : 18} color={colors[v.text]} /> : null}
      <Text size={size === 'sm' ? 13 : 15} weight="600" color={v.text} numberOfLines={1} style={{ flexShrink: 1 }}>
        {title}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderRadius: radius.md },
  md: { minHeight: 46, paddingHorizontal: 16 },
  sm: { minHeight: 34, paddingHorizontal: 12 },
  link: { minHeight: 34, paddingHorizontal: 0 },
});
