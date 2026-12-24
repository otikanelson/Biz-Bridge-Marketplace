// The artisan's own services, with edit, pause, advert and delete.
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { LayoutGrid, Megaphone, Pause, Pencil, Play, Plus, Trash2 } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import * as api from '@/api/services';
import { AppImage } from '@/components/ui/AppImage';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/Card';
import { Stars } from '@/components/ui/Stars';
import { CardSkeletons, EmptyState, ErrorState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/context/ToastContext';
import { useMyServices, useRefreshServices } from '@/hooks/queries';
import { confirm } from '@/lib/confirm';
import { listPrice, plural } from '@/lib/format';
import { paths } from '@/lib/nav';
import { space } from '@/theme/tokens';
import type { Service } from '@/types';

function Listing({ service }: { service: Service }) {
  const toast = useToast();
  const refresh = useRefreshServices();
  const toggle = useMutation({
    mutationFn: () => api.setServiceActive(service._id, !service.isActive),
    onSuccess: async () => {
      await refresh();
      toast.success(service.isActive ? 'Listing paused. It is hidden from search.' : 'Listing is live again');
    },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: () => api.deleteService(service._id),
    onSuccess: async () => { await refresh(); toast.success('Listing deleted'); },
    onError: (e) => toast.error(e.message),
  });
  const askDelete = async () => {
    if (await confirm('Delete this listing?', `“${service.title}” will be removed for good. Existing bookings stay. To hide it for a while, pause it instead.`, 'Delete')) remove.mutate();
  };
  const busy = toggle.isPending || remove.isPending;
  return (
    <Card>
      <Pressable onPress={() => router.push(paths.service(service._id))} accessibilityRole="button" style={{ flexDirection: 'row', gap: space.md }}>
        <AppImage src={service.images?.[0]} style={{ width: 72, height: 72, borderRadius: 6 }} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text weight="600" numberOfLines={2}>{service.title}</Text>
          <Text size={13} color="textMuted">{service.category} · {listPrice(service)}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <Badge label={service.isActive ? 'Active' : 'Paused'} tone={service.isActive ? 'green' : 'gray'} />
            {service.richContent?.enabled ? <Badge label="Advert live" tone="sky" /> : null}
            {service.ratings?.count ? <Stars value={service.ratings.average} count={service.ratings.count} size={13} /> : null}
          </View>
          {service.popular?.bookingCount ? <Text size={12} color="textSubtle">{plural(service.popular.bookingCount, 'completed job')}</Text> : null}
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Button size="sm" title="Edit" icon={Pencil} disabled={busy} onPress={() => router.push(paths.editService(service._id))} />
        <Button size="sm" title={service.isActive ? 'Pause' : 'Activate'} icon={service.isActive ? Pause : Play} loading={toggle.isPending} disabled={busy} onPress={() => toggle.mutate()} />
        <Button size="sm" title="Advert" icon={Megaphone} disabled={busy} onPress={() => router.push(paths.advert(service._id))} />
        <Button size="sm" title="Delete" icon={Trash2} variant="danger" loading={remove.isPending} disabled={busy} onPress={askDelete} />
      </View>
    </Card>
  );
}

export function ListingList() {
  const { data, error, isPending, refetch } = useMyServices();
  if (isPending) return <CardSkeletons />;
  if (!data) return <ErrorState error={error} onRetry={refetch} />;
  if (!data.length) {
    return (
      <EmptyState icon={LayoutGrid} title="You haven’t listed a service yet" action={<Button title="Add your first service" icon={Plus} variant="primary" onPress={() => router.push(paths.addService)} />}>
        Describe what you make, choose how you price it and add photos.
      </EmptyState>
    );
  }
  return <View style={{ gap: space.md }}>{data.map((s) => <Listing key={s._id} service={s} />)}</View>;
}
