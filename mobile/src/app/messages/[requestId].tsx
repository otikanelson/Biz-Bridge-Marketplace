import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Flag, SendHorizontal } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sendMessage } from '@/api/social';
import { Gate } from '@/components/layout/Gate';
import { HeaderButton, StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { AppImage } from '@/components/ui/AppImage';
import { ErrorState, Loading } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { keys, useThread } from '@/hooks/queries';
import { clock, dayMonth, sameDay } from '@/lib/format';
import { paths } from '@/lib/nav';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { fonts, space, type Colors } from '@/theme/tokens';
import type { ChatMessage, Thread } from '@/types';

export default function ChatRoute() {
  return <Gate title="Messages"><Chat /></Gate>;
}

function Chat() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const { colors } = useTheme();
  const s = useStyles(styles);
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const qc = useQueryClient();
  const { user, needsVerification } = useAuth();
  const { data, error, isPending, refetch } = useThread(requestId);
  const [text, setText] = useState('');
  const count = data?.messages.length;

  // Opening the chat marks it as read on the server, so update the badges.
  useEffect(() => {
    if (count === undefined) return;
    qc.invalidateQueries({ queryKey: keys.unread });
    qc.invalidateQueries({ queryKey: keys.threads });
  }, [count, qc]);

  if (!data) return <Screen header={<StackHeader title="Messages" />}>{isPending ? <Loading /> : <ErrorState error={error} onRetry={refetch} />}</Screen>;
  const { thread, messages } = data;

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    if (needsVerification) return router.push(paths.verifyEmail(`/messages/${requestId}`));
    const temp: ChatMessage = { _id: `temp-${Date.now()}`, sender: user!._id, text: body, readAt: null, createdAt: new Date().toISOString(), pending: true };
    type Cache = { thread: Thread; messages: ChatMessage[] };
    const put = (fn: (m: ChatMessage[]) => ChatMessage[]) => qc.setQueryData<Cache>(keys.thread(requestId), (c) => c && { ...c, messages: fn(c.messages) });
    setText('');
    await qc.cancelQueries({ queryKey: keys.thread(requestId) });
    put((m) => [...m, temp]);
    try {
      const sent = await sendMessage(requestId, body);
      put((m) => [...m.filter((x) => x._id !== temp._id && x._id !== sent._id), sent]);
    } catch (e) {
      put((m) => m.filter((x) => x._id !== temp._id));
      setText(body); // don't lose what they wrote
      toast.error((e as Error).message);
    }
  };

  const newestFirst = [...messages].reverse();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StackHeader title={thread.other?.name ?? 'Deleted user'} right={<HeaderButton label="Report" onPress={() => router.push(paths.report('conversation', requestId))}><Flag size={19} color={colors.onHeader} /></HeaderButton>} />
      <Pressable onPress={() => router.push(thread.bookingId ? paths.booking(thread.bookingId) : paths.request(requestId))} style={s.about} accessibilityRole="button">
        <AppImage src={thread.service?.image} style={{ width: 38, height: 38, borderRadius: 6 }} iconSize={16} />
        <Text size={14} weight="500" numberOfLines={1} style={{ flex: 1 }}>{thread.service?.title ?? 'Service no longer listed'}</Text>
        <Text size={13} weight="600" color="link">{thread.bookingId ? 'View booking' : 'View request'}</Text>
      </Pressable>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {messages.length ? (
          <FlatList
            inverted
            data={newestFirst}
            keyExtractor={(m) => m._id}
            contentContainerStyle={{ padding: space.lg, gap: 6 }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item, index }) => {
              const me = item.sender === user?._id;
              const newDay = !sameDay(item.createdAt, newestFirst[index + 1]?.createdAt);
              return (
                <View>
                  {newDay ? <Text center size={12} color="textSubtle" style={{ marginVertical: space.sm }}>{sameDay(item.createdAt, new Date()) ? 'Today' : dayMonth(item.createdAt)}</Text> : null}
                  <View style={[s.bubble, me ? s.me : s.them, item.pending && { opacity: 0.6 }]}>
                    <Text size={15} selectable color={me ? 'onPrimary' : 'text'}>{item.text}</Text>
                    <Text size={11} color={me ? 'onPrimary' : 'textSubtle'} style={{ alignSelf: 'flex-end', opacity: 0.75 }}>{item.pending ? 'Sending…' : clock(item.createdAt)}</Text>
                  </View>
                </View>
              );
            }}
          />
        ) : (
          <View style={{ flex: 1, justifyContent: 'center', padding: space.xl }}>
            <Text center color="textMuted">{thread.closedReason ? 'No messages.' : `Say hello to ${thread.other?.name}. Ask about sizes, materials or timing.`}</Text>
          </View>
        )}
        <View style={[s.composer, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>
          {thread.closedReason ? (
            <Text center size={13} color="textMuted" style={{ flex: 1, padding: space.sm }}>{thread.closedReason}</Text>
          ) : (
            <>
              <TextInput value={text} onChangeText={setText} placeholder="Write a message" placeholderTextColor={colors.placeholder} multiline maxLength={1000} accessibilityLabel="Message" style={s.input} />
              <Pressable onPress={send} disabled={!text.trim()} accessibilityRole="button" accessibilityLabel="Send" style={[s.send, !text.trim() && { opacity: 0.5 }]}>
                <SendHorizontal size={20} color={colors.onPrimary} />
              </Pressable>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    about: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border },
    bubble: { maxWidth: '82%', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
    me: { alignSelf: 'flex-end', backgroundColor: c.primary, borderBottomRightRadius: 4 },
    them: { alignSelf: 'flex-start', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderBottomLeftRadius: 4 },
    composer: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, padding: space.sm, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.border },
    input: { flex: 1, minHeight: 44, maxHeight: 130, paddingHorizontal: 14, paddingVertical: 11, borderWidth: 1, borderColor: c.borderStrong, borderRadius: 22, fontFamily: fonts['400'], fontSize: 15, color: c.text, outlineWidth: 0 },
    send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
  });
