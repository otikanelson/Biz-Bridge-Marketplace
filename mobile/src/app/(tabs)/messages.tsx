import { router } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Gate } from '@/components/layout/Gate';
import { TabHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/ui/Avatar';
import { RowGroup } from '@/components/ui/Card';
import { CardSkeletons, EmptyState, ErrorState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useThreads } from '@/hooks/queries';
import { timeAgo } from '@/lib/format';
import { paths } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { Thread } from '@/types';

function ThreadRow({ thread, last }: { thread: Thread; last: boolean }) {
  const { colors } = useTheme();
  const unread = !!thread.unread;
  return (
    <Pressable
      onPress={() => router.push(paths.thread(thread.requestId))}
      accessibilityRole="button"
      accessibilityLabel={`${thread.other?.name ?? 'Deleted user'}${unread ? `, ${thread.unread} unread` : ''}`}
      style={({ pressed }) => [{ flexDirection: 'row', gap: space.md, padding: space.lg, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border }, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      <Avatar src={thread.other?.profileImage} name={thread.other?.name} size={46} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Text weight={unread ? '700' : '600'} numberOfLines={1} style={{ flex: 1 }}>{thread.other?.name ?? 'Deleted user'}</Text>
          <Text size={12} color="textSubtle">{timeAgo(thread.lastMessage?.at)}</Text>
        </View>
        <Text size={12} color="textSubtle" numberOfLines={1}>{thread.service?.title ?? 'Service no longer listed'}</Text>
        <Text size={14} weight={unread ? '600' : '400'} color={unread ? 'text' : 'textMuted'} numberOfLines={1}>
          {thread.lastMessage?.fromMe ? 'You: ' : ''}{thread.lastMessage?.text}
        </Text>
      </View>
      {unread ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand, alignSelf: 'center' }} /> : null}
    </Pressable>
  );
}

function Threads() {
  const { isArtisan } = useAuth();
  const { data, error, isPending, refetch } = useThreads();
  return (
    <Screen header={<TabHeader title="Messages" />} onRefresh={refetch} inTabs>
      {isPending ? <CardSkeletons /> : !data ? <ErrorState error={error} onRetry={refetch} /> : data.length ? (
        <RowGroup>{data.map((t, i) => <ThreadRow key={t.requestId} thread={t} last={i === data.length - 1} />)}</RowGroup>
      ) : (
        <EmptyState icon={MessageCircle} title="No messages yet">
          {isArtisan ? 'Open a request or job and tap Message to talk to the customer.' : 'Once you’ve sent a request, open it and tap Message to talk to the artisan.'}
        </EmptyState>
      )}
    </Screen>
  );
}

export default function Messages() {
  return <Gate title="Your messages" why="Sign in to chat with artisans and customers." header={<TabHeader title="Messages" />} inTabs><Threads /></Gate>;
}
