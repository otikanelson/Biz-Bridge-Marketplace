// The seller dashboard: numbers at a glance, requests to answer, jobs and listings.
import { router, useLocalSearchParams } from 'expo-router';
import { BriefcaseBusiness, CheckCircle2, Clock3, Inbox, Plus, Star, Store } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { TabHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { ListingList } from '@/components/services/ListingList';
import { Button } from '@/components/ui/Button';
import { Chips, Tabs } from '@/components/ui/Chips';
import { CardSkeletons, EmptyState, ErrorState } from '@/components/ui/States';
import { Heading, Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useArtisanOrders } from '@/hooks/queries';
import { paths } from '@/lib/nav';
import { fromBooking, fromRequest, type Order } from '@/lib/orders';
import { space } from '@/theme/tokens';
import { OrderCard } from './OrderCard';
import { StatCard } from './parts';
import { useOrderActions } from './useOrderActions';

const TABS = ['requests', 'jobs', 'listings'] as const;
type Tab = (typeof TABS)[number];
type RequestFilter = 'pending' | 'declined' | 'expired' | 'all';
type JobFilter = 'active' | 'completed' | 'cancelled' | 'all';
const jobMatches = (o: Order, f: JobFilter) => f === 'all' || (f === 'active' ? ['awaiting_confirmation', 'in_progress'].includes(o.status) : o.status === f);

export function ArtisanDashboard() {
  const { user, displayName } = useAuth();
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab: Tab = TABS.find((t) => t === params.tab) ?? 'requests';
  const setTab = (id: Tab) => router.setParams({ tab: id });
  const [requestFilter, setRequestFilter] = useState<RequestFilter>('pending');
  const [jobFilter, setJobFilter] = useState<JobFilter>('active');
  const { data, error, isPending, refetch } = useArtisanOrders();
  const { onAction, sheets, busy } = useOrderActions('artisan');

  const requests = (data?.requests ?? []).filter((r) => r.status !== 'booked' && r.status !== 'cancelled').map(fromRequest);
  const jobs = (data?.bookings ?? []).map(fromBooking);
  const { counts, rating, listings } = data?.summary ?? {};
  const shown = tab === 'requests' ? requests.filter((r) => requestFilter === 'all' || r.status === requestFilter) : jobs.filter((j) => jobMatches(j, jobFilter));
  const goJobs = (f: JobFilter) => () => { setJobFilter(f); setTab('jobs'); };

  return (
    <Screen header={<TabHeader title="Dashboard" />} onRefresh={refetch} inTabs>
      <View style={{ gap: space.md }}>
        <Heading size={22}>{displayName}</Heading>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button title="Add a service" icon={Plus} variant="primary" onPress={() => router.push(paths.addService)} style={{ flex: 1 }} />
          <Button title="View your shop" icon={Store} onPress={() => user && router.push(paths.profile(user._id))} style={{ flex: 1 }} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <StatCard icon={Inbox} label="New requests" value={counts?.requests.pending ?? 0} onPress={() => { setRequestFilter('pending'); setTab('requests'); }} />
        <StatCard icon={Clock3} label="Unconfirmed" value={counts?.bookings.awaiting_confirmation ?? 0} onPress={goJobs('active')} />
        <StatCard icon={BriefcaseBusiness} label="In progress" value={counts?.bookings.in_progress ?? 0} onPress={goJobs('active')} />
        <StatCard icon={CheckCircle2} label="Completed" value={counts?.bookings.completed ?? 0} onPress={goJobs('completed')} />
        <StatCard icon={Star} label={rating?.count ? `${rating.count} reviews` : 'No reviews yet'} value={rating?.count ? rating.average.toFixed(1) : '—'} onPress={() => user && router.push(paths.artisanReviews(user._id))} />
        <StatCard icon={Store} label="Active listings" value={`${listings?.active ?? 0}/${listings?.total ?? 0}`} onPress={() => setTab('listings')} />
      </View>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'requests', label: 'Requests', count: counts?.requests.pending ?? 0, highlight: true },
          { id: 'jobs', label: 'Jobs', count: jobs.filter((j) => jobMatches(j, 'active')).length },
          { id: 'listings', label: 'Listings', count: listings?.total ?? 0 },
        ]}
      />
      {tab === 'listings' ? <ListingList /> : isPending ? <CardSkeletons /> : error && !data ? <ErrorState error={error} onRetry={refetch} /> : (
        <View style={{ gap: space.md }}>
          {tab === 'requests' ? (
            <Chips<RequestFilter>
              value={requestFilter}
              onChange={setRequestFilter}
              options={([['pending', 'New'], ['declined', 'Declined'], ['expired', 'Expired'], ['all', 'All']] as const).map(([id, label]) => ({ id, label, count: requests.filter((r) => id === 'all' || r.status === id).length }))}
            />
          ) : (
            <Chips<JobFilter>
              value={jobFilter}
              onChange={setJobFilter}
              options={([['active', 'Active'], ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['all', 'All']] as const).map(([id, label]) => ({ id, label, count: jobs.filter((j) => jobMatches(j, id)).length }))}
            />
          )}
          {shown.map((o) => <OrderCard key={o.key} order={o} viewer="artisan" onAction={onAction} busy={busy} />)}
          {!shown.length && (tab === 'requests' ? (
            <EmptyState icon={Inbox} title={requestFilter === 'pending' ? 'No new requests' : 'Nothing here'}>
              {requestFilter === 'pending' ? 'When a customer requests one of your services, it appears here. Requests expire after 7 days without a reply.' : 'No requests match this filter.'}
            </EmptyState>
          ) : (
            <EmptyState icon={BriefcaseBusiness} title="No jobs here yet">Accepted requests become jobs. The customer confirms the agreement, then marks the job complete when it’s done.</EmptyState>
          ))}
        </View>
      )}
      {tab !== 'listings' && data?.summary.role === 'artisan' && !listings?.total ? <Text size={13} color="textSubtle" center>You need a listing before customers can send you requests.</Text> : null}
      {sheets}
    </Screen>
  );
}
