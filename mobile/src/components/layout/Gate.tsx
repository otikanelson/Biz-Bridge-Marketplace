// Shown in place of a screen that needs an account, or a different kind of account.
import { router, usePathname } from 'expo-router';
import { LogIn, ShieldAlert } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState, Loading } from '@/components/ui/States';
import { useAuth } from '@/context/AuthContext';
import { paths } from '@/lib/nav';
import { space } from '@/theme/tokens';
import { StackHeader } from './Header';
import { Screen } from './Screen';

type Props = { title: string; role?: 'customer' | 'artisan'; why?: string; children: ReactNode; header?: ReactNode; inTabs?: boolean };

export function Gate({ title, role, why = 'Sign in to continue.', children, header, inTabs }: Props) {
  const { isAuthenticated, loading, user } = useAuth();
  const here = usePathname();
  if (isAuthenticated && (!role || user?.role === role)) return children;

  const bar = header ?? <StackHeader title={title} />;
  if (loading) return <Screen header={bar} inTabs={inTabs}><Loading /></Screen>;
  if (isAuthenticated) {
    return (
      <Screen header={bar} inTabs={inTabs}>
        <EmptyState icon={ShieldAlert} title="This page isn’t for your account type" action={<Button title="Go to your dashboard" variant="dark" onPress={() => router.replace(paths.dashboard())} />}>
          {`It’s available to ${role} accounts.`}
        </EmptyState>
      </Screen>
    );
  }
  return (
    <Screen header={bar} inTabs={inTabs}>
      <EmptyState
        icon={LogIn}
        title={title}
        action={
          <View style={{ gap: space.sm, minWidth: 220 }}>
            <Button title="Sign in" variant="primary" onPress={() => router.push(paths.login(here))} />
            <Button title="Create an account" onPress={() => router.push(paths.signup({ from: here }))} />
          </View>
        }
      >
        {why}
      </EmptyState>
    </Screen>
  );
}
