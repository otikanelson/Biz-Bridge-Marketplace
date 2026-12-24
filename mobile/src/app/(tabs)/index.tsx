// Home: the website's hero and rails.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { MousePointerClick, Store } from 'lucide-react-native';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { CategoryCard, HeroCard, MiniCard, Rail, RailSkeleton } from '@/components/home/Rails';
import { TabHeader } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Heading, Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useFeatured, useHomeRails, useServicesByIds } from '@/hooks/queries';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { useRefresh } from '@/hooks/useRefresh';
import { paths } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

function Hero() {
  const { isAuthenticated, isArtisan, meta, demoLogin } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const tryDemo = async () => {
    setBusy(true);
    const res = await demoLogin();
    setBusy(false);
    if (!res.success) toast.error(res.message);
  };
  return (
    <View style={s.hero}>
      <Image source={require('@/assets/images/pottery.jpg')} contentFit="cover" style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(0,0,0,0.9)', 'rgba(0,0,0,0.55)']} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      <View style={s.pill}><Text size={11} weight="700" style={{ color: '#000' }}>Open-source project · Demo data</Text></View>
      <Heading size={26} weight="800" color="onHeader">Discover Nigeria’s <Text size={26} weight="800" style={{ color: '#fde047' }}>finest artisans</Text></Heading>
      <Text size={14} style={{ color: '#e5e7eb' }}>From handwoven baskets to custom furniture, made by craftspeople near you.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        <Button title="Browse services" variant="primary" onPress={() => router.navigate(paths.services())} />
        {isArtisan ? (
          <Button title="Add a service" onPress={() => router.push(paths.addService)} />
        ) : !isAuthenticated && meta.demoLoginEnabled ? (
          <Button title="Try as a customer" icon={MousePointerClick} loading={busy} onPress={tryDemo} />
        ) : null}
      </View>
    </View>
  );
}

function RecentlyViewed() {
  const ids = useRecentlyViewed();
  const { data } = useServicesByIds(ids);
  const items = ids.map((id) => data?.find((x) => x._id === id)).filter((x) => !!x);
  if (!items.length) return null;
  return <Rail title="Recently viewed">{items.map((x) => <MiniCard key={x._id} service={x} />)}</Rail>;
}

export default function Home() {
  const { colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const { data, error, isPending, refetch } = useHomeRails();
  const featured = useFeatured();
  const { refreshing, onRefresh } = useRefresh(() => Promise.all([refetch(), featured.refetch()]));
  const rails = data && [
    { title: 'Top rated', items: data.topRated },
    { title: 'New this week', items: data.newThisWeek },
    { title: 'Under ₦50,000', items: data.underBudget },
  ];
  const empty = data && !data.categoryTiles.length;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TabHeader search />
      <ScrollView
        contentContainerStyle={{ paddingBottom: space.xl, gap: space.xl }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} />}
      >
        <Hero />
        {isPending ? (
          <><RailSkeleton big /><RailSkeleton /><RailSkeleton /></>
        ) : error && !data ? (
          <View style={{ paddingHorizontal: space.lg }}><ErrorState error={error} onRetry={refetch} /></View>
        ) : empty ? (
          <View style={{ paddingHorizontal: space.lg }}>
            <EmptyState icon={Store} title="No listings yet" action={<Button title="List a service" variant="primary" onPress={() => router.push(isAuthenticated ? paths.addService : paths.signup({ type: 'artisan' }))} />}>
              Be the first artisan to list a service on bizzbridge.
            </EmptyState>
          </View>
        ) : (
          <>
            {!!featured.data?.length && (
              <Rail title="Featured services" onSeeAll={() => router.navigate(paths.services())}>
                {featured.data.map((x) => <HeroCard key={x._id} service={x} badge="Featured" />)}
              </Rail>
            )}
            <RecentlyViewed />
            <Rail title="Browse by category">
              {data!.categoryTiles.map((c) => <CategoryCard key={c._id} category={c._id} image={c.services?.[0]?.image} count={c.count} />)}
            </Rail>
            {rails!.map((r) => r.items.length > 0 && (
              <Rail key={r.title} title={r.title}>{r.items.map((x) => <MiniCard key={x._id} service={x} />)}</Rail>
            ))}
          </>
        )}
        {!isAuthenticated && (
          <View style={[s.join, { backgroundColor: colors.brand }]}>
            <Image source={require('@/assets/images/announcement.png')} style={{ width: 84, height: 88 }} contentFit="contain" />
            <View style={{ flex: 1, gap: space.sm }}>
              <Text size={18} weight="700" color="onBrand">Ready to join bizzbridge?</Text>
              <Text size={13} color="onBrand">Find someone to make it, or show what you can make.</Text>
              <Button title="Create an account" size="sm" onPress={() => router.push(paths.signup())} style={{ alignSelf: 'flex-start' }} />
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { minHeight: 260, justifyContent: 'flex-end', gap: space.sm, padding: space.lg, paddingVertical: space.xl, overflow: 'hidden' },
  pill: { alignSelf: 'flex-start', backgroundColor: '#facc15', borderRadius: 4, paddingHorizontal: 10, paddingVertical: 3 },
  join: { marginHorizontal: space.lg, borderRadius: radius.lg, padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.lg },
});
