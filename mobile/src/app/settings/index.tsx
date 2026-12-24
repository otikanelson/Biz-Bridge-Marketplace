import { router } from 'expo-router';
import { Ban, Bell, KeyRound, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, Switch } from 'react-native';

import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Card, Row, RowGroup } from '@/components/ui/Card';
import { Chips } from '@/components/ui/Chips';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { APP_VERSION } from '@/lib/config';
import { paths } from '@/lib/nav';
import { disablePush, enablePush, isPushOn, pushSupported } from '@/lib/push';
import { useTheme, type ThemePreference } from '@/theme/ThemeProvider';

const THEMES: { id: ThemePreference; label: string }[] = [{ id: 'system', label: 'Same as phone' }, { id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }];

function PushRow() {
  const { colors } = useTheme();
  const toast = useToast();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { isPushOn().then(setOn); }, []);
  const change = async (next: boolean) => {
    setBusy(true);
    try {
      if (!next) {
        await disablePush();
        setOn(false);
      } else {
        const result = await enablePush(true);
        setOn(result === 'on');
        if (result === 'denied') {
          toast.error('Notifications are off for bizzbridge in your phone’s settings.');
          Linking.openSettings().catch(() => {});
        }
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Row
      icon={Bell}
      title="Push notifications"
      subtitle={pushSupported ? 'Requests, bookings and messages' : 'Not available in this version of the app'}
      last
      right={<Switch accessibilityLabel="Push notifications" value={on} disabled={!pushSupported || busy} onValueChange={change} trackColor={{ true: colors.primaryBorder, false: colors.borderStrong }} thumbColor="#fff" />}
    />
  );
}

export default function Settings() {
  const { preference, setPreference } = useTheme();
  const { isAuthenticated, isDemo } = useAuth();
  const own = isAuthenticated && !isDemo;
  return (
    <Screen header={<StackHeader title="Settings" />}>
      <Card title="Appearance"><Chips wrap options={THEMES} value={preference} onChange={setPreference} /></Card>
      {own && (
        <>
          <RowGroup title="Notifications"><PushRow /></RowGroup>
          <RowGroup title="Security and privacy">
            <Row icon={KeyRound} title="Change password" onPress={() => router.push(paths.changePassword)} />
            <Row icon={Ban} title="Blocked people" onPress={() => router.push(paths.blocked)} last />
          </RowGroup>
          <RowGroup><Row icon={Trash2} title="Delete my account" danger onPress={() => router.push(paths.deleteAccount)} last /></RowGroup>
        </>
      )}
      <Text center size={12} color="textSubtle">bizzbridge {APP_VERSION}</Text>
    </Screen>
  );
}
