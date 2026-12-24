import { Redirect, useLocalSearchParams } from 'expo-router';

import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { OrderDetail } from '@/components/orders/OrderDetail';
import { ErrorState, Loading } from '@/components/ui/States';
import { useAuth } from '@/context/AuthContext';
import { useRequest } from '@/hooks/queries';
import { paths } from '@/lib/nav';
import { fromRequest } from '@/lib/orders';

function RequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isArtisan } = useAuth();
  const { data, error, isPending, refetch } = useRequest(id);
  if (!data) return <Screen header={<StackHeader title="Request" />}>{isPending ? <Loading /> : <ErrorState error={error} onRetry={refetch} />}</Screen>;
  // Accepted requests carry on as a booking.
  if (data.booking) return <Redirect href={paths.booking(data.booking._id)} />;
  return <OrderDetail order={fromRequest(data)} viewer={isArtisan ? 'artisan' : 'customer'} onRefresh={refetch} />;
}

export default function RequestRoute() {
  return <Gate title="Request"><RequestScreen /></Gate>;
}
