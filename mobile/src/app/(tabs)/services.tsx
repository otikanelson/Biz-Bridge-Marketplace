// Search and browse. Filters live in the address, like the website: /services?category=Metalwork
import { router, useLocalSearchParams } from 'expo-router';
import { Search, SearchX, SlidersHorizontal, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ServiceFilters, ServiceSort } from '@/api/services';
import { HeaderButton } from '@/components/layout/Header';
import { StatusBanners } from '@/components/layout/StatusBanners';
import { ServiceCard } from '@/components/services/ServiceCard';
import { Button } from '@/components/ui/Button';
import { Chips } from '@/components/ui/Chips';
import { Input } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { CardSkeletons, EmptyState, ErrorState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { CATEGORIES, options, QUICK_CATEGORIES } from '@/constants/categories';
import { LGAS } from '@/constants/locations';
import { useServices } from '@/hooks/queries';
import { useRefresh } from '@/hooks/useRefresh';
import { naira, plural, PRICING_LABEL } from '@/lib/format';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space, type Colors } from '@/theme/tokens';
import type { PricingType } from '@/types';

const SORTS: { value: ServiceSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'popular', label: 'Most booked' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'price_low', label: 'Price: low to high' },
  { value: 'price_high', label: 'Price: high to low' },
  { value: 'oldest', label: 'Oldest first' },
];
const PRICING = [{ id: '', label: 'Any' }, ...Object.entries(PRICING_LABEL).map(([id, label]) => ({ id, label }))];
const EMPTY = { search: '', category: '', location: '', pricingType: '', minPrice: '', maxPrice: '', sort: '' };
type Params = typeof EMPTY;

export default function Services() {
  const { colors } = useTheme();
  const s = useStyles(styles);
  const insets = useSafeAreaInsets();
  const raw = useLocalSearchParams<Partial<Params> & { focus?: string }>();
  const filters = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, raw[k as keyof Params] ?? ''])) as Params;
  const [text, setText] = useState(filters.search);
  const [sheet, setSheet] = useState(false);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const list = useRef<FlatList>(null);

  // Follow the address when a link changes the search
  const [seen, setSeen] = useState(filters.search);
  if (seen !== filters.search) {
    setSeen(filters.search);
    setText(filters.search);
  }
  useEffect(() => {
    if (!raw.focus) return;
    router.setParams({ focus: undefined });
    const t = setTimeout(() => input.current?.focus(), 150);
    return () => clearTimeout(t);
  }, [raw.focus]);

  const set = (next: Partial<Params>) => {
    router.setParams(Object.fromEntries(Object.entries(next).map(([k, v]) => [k, v || undefined])));
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };
  const query = useServices(filters as ServiceFilters);
  const { refreshing, onRefresh } = useRefresh(query.refetch);
  const items = query.data?.pages.flatMap((p) => p.services) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;

  const range = filters.minPrice || filters.maxPrice;
  const active = [
    filters.category && { key: 'category', label: filters.category, clear: { category: '' } },
    filters.location && { key: 'location', label: filters.location, clear: { location: '' } },
    filters.pricingType && { key: 'pricingType', label: PRICING_LABEL[filters.pricingType as PricingType], clear: { pricingType: '' } },
    range && {
      key: 'price',
      label: filters.minPrice && filters.maxPrice ? `${naira(+filters.minPrice)} to ${naira(+filters.maxPrice)}` : filters.minPrice ? `From ${naira(+filters.minPrice)}` : `Up to ${naira(+filters.maxPrice)}`,
      clear: { minPrice: '', maxPrice: '' },
    },
  ].filter((x) => !!x);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ backgroundColor: colors.header, paddingTop: insets.top }}>
        <View style={s.bar}>
          <View style={s.search}>
            <Search size={18} color="#6b7280" />
            <TextInput
              ref={input}
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => set({ search: text.trim() })}
              placeholder="Search services"
              placeholderTextColor="#6b7280"
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Search services"
              style={s.input}
            />
            {text ? <Pressable onPress={() => { setText(''); set({ search: '' }); }} hitSlop={10} accessibilityLabel="Clear search"><X size={18} color="#6b7280" /></Pressable> : null}
          </View>
          <HeaderButton onPress={() => setSheet(true)} label="Filters" badge={active.length || undefined}><SlidersHorizontal size={22} color={colors.onHeader} /></HeaderButton>
        </View>
      </View>
      <StatusBanners />
      <FlatList
        ref={list}
        data={items}
        keyExtractor={(x) => x._id}
        renderItem={({ item }) => <ServiceCard service={item} />}
        contentContainerStyle={s.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onEndReached={() => query.hasNextPage && !query.isFetchingNextPage && query.fetchNextPage()}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} />}
        ListHeaderComponent={
          <View style={{ gap: space.md }}>
            <Chips
              options={[{ id: '', label: 'All' }, ...(filters.category && !QUICK_CATEGORIES.includes(filters.category) ? [filters.category] : []).concat(QUICK_CATEGORIES).map((c) => ({ id: c, label: c }))]}
              value={filters.category}
              onChange={(category) => set({ category })}
            />
            {active.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {active.map((f) => (
                  <Pressable key={f.key} onPress={() => set(f.clear)} style={s.active} accessibilityRole="button" accessibilityLabel={`Remove filter ${f.label}`}>
                    <Text size={13} color="brandText">{f.label}</Text>
                    <X size={14} color={colors.brandText} />
                  </Pressable>
                ))}
              </View>
            )}
            {query.data ? (
              <Text size={13} color="textSubtle" style={query.isPlaceholderData && { opacity: 0.5 }}>
                {plural(total, 'service')}{filters.search ? ` for “${filters.search}”` : ''} · {SORTS.find((x) => x.value === (filters.sort || 'newest'))?.label}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          query.isPending ? <CardSkeletons rows={4} /> : query.error ? <ErrorState error={query.error} onRetry={query.refetch} /> : (
            <EmptyState icon={SearchX} title="No services found" action={<Button title="Clear everything" onPress={() => { setText(''); set(EMPTY); }} />}>Try a different word, or remove a filter.</EmptyState>
          )
        }
        ListFooterComponent={query.isFetchingNextPage ? <ActivityIndicator color={colors.brand} style={{ padding: space.lg }} /> : undefined}
      />
      {sheet && <FilterSheet filters={filters} onClose={() => setSheet(false)} onApply={(f) => { set(f); setSheet(false); }} />}
    </View>
  );
}

function FilterSheet({ filters, onClose, onApply }: { filters: Params; onClose: () => void; onApply: (f: Partial<Params>) => void }) {
  const [f, setF] = useState(filters);
  const set = (key: keyof Params) => (value: string) => setF((x) => ({ ...x, [key]: value }));
  const digits = (key: 'minPrice' | 'maxPrice') => (v: string) => set(key)(v.replace(/\D/g, ''));
  const any = [{ value: 'any', label: 'Any' }];
  const orAny = (key: keyof Params) => (v: string) => set(key)(v === 'any' ? '' : v);
  return (
    <Sheet
      open
      onClose={onClose}
      title="Filter and sort"
      footer={
        <>
          <Button title="Clear all" onPress={() => setF({ ...EMPTY, search: f.search })} style={{ flex: 1 }} />
          <Button title="Show results" variant="primary" onPress={() => onApply(f)} style={{ flex: 1 }} />
        </>
      }
    >
      <Select label="Sort by" value={(f.sort || 'newest') as ServiceSort} options={SORTS} onChange={set('sort')} />
      <Select label="Category" value={f.category || 'any'} options={[...any, ...options(CATEGORIES)]} onChange={orAny('category')} />
      <Select label="Area" value={f.location || 'any'} options={[...any, ...options(LGAS)]} onChange={orAny('location')} />
      <View style={{ gap: 6 }}>
        <Text size={14} weight="500">Pricing</Text>
        <Chips wrap options={PRICING} value={f.pricingType} onChange={set('pricingType')} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 1 }}><Input label="Lowest price (₦)" keyboardType="number-pad" value={f.minPrice} onChangeText={digits('minPrice')} /></View>
        <View style={{ flex: 1 }}><Input label="Highest price (₦)" keyboardType="number-pad" value={f.maxPrice} onChangeText={digits('maxPrice')} /></View>
      </View>
      <Text size={12} color="textSubtle">Setting a price hides services that quote on request.</Text>
    </Sheet>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    bar: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm },
    search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 44, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: '#fff' },
    input: { flex: 1, minWidth: 0, height: 44, fontFamily: fonts['400'], fontSize: 15, color: '#111827', outlineWidth: 0 },
    list: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' },
    active: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.brandSoft, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  });
