import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';

import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { ListingList } from '@/components/services/ListingList';
import { Button } from '@/components/ui/Button';
import { useMyServices } from '@/hooks/queries';
import { paths } from '@/lib/nav';

function Manage() {
  const { refetch } = useMyServices();
  return (
    <Screen header={<StackHeader title="Your services" />} onRefresh={refetch} footer={<Button title="Add a service" icon={Plus} variant="primary" onPress={() => router.push(paths.addService)} style={{ flex: 1 }} />}>
      <ListingList />
    </Screen>
  );
}

export default function ServicesManagement() {
  return <Gate title="Your services" role="artisan"><Manage /></Gate>;
}
