// const toast = useToast(); toast.success('Saved')
import { AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';

type Toast = { id: number; type: 'success' | 'error'; message: string };
const ToastContext = createContext<{ success: (m: string) => void; error: (m: string) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useStyles(styles);

  const show = useCallback((type: Toast['type'], message: string) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), type, message });
    AccessibilityInfo.announceForAccessibility(message);
    timer.current = setTimeout(() => setToast(null), type === 'error' ? 6000 : 3500);
  }, []);
  const api = useMemo(() => ({ success: (m: string) => show('success', m), error: (m: string) => show('error', m) }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast && (
        <View style={[s.wrap, { top: insets.top + space.sm }]} pointerEvents="box-none">
          <Animated.View key={toast.id} entering={FadeInUp.duration(200)} exiting={FadeOutUp.duration(150)}>
            <Pressable
              onPress={() => setToast(null)}
              accessibilityRole="alert"
              style={[s.toast, { borderColor: toast.type === 'error' ? colors.dangerBorder : colors.successBorder }]}
            >
              {toast.type === 'error' ? <AlertCircle size={20} color={colors.danger} /> : <CheckCircle2 size={20} color={colors.success} />}
              <Text size={14} style={{ flex: 1 }}>{toast.message}</Text>
            </Pressable>
          </Animated.View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

const styles = (c: Colors) =>
  StyleSheet.create({
    wrap: { position: 'absolute', left: space.lg, right: space.lg, zIndex: 100, maxWidth: 480, alignSelf: 'center' },
    toast: {
      flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderWidth: 1,
      borderRadius: radius.md, backgroundColor: c.surface, boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
    },
  });
