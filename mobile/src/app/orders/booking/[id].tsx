import { useLocalSearchParams } from 'expo-router';

import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { OrderDetail } from '@/components/orders/OrderDetail';
import { ErrorState, Loading } from '@/components/ui/States';
import { useAuth } from '@/context/AuthContext';
import { useBooking } from '@/hooks/queries';
import { fromBooking } from '@/lib/orders';

function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isArtisan } = useAuth();
  const { data, error, isPending, refetch } = useBooking(id);
  if (!data) return <Screen header={<StackHeader title="Booking" />}>{isPending ? <Loading /> : <ErrorState error={error} onRetry={refetch} />}</Screen>;
  return <OrderDetail order={fromBooking(data)} timeline={data.timeline} viewer={isArtisan ? 'artisan' : 'customer'} onRefresh={refetch} />;
}

export default function BookingRoute() {
  return <Gate title="Booking"><BookingScreen /></Gate>;
}
