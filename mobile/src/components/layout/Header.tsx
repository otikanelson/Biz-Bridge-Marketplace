// The black bars at the top: with the logo and search on tabs, with a back button elsewhere.
import { router, type Href } from 'expo-router';
import { Bell, ChevronLeft, Search } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Heading, Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useUnread } from '@/hooks/queries';
import { goBack, paths } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { StatusBanners } from './StatusBanners';
import { Logo } from './Logo';

export function HeaderButton({ onPress, label, children, badge }: { onPress: () => void; label: string; children: ReactNode; badge?: number }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={badge ? `${label}, ${badge} unread` : label} style={s.button}>
      {children}
      {badge ? (
        <View style={[s.badge, { backgroundColor: colors.brand }]}>
          <Text allowFontScaling={false} size={10} weight="700" color="onBrand">{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function TabHeader({ title, search }: { title?: string; search?: boolean }) {
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const unread = useUnread();
  const insets = useSafeAreaInsets();
  return (
    <>
      <View style={{ backgroundColor: colors.header, paddingTop: insets.top }}>
        <View style={s.bar}>
          <View style={{ flex: 1 }}>{title ? <Heading size={20} color="onHeader">{title}</Heading> : <Logo />}</View>
          {isAuthenticated ? (
            <HeaderButton onPress={() => router.push(paths.notifications)} label="Notifications" badge={unread?.notifications}>
              <Bell size={22} color={colors.onHeader} />
            </HeaderButton>
          ) : (
            <Pressable onPress={() => router.push(paths.login())} hitSlop={8} accessibilityRole="button">
              <Text size={14} weight="600" color="onHeader">Sign in</Text>
            </Pressable>
          )}
        </View>
        {search ? (
          <Pressable onPress={() => router.navigate('/services?focus=1' as Href)} accessibilityRole="search" accessibilityLabel="Search services" style={s.search}>
            <Text size={14} style={{ flex: 1, color: '#6b7280' }}>Search furniture, adire, beadwork…</Text>
            <View style={[s.searchIcon, { backgroundColor: colors.primary }]}><Search size={18} color={colors.onPrimary} /></View>
          </Pressable>
        ) : null}
      </View>
      <StatusBanners />
    </>
  );
}

export function StackHeader({ title, right }: { title: string; right?: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <>
      <View style={{ backgroundColor: colors.header, paddingTop: insets.top }}>
        <View style={s.bar}>
          <HeaderButton onPress={goBack} label="Back"><ChevronLeft size={26} color={colors.onHeader} /></HeaderButton>
          <Heading size={17} color="onHeader" numberOfLines={1} style={{ flex: 1 }}>{title}</Heading>
          {right}
        </View>
      </View>
      <StatusBanners />
    </>
  );
}

const s = StyleSheet.create({
  bar: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg },
  button: { minWidth: 30, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 0, right: -4, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', height: 44, marginHorizontal: space.lg, marginBottom: space.md, paddingLeft: space.md, borderRadius: radius.md, backgroundColor: '#ffffff', overflow: 'hidden' },
  searchIcon: { width: 46, height: 44, alignItems: 'center', justifyContent: 'center' },
});
