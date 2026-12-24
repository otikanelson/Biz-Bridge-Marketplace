import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Bell, BriefcaseBusiness, CheckCheck, CircleCheck, CircleX, FileCheck2, Inbox, Star, type LucideIcon } from 'lucide-react-native';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';

import { markNotificationsRead } from '@/api/social';
import { Gate } from '@/components/layout/Gate';
import { HeaderButton, StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { CardSkeletons, EmptyState, ErrorState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/context/ToastContext';
import { keys, useNotifications } from '@/hooks/queries';
import { useRefresh } from '@/hooks/useRefresh';
import { timeAgo } from '@/lib/format';
import { notificationHref } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import type { AppNotification, NotificationType } from '@/types';

const ICONS: Record<NotificationType, LucideIcon> = {
  request_new: Inbox, request_declined: CircleX, request_cancelled: CircleX, booking_accepted: FileCheck2,
  booking_confirmed: BriefcaseBusiness, booking_completed: CircleCheck, booking_cancelled: CircleX, review_new: Star,
};

function List() {
  const { colors } = useTheme();
  const toast = useToast();
  const qc = useQueryClient();
  const q = useNotifications();
  const { refreshing, onRefresh } = useRefresh(q.refetch);
  const items = q.data?.pages.flatMap((p) => p.notifications) ?? [];
  const read = async (id?: string) => {
    try {
      await markNotificationsRead(id);
      await Promise.all([qc.invalidateQueries({ queryKey: keys.notifications }), qc.invalidateQueries({ queryKey: keys.unread })]);
    } catch (e) {
      if (!id) toast.error((e as Error).message);
    }
  };
  const open = (n: AppNotification) => {
    if (!n.readAt) read(n._id);
    router.push(notificationHref(n));
  };
  return (
    <Screen
      scroll={false}
      header={<StackHeader title="Notifications" right={q.data?.pages[0]?.unread ? <HeaderButton label="Mark all as read" onPress={() => read()}><CheckCheck size={22} color={colors.onHeader} /></HeaderButton> : null} />}
    >
      <FlatList
        data={items}
        keyExtractor={(n) => n._id}
        contentContainerStyle={{ padding: space.lg, gap: space.sm, width: '100%', maxWidth: 720, alignSelf: 'center' }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} />}
        onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
        ListEmptyComponent={q.isPending ? <CardSkeletons /> : q.error ? <ErrorState error={q.error} onRetry={q.refetch} /> : <EmptyState icon={Bell} title="Nothing yet">Updates about your requests and bookings appear here.</EmptyState>}
        renderItem={({ item: n }) => {
          const Icon = ICONS[n.type] ?? Bell;
          const unread = !n.readAt;
          return (
            <Pressable
              onPress={() => open(n)}
              accessibilityRole="button"
              accessibilityLabel={`${unread ? 'Unread. ' : ''}${n.title}. ${n.body}`}
              style={({ pressed }) => ({
                flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.md, borderWidth: 1,
                borderColor: unread ? colors.warningBorder : colors.border, backgroundColor: pressed ? colors.surfaceAlt : unread ? colors.warningBg : colors.surface,
              })}
            >
              <Icon size={22} color={unread ? colors.warning : colors.textSubtle} />
              <View style={{ flex: 1 }}>
                <Text weight={unread ? '700' : '600'}>{n.title}</Text>
                <Text size={14} color="textMuted">{n.body}</Text>
                <Text size={12} color="textSubtle" style={{ marginTop: 2 }}>{timeAgo(n.createdAt)}</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

export default function Notifications() {
  return <Gate title="Notifications"><List /></Gate>;
}
