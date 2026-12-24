// "Account": your details and everything that isn't an order.
import { router } from 'expo-router';
import { Bell, Heart, Info, LayoutGrid, LogOut, MailCheck, MapPin, Settings, Star, Store, UserPen } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Gate } from '@/components/layout/Gate';
import { TabHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/ui/Avatar';
import { Badge, Card, Row, RowGroup } from '@/components/ui/Card';
import { Heading, Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useUnread } from '@/hooks/queries';
import { confirm } from '@/lib/confirm';
import { monthYear } from '@/lib/format';
import { paths } from '@/lib/nav';
import { space } from '@/theme/tokens';

function Account() {
  const { user, displayName, isArtisan, isDemo, needsVerification, logout, refreshUser } = useAuth();
  const unread = useUnread();
  const [leaving, setLeaving] = useState(false);
  if (!user) return null;
  const go = (href: Parameters<typeof router.push>[0]) => () => router.push(href);
  const signOut = async () => {
    if (!(await confirm('Sign out?', 'You can sign back in any time.', 'Sign out'))) return;
    setLeaving(true);
    await logout();
  };
  const lga = isArtisan ? user.location?.lga : user.customerLocation?.lga;
  return (
    <Screen header={<TabHeader title="Account" />} onRefresh={refreshUser} inTabs>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Avatar src={user.profileImage} name={displayName} size={64} />
        <View style={{ flex: 1, gap: 2 }}>
          <Heading size={18}>{displayName}</Heading>
          <Text size={13} color="textMuted" numberOfLines={1}>{user.email}</Text>
          <Text size={13} color="textSubtle">{[lga, `Since ${monthYear(user.createdAt)}`].filter(Boolean).join(' · ')}</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
            <Badge label={isArtisan ? 'Artisan' : 'Customer'} />
            {isDemo ? <Badge label="Demo account" tone="sky" /> : needsVerification ? <Badge label="Email not verified" tone="amber" /> : <Badge label="Email verified" tone="green" />}
          </View>
        </View>
      </Card>
      <RowGroup>
        {needsVerification && <Row icon={MailCheck} title="Verify your email" subtitle="Needed to send or accept requests" onPress={go(paths.verifyEmail('/profile'))} />}
        <Row icon={UserPen} title="Edit profile" subtitle={isDemo ? 'Read-only on the demo account' : undefined} onPress={isDemo ? undefined : go(paths.editProfile)} />
        {isArtisan ? (
          <>
            <Row icon={Store} title="View your shop" subtitle="What customers see" onPress={go(paths.profile(user._id))} />
            <Row icon={LayoutGrid} title="Your services" onPress={go(paths.manageServices)} />
            <Row icon={Star} title="Your reviews" onPress={go(paths.artisanReviews(user._id))} />
          </>
        ) : (
          <Row icon={MapPin} title="Saved addresses" onPress={go(paths.addresses)} />
        )}
        <Row icon={Heart} title="Saved" subtitle="Services and artisans you’ve hearted" onPress={go(paths.saved)} />
        <Row icon={Bell} title="Notifications" onPress={go(paths.notifications)} right={unread?.notifications ? <Badge label={`${unread.notifications} new`} tone="red" /> : undefined} last />
      </RowGroup>
      <RowGroup>
        <Row icon={Settings} title="Settings" subtitle="Appearance, password, privacy" onPress={go(paths.settings)} />
        <Row icon={Info} title="About bizzbridge" onPress={go(paths.about)} />
        <Row icon={LogOut} title={leaving ? 'Signing out…' : 'Sign out'} onPress={leaving ? undefined : signOut} right={<View />} last />
      </RowGroup>
    </Screen>
  );
}

export default function AccountTab() {
  return <Gate title="Your account" why="Sign in or create an account to request services or list your own." header={<TabHeader title="Account" />} inTabs><Account /></Gate>;
}
