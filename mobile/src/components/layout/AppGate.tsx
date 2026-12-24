// First-run welcome, "please update" and maintenance screens.
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Download, Wrench } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Linking, Platform, View } from 'react-native';

import { fetchAppConfig } from '@/api/auth';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/States';
import { useAuth } from '@/context/AuthContext';
import { APP_VERSION } from '@/lib/config';
import { compareVersions } from '@/lib/format';
import { readJson } from '@/lib/storage';
import { useTheme } from '@/theme/ThemeProvider';

export const WELCOMED = 'bizzbridge.welcomed';

export function AppGate({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const { loading, isAuthenticated } = useAuth();
  // Not having this endpoint, or being offline, never blocks the app.
  const { data, refetch } = useQuery({ queryKey: ['app-config'], queryFn: fetchAppConfig, staleTime: 10 * 60 * 1000, retry: false });

  useEffect(() => {
    if (loading || isAuthenticated || Platform.OS === 'web') return;
    readJson<boolean>(WELCOMED).then((seen) => { if (!seen) router.push('/welcome'); });
  }, [loading, isAuthenticated]);

  const outdated = !!data && compareVersions(APP_VERSION, data.minVersion) < 0;
  if (!data?.maintenance && !outdated) return children;

  const store = Platform.OS === 'ios' ? data?.storeUrl.ios : data?.storeUrl.android;
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.background }}>
      {data?.maintenance ? (
        <EmptyState icon={Wrench} title="bizzbridge is being updated" action={<Button title="Check again" onPress={() => refetch()} />}>We’ll be back shortly.</EmptyState>
      ) : (
        <EmptyState icon={Download} title="Please update the app" action={store ? <Button title="Update" variant="primary" onPress={() => Linking.openURL(store)} /> : null}>
          This version is too old to work with bizzbridge. Get the latest one to carry on.
        </EmptyState>
      )}
    </View>
  );
}
