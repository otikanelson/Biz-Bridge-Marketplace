// "Your orders": what needs attention, then every request and booking with its next step.
import { router, useLocalSearchParams } from 'expo-router';
import { ClipboardList } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { TabHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Chips } from '@/components/ui/Chips';
import { CardSkeletons, EmptyState, ErrorState } from '@/components/ui/States';
import { Heading, Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useCustomerOrders } from '@/hooks/queries';
import { artisanName, plural } from '@/lib/format';
import { paths } from '@/lib/nav';
import { describe, fromBooking, mergeOrders, type Bucket } from '@/lib/orders';
import { space } from '@/theme/tokens';
import { OrderCard } from './OrderCard';
import { Attention, AttentionRow, OrderSearch } from './parts';
import { useOrderActions } from './useOrderActions';

type Filter = 'all' | Bucket;
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'action', label: 'Needs you' },
  { id: 'open', label: 'Waiting for reply' },
  { id: 'active', label: 'In progress' },
  { id: 'done', label: 'Completed' },
  { id: 'closed', label: 'Cancelled & declined' },
];

export function CustomerDashboard() {
  const { displayName } = useAuth();
  const params = useLocalSearchParams<{ filter?: string }>();
  const filter = FILTERS.find((f) => f.id === params.filter)?.id ?? 'all';
  const [search, setSearch] = useState('');
  const { data, error, isPending, refetch } = useCustomerOrders();
  const { onAction, sheets, busy } = useOrderActions('customer');

  const all = data ? mergeOrders(data.requests, data.bookings).map((o) => ({ order: o, bucket: describe(o, 'customer').bucket })) : [];
  const count = (id: Filter) => (id === 'all' ? all.length : all.filter((x) => x.bucket === id).length);
  const q = search.trim().toLowerCase();
  const shown = all.filter(
    ({ order, bucket }) => (filter === 'all' || bucket === filter) && (!q || [order.title, artisanName(order.artisan), order.tier].some((v) => v?.toLowerCase().includes(q))),
  );
  const { toConfirm = [], toReview = [] } = data?.summary.attention ?? {};

  return (
    <Screen header={<TabHeader title="Orders" />} onRefresh={refetch} inTabs>
      <View>
        <Heading size={22}>Hello, {displayName.split(' ')[0]}</Heading>
        {data ? <Text size={14} color="textMuted">{plural(count('active') + count('action'), 'active order')} · {count('open')} waiting for a reply</Text> : null}
      </View>
      {toConfirm.length + toReview.length > 0 && (
        <Attention title="Needs your attention">
          {toConfirm.map(fromBooking).map((o) => (
            <AttentionRow key={o.id} order={o} text={`${artisanName(o.artisan)} accepted`} action={<Button title="Confirm" size="sm" variant="primary" onPress={() => onAction('confirm', o)} />} />
          ))}
          {toReview.map(fromBooking).map((o) => (
            <AttentionRow key={o.id} order={o} text={`${artisanName(o.artisan)} · completed`} action={<Button title="Review" size="sm" onPress={() => onAction('review', o)} />} />
          ))}
        </Attention>
      )}
      {isPending ? <CardSkeletons /> : error && !data ? <ErrorState error={error} onRetry={refetch} /> : !all.length ? (
        <EmptyState icon={ClipboardList} title="You haven’t requested a service yet" action={<Button title="Find a service" variant="primary" onPress={() => router.navigate(paths.services())} />}>
          Pick a service you like and send the artisan a request. It will show up here.
        </EmptyState>
      ) : (
        <View style={{ gap: space.md }}>
          {all.length > 5 && <OrderSearch value={search} onChange={setSearch} />}
          <Chips options={FILTERS.map((f) => ({ ...f, count: count(f.id) }))} value={filter} onChange={(id) => router.setParams({ filter: id === 'all' ? undefined : id })} />
          {shown.length ? shown.map(({ order }) => <OrderCard key={order.key} order={order} viewer="customer" onAction={onAction} busy={busy} />) : <EmptyState title="Nothing here">No orders match this filter.</EmptyState>}
        </View>
      )}
      {sheets}
    </Screen>
  );
}
