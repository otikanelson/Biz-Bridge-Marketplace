// Thin strips under the header: offline, shared demo account, unverified email.
import { useNetworkState } from 'expo-network';
import { router, usePathname } from 'expo-router';
import { Info, MailCheck, WifiOff, X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { paths } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { space, type Colors } from '@/theme/tokens';

let hiddenThisSession = { demo: false, verify: false };

function Strip({ tone, icon, children, onHide }: { tone: 'info' | 'warning'; icon: ReactNode; children: ReactNode; onHide?: () => void }) {
  const { colors } = useTheme();
  const [bg, border] = tone === 'info' ? [colors.infoBg, colors.infoBorder] : [colors.warningBg, colors.warningBorder];
  return (
    <View style={[s.strip, { backgroundColor: bg, borderBottomColor: border }]}>
      {icon}
      <View style={{ flex: 1 }}>{children}</View>
      {onHide ? (
        <Pressable onPress={onHide} hitSlop={12} accessibilityRole="button" accessibilityLabel="Hide"><X size={16} color={colors.textSubtle} /></Pressable>
      ) : null}
    </View>
  );
}
const Action = ({ title, onPress, color }: { title: string; onPress: () => void; color: keyof Colors }) => (
  <Text size={13} weight="700" color={color} onPress={onPress} accessibilityRole="link">{title}</Text>
);

export function StatusBanners() {
  const { isDemo, needsVerification, logout } = useAuth();
  const { colors } = useTheme();
  const network = useNetworkState();
  const path = usePathname();
  const [, rerender] = useState(0);
  const hide = (key: keyof typeof hiddenThisSession) => {
    hiddenThisSession = { ...hiddenThisSession, [key]: true };
    rerender((n) => n + 1);
  };

  if (network.isConnected === false) {
    return <Strip tone="warning" icon={<WifiOff size={16} color={colors.warning} />}><Text size={13} color="warning">You’re offline. Showing what was saved last time.</Text></Strip>;
  }
  if (isDemo && !hiddenThisSession.demo) {
    return (
      <Strip tone="info" icon={<Info size={16} color={colors.info} />} onHide={() => hide('demo')}>
        <Text size={13} color="info">
          Shared demo account. It resets daily.{' '}
          <Action title="Create your own" color="info" onPress={async () => { await logout(); router.push(paths.signup()); }} />
        </Text>
      </Strip>
    );
  }
  if (needsVerification && !hiddenThisSession.verify && path !== '/verify-email') {
    return (
      <Strip tone="warning" icon={<MailCheck size={16} color={colors.warning} />} onHide={() => hide('verify')}>
        <Text size={13} color="warning">
          Verify your email to send or accept requests.{' '}
          <Action title="Verify now" color="warning" onPress={() => router.push(paths.verifyEmail(path))} />
        </Text>
      </Strip>
    );
  }
  return null;
}

const s = StyleSheet.create({
  strip: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: 9, borderBottomWidth: 1 },
});
