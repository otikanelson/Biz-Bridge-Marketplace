import { Gate } from '@/components/layout/Gate';
import { ServiceForm } from '@/components/services/ServiceForm';

export default function AddService() {
  return <Gate title="Add a service" role="artisan" why="Sign in with an artisan account to list a service."><ServiceForm /></Gate>;
}
