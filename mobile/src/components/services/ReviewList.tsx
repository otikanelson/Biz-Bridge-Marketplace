import { MessageSquareQuote } from 'lucide-react-native';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { CardSkeletons, EmptyState, ErrorState } from '@/components/ui/States';
import { useReviews } from '@/hooks/queries';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { ReviewItem, ReviewSummary } from './Reviews';

export function ReviewList({ of, id }: { of: 'service' | 'artisan'; id: string }) {
  const { colors } = useTheme();
  const q = useReviews(of, id);
  const first = q.data?.pages[0];
  return (
    <Screen header={<StackHeader title="Reviews" />} scroll={false}>
      <FlatList
        data={q.data?.pages.flatMap((p) => p.reviews) ?? []}
        keyExtractor={(r) => r._id}
        contentContainerStyle={{ padding: space.lg, gap: space.md, width: '100%', maxWidth: 720, alignSelf: 'center' }}
        ListHeaderComponent={first?.total ? <Card><ReviewSummary page={first} /></Card> : undefined}
        renderItem={({ item }) => <Card><ReviewItem review={item} showService={of === 'artisan'} /></Card>}
        ListEmptyComponent={q.isPending ? <CardSkeletons /> : q.error ? <ErrorState error={q.error} onRetry={q.refetch} /> : <EmptyState icon={MessageSquareQuote} title="No reviews yet">Reviews come from customers after a job is completed.</EmptyState>}
        onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
        ListFooterComponent={q.isFetchingNextPage ? <ActivityIndicator color={colors.brand} /> : <View />}
      />
    </Screen>
  );
}
