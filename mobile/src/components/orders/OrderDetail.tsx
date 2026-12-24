// Everything about one request or booking.
import { router } from 'expo-router';
import { Banknote, CalendarDays, Clock3, Flag, Hash, MapPin, Phone, Tag, type LucideIcon } from 'lucide-react-native';
import { Linking, Pressable, View } from 'react-native';

import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { AppImage } from '@/components/ui/AppImage';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Notice } from '@/components/ui/Card';
import { Stars } from '@/components/ui/Stars';
import { Heading, Text } from '@/components/ui/Text';
import { artisanName, customerName, dayMonth, naira, PRICING_LABEL, shortDate } from '@/lib/format';
import { paths } from '@/lib/nav';
import { actionsFor, describe, priceLabel, shortRef, type Order, type Viewer } from '@/lib/orders';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { Booking } from '@/types';
import { TONE_COLOR } from './OrderCard';
import { OrderTracker } from './OrderTracker';
import { useOrderActions } from './useOrderActions';

function Fact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value?: string | null }) {
  const { colors } = useTheme();
  if (!value) return null;
  return (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      <Icon size={18} color={colors.placeholder} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <Text size={12} color="textSubtle">{label}</Text>
        <Text size={15}>{value}</Text>
      </View>
    </View>
  );
}

const TIMELINE: Record<Booking['status'], string> = {
  awaiting_confirmation: 'Request accepted', in_progress: 'Agreement confirmed', completed: 'Marked as complete', cancelled: 'Booking cancelled',
};

export function OrderDetail({ order: o, viewer, timeline, onRefresh }: { order: Order; viewer: Viewer; timeline?: Booking['timeline']; onRefresh: () => Promise<unknown> }) {
  const { onAction, sheets, busy } = useOrderActions(viewer);
  const info = describe(o, viewer);
  const mine = viewer === 'customer';
  const other = mine ? o.artisan : o.customer;
  const otherName = mine ? artisanName(o.artisan) : customerName(o.customer);
  const actions = actionsFor(o, viewer);
  const reviews = [
    { r: o.reviewByCustomer, by: mine ? 'Your review' : `${customerName(o.customer)}’s review` },
    { r: o.reviewByArtisan, by: mine ? `${artisanName(o.artisan)}’s review of you` : 'Your review of the customer' },
  ].filter((x) => x.r);
  const phone = mine && o.kind === 'booking' && !o.ended && !o.artisan?.isSample ? o.artisan?.phoneNumber : undefined;

  return (
    <Screen header={<StackHeader title={o.kind === 'booking' ? 'Booking' : 'Request'} />} onRefresh={onRefresh}>
      <Card>
        <View>
          <Heading size={18} color={TONE_COLOR[info.tone]}>{info.title}</Heading>
          {info.detail ? <Text color="textMuted">{info.detail}</Text> : null}
        </View>
        <OrderTracker order={o} />
        <View style={{ gap: space.sm }}>
          {actions.map((a) => (
            <Button key={a.id} title={a.label} variant={a.variant} loading={busy === `${a.id}:${o.id}`} disabled={!!busy} onPress={() => onAction(a.id, o)} />
          ))}
        </View>
      </Card>
      <Card>
        <Pressable disabled={!o.service} onPress={() => o.service && router.push(paths.service(o.service._id))} accessibilityRole="button" style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <AppImage src={o.service?.images?.[0]} style={{ width: 64, height: 64, borderRadius: 6 }} />
          <View style={{ flex: 1 }}>
            <Text weight="600">{o.title}</Text>
            <Text size={13} color="textSubtle">{o.service?.category ?? 'No longer listed'}</Text>
          </View>
        </Pressable>
        <Fact icon={Banknote} label={o.pricingType ? PRICING_LABEL[o.pricingType] : 'Price'} value={priceLabel(o)} />
        <Fact icon={Tag} label="Option" value={o.tier} />
        <Fact icon={Banknote} label="Customer’s budget" value={naira(o.budget)} />
        <Fact icon={CalendarDays} label="Preferred start" value={dayMonth(o.scheduledDate)} />
        <Fact icon={Clock3} label="Estimated duration" value={o.duration} />
        <Fact icon={MapPin} label="Location" value={[o.location?.address, o.location?.landmark && `near ${o.location.landmark}`, o.location?.lga].filter(Boolean).join(', ')} />
        <Fact icon={Hash} label="Reference" value={`${shortRef(o.id)} · ${shortDate(o.placedAt)}`} />
      </Card>
      <Card title={mine ? 'Artisan' : 'Customer'}>
        <Pressable disabled={!mine || !other} onPress={() => other && router.push(paths.profile(other._id))} accessibilityRole={mine ? 'button' : undefined} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <Avatar src={other?.profileImage} name={otherName} size={44} />
          <View style={{ flex: 1 }}>
            <Text weight="600">{otherName}</Text>
            <Text size={13} color="textSubtle">{(mine ? other?.location?.lga : other?.customerLocation?.lga) ?? 'Lagos'}</Text>
          </View>
          {other?.isDemo ? <Badge label="Demo" tone="sky" /> : null}
        </Pressable>
        {phone ? <Button title={`Call ${phone}`} icon={Phone} onPress={() => Linking.openURL(`tel:${phone}`).catch(() => {})} /> : null}
      </Card>
      {o.message || o.artisanMessage ? (
        <Card>
          {o.message ? <View><Text size={12} color="textSubtle">{mine ? 'What you asked for' : 'What they asked for'}</Text><Text>{o.message}</Text></View> : null}
          {o.artisanMessage ? <View><Text size={12} color="textSubtle">{mine ? `Reply from ${otherName}` : 'Your reply'}</Text><Text>{o.artisanMessage}</Text></View> : null}
        </Card>
      ) : null}
      {reviews.map(({ r, by }) => (
        <Card key={by} title={by}>
          <Stars value={r!.rating} />
          {r!.comment ? <Text>{r!.comment}</Text> : null}
        </Card>
      ))}
      {timeline?.length ? (
        <Card title="History">
          {timeline.map((t, i) => (
            <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
              <Text size={14} style={{ flex: 1 }}>{TIMELINE[t.status]}</Text>
              <Text size={13} color="textSubtle">{shortDate(t.at)}</Text>
            </View>
          ))}
        </Card>
      ) : null}
      <Notice>{`bizzbridge does not handle payment. Agree how and when to pay directly with ${otherName}.`}</Notice>
      {other ? <Button title="Report a problem" icon={Flag} variant="link" onPress={() => router.push(paths.report('user', other._id))} /> : null}
      {sheets}
    </Screen>
  );
}
