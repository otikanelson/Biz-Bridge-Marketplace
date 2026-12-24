import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Ban } from 'lucide-react-native';

import { unblockUser } from '@/api/users';
import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Row, RowGroup } from '@/components/ui/Card';
import { CardSkeletons, EmptyState, ErrorState } from '@/components/ui/States';
import { useToast } from '@/context/ToastContext';
import { keys, useBlocked } from '@/hooks/queries';

function List() {
  const toast = useToast();
  const qc = useQueryClient();
  const { data, error, isPending, refetch } = useBlocked();
  const unblock = useMutation({
    mutationFn: unblockUser,
    onSuccess: ({ message }) => { qc.invalidateQueries({ queryKey: keys.blocked }); toast.success(message); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Screen header={<StackHeader title="Blocked people" />} onRefresh={refetch}>
      {isPending ? <CardSkeletons /> : !data ? <ErrorState error={error} onRetry={refetch} /> : data.length ? (
        <RowGroup>
          {data.map((u, i) => (
            <Row key={u._id} title={u.businessName || u.fullName || u.contactName || u.username || 'User'} last={i === data.length - 1} right={<Button size="sm" title="Unblock" disabled={unblock.isPending} onPress={() => unblock.mutate(u._id)} />} />
          ))}
        </RowGroup>
      ) : <EmptyState icon={Ban} title="You haven’t blocked anyone">You can block someone from their profile.</EmptyState>}
    </Screen>
  );
}
export default function Blocked() {
  return <Gate title="Blocked people"><List /></Gate>;
}
