import { useLocalSearchParams } from 'expo-router';

import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { ServiceForm } from '@/components/services/ServiceForm';
import { ErrorState, Loading } from '@/components/ui/States';
import { useMyServices } from '@/hooks/queries';

function Loader() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, isPending, refetch } = useMyServices(); // only the owner's services can be edited
  const service = data?.find((s) => s._id === id);
  if (service) return <ServiceForm service={service} />;
  return <Screen header={<StackHeader title="Edit service" />}>{isPending ? <Loading /> : <ErrorState error={error ?? new Error('This isn’t one of your services.')} onRetry={refetch} />}</Screen>;
}

export default function EditService() {
  return <Gate title="Edit service" role="artisan"><Loader /></Gate>;
}
