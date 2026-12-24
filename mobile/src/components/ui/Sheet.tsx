// A panel that slides up from the bottom. The app's version of the website's dialogs.
import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { space, type Colors } from '@/theme/tokens';
import { Heading } from './Text';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** false when the content brings its own list */
  scroll?: boolean;
};

export function Sheet({ open, onClose, title, children, footer, scroll = true }: Props) {
  const s = useStyles(styles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.fill}>
        <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, space.md) }]} accessibilityViewIsModal>
          <View style={s.header}>
            <Heading size={18} style={{ flex: 1 }}>{title}</Heading>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
              <X size={22} color={colors.textMuted} />
            </Pressable>
          </View>
          {scroll ? (
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          ) : (
            children
          )}
          {footer ? <View style={s.footer}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    fill: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: c.overlay },
    sheet: {
      maxHeight: '88%', width: '100%', maxWidth: 640, alignSelf: 'center', backgroundColor: c.surface,
      borderTopLeftRadius: 16, borderTopRightRadius: 16,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderBottomWidth: 1, borderBottomColor: c.border },
    body: { padding: space.lg, gap: space.lg },
    footer: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: c.border },
  });
