import { router } from 'expo-router';
import { Compass } from 'lucide-react-native';

import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/States';
import { paths } from '@/lib/nav';

export default function NotFound() {
  return (
    <Screen header={<StackHeader title="Page not found" />}>
      <EmptyState icon={Compass} title="We couldn’t find that page" action={<Button title="Go home" variant="primary" onPress={() => router.replace(paths.home)} />}>The link may be old or mistyped.</EmptyState>
    </Screen>
  );
}
