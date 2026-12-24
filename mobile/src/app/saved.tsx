import { router } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { useState } from 'react';

import { Gate } from '@/components/layout/Gate';
import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { ArtisanRow, ServiceCard } from '@/components/services/ServiceCard';
import { Button } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/Chips';
import { CardSkeletons, EmptyState, ErrorState } from '@/components/ui/States';
import { useFavourites } from '@/hooks/queries';
import { paths } from '@/lib/nav';

function SavedList() {
  const [tab, setTab] = useState<'services' | 'artisans'>('services');
  const { data, error, isPending, refetch } = useFavourites();
  const empty = data && !data[tab].length;
  return (
    <Screen header={<StackHeader title="Saved" />} onRefresh={refetch}>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[{ id: 'services', label: 'Services', count: data?.services.length ?? 0 }, { id: 'artisans', label: 'Artisans', count: data?.artisans.length ?? 0 }]}
      />
      {isPending ? <CardSkeletons /> : !data ? <ErrorState error={error} onRetry={refetch} /> : empty ? (
        <EmptyState icon={Heart} title={`No saved ${tab}`} action={<Button title="Browse services" variant="primary" onPress={() => router.navigate(paths.services())} />}>Tap the heart on anything you want to come back to.</EmptyState>
      ) : tab === 'services' ? data.services.map((s) => <ServiceCard key={s._id} service={s} />) : data.artisans.map((a) => <ArtisanRow key={a._id} artisan={a} />)}
    </Screen>
  );
}

export default function Saved() {
  return <Gate title="Saved" why="Sign in to keep a list of services and artisans you like."><SavedList /></Gate>;
}
