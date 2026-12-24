import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { MousePointerClick } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WELCOMED } from '@/components/layout/AppGate';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { Heading, Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { paths } from '@/lib/nav';
import { writeJson } from '@/lib/storage';
import { space } from '@/theme/tokens';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { meta, demoLogin } = useAuth();
  const [busy, setBusy] = useState(false);
  useEffect(() => { writeJson(WELCOMED, true); }, []);

  const leaveTo = (href: Parameters<typeof router.push>[0]) => { router.dismissTo(paths.home); router.push(href); };
  const tryDemo = async () => {
    setBusy(true);
    const res = await demoLogin();
    setBusy(false);
    if (res.success) router.dismissTo(paths.home);
    else toast.error(res.message);
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <Image source={require('@/assets/images/pottery.jpg')} contentFit="cover" style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0.92)']} style={StyleSheet.absoluteFill} />
      <View style={{ flex: 1, padding: space.xl, paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xl, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <Logo size={30} />
        <View style={{ flex: 1, justifyContent: 'flex-end', gap: space.md, marginBottom: space.xl }}>
          <Heading size={32} weight="800" color="onHeader">Discover Nigeria’s <Text size={32} weight="800" style={{ color: '#fde047' }}>finest artisans</Text></Heading>
          <Text size={16} style={{ color: '#e5e7eb' }}>Find skilled craftspeople in Lagos, send a request and follow the job from start to finish.</Text>
        </View>
        <View style={{ gap: space.sm }}>
          <Button title="Browse services" variant="primary" onPress={() => router.dismissTo(paths.home)} />
          <Button title="I’m an artisan" onPress={() => leaveTo(paths.signup({ type: 'artisan' }))} />
          {meta.demoLoginEnabled ? <Button title="Try as a customer" icon={MousePointerClick} loading={busy} onPress={tryDemo} /> : null}
          <Text center size={14} style={{ color: '#e5e7eb', marginTop: space.sm }}>
            Already have an account? <Text size={14} weight="700" color="onHeader" accessibilityRole="link" onPress={() => leaveTo(paths.login())}>Sign in</Text>
          </Text>
        </View>
      </View>
    </View>
  );
}
