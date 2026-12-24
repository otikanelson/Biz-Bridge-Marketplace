import { Tabs } from 'expo-router/js-tabs';
import { ClipboardList, House, LayoutDashboard, MessageCircle, Search, UserRound, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/AuthContext';
import { useUnread } from '@/hooks/queries';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

const icon = (Icon: LucideIcon) =>
  function TabIcon({ focused }: { focused: boolean }) {
    const { colors } = useTheme();
    return <Icon size={23} color={focused ? colors.brandText : colors.textSubtle} strokeWidth={focused ? 2.4 : 2} />;
  };

export default function TabsLayout() {
  const { colors } = useTheme();
  const { isArtisan } = useAuth();
  const unread = useUnread();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.brandText,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarLabelStyle: { fontFamily: fonts['600'], fontSize: 11 },
        tabBarStyle: { height: 60 + bottom, paddingTop: 4, paddingBottom: bottom + 4, backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarBadgeStyle: { backgroundColor: colors.brand, color: colors.onBrand, fontFamily: fonts['700'], fontSize: 10 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon(House) }} />
      <Tabs.Screen name="services" options={{ title: 'Services', tabBarIcon: icon(Search) }} />
      <Tabs.Screen name="dashboard" options={{ title: isArtisan ? 'Dashboard' : 'Orders', tabBarIcon: icon(isArtisan ? LayoutDashboard : ClipboardList) }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: icon(MessageCircle), tabBarBadge: unread?.messages || undefined }} />
      <Tabs.Screen name="profile" options={{ title: 'Account', tabBarIcon: icon(UserRound) }} />
    </Tabs>
  );
}
