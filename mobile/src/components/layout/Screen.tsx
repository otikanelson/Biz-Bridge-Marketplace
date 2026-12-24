import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRefresh } from '@/hooks/useRefresh';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

type Props = {
  header?: ReactNode;
  children: ReactNode;
  /** A bar that stays at the bottom, above the keyboard */
  footer?: ReactNode;
  onRefresh?: () => Promise<unknown>;
  /** false when the content scrolls by itself */
  scroll?: boolean;
  /** Tabs already sit above the phone's bottom edge */
  inTabs?: boolean;
};

/** Page frame: header, padded scrolling content (max width on tablets), optional sticky footer. */
export function Screen({ header, children, footer, onRefresh, scroll = true, inTabs }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = inTabs ? 0 : insets.bottom;
  const { refreshing, onRefresh: refresh } = useRefresh(onRefresh ?? (async () => {}));
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {header}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {scroll ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={[s.content, { paddingBottom: space.xl + (footer ? 0 : bottom) }]}
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} colors={[colors.brand]} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
        {footer ? (
          <View style={[s.footer, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: Math.max(bottom, space.md) }]}>
            <View style={s.footerRow}>{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  content: { padding: space.lg, gap: space.lg, width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { borderTopWidth: 1, paddingTop: space.md, paddingHorizontal: space.lg },
  footerRow: { flexDirection: 'row', gap: space.sm, width: '100%', maxWidth: 688, alignSelf: 'center' },
});
