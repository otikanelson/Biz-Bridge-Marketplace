// Loading, empty and error states.
import type { LucideIcon } from 'lucide-react-native';
import { RotateCw, ServerCrash, WifiOff } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { ApiError } from '@/api/client';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import { Button } from './Button';
import { Text } from './Text';

export function Loading() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl }}>
      <ActivityIndicator size="large" color={colors.brand} accessibilityLabel="Loading" />
    </View>
  );
}

export function Skeleton({ width = '100%', height = 16, style }: { width?: DimensionValue; height?: DimensionValue; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const still = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!still) opacity.set(withRepeat(withTiming(0.45, { duration: 800 }), -1, true));
  }, [opacity, still]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[{ width, height, borderRadius: radius.sm, backgroundColor: colors.muted }, pulse, style]} />;
}

export function CardSkeletons({ rows = 3 }: { rows?: number }) {
  const s = useStyles(styles);
  return (
    <View style={{ gap: space.md }} accessibilityLabel="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={s.card}>
          <Skeleton width={80} height={80} />
          <View style={{ flex: 1, gap: space.sm }}>
            <Skeleton width="70%" />
            <Skeleton width="40%" height={12} />
            <Skeleton width="85%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function EmptyState({ icon: Icon, title, children, action }: { icon?: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  const { colors } = useTheme();
  const s = useStyles(styles);
  return (
    <View style={s.empty}>
      {Icon ? <Icon size={40} color={colors.placeholder} /> : null}
      <Text weight="600" size={16} center>{title}</Text>
      {children ? <Text size={14} color="textMuted" center>{children}</Text> : null}
      {action ? <View style={{ marginTop: space.md }}>{action}</View> : null}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const offline = error instanceof ApiError && error.isNetwork;
  return (
    <EmptyState
      icon={offline ? WifiOff : ServerCrash}
      title={offline ? 'Can’t reach bizzbridge right now' : 'That didn’t load'}
      action={onRetry ? <Button title="Try again" icon={RotateCw} onPress={onRetry} /> : null}
    >
      {offline ? 'Check your connection. The server may also be waking up, so give it a few seconds.' : (error as Error)?.message}
    </EmptyState>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    card: { flexDirection: 'row', gap: space.md, padding: space.lg, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: radius.md },
    empty: {
      alignItems: 'center', gap: space.sm, paddingVertical: 40, paddingHorizontal: space.xl, backgroundColor: c.surface,
      borderWidth: 1, borderStyle: 'dashed', borderColor: c.borderStrong, borderRadius: radius.md,
    },
  });
