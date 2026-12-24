// One request or booking, laid out like an online-store order. Tap for details.
import { CalendarDays, MapPin } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppImage } from '@/components/ui/AppImage';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { artisanName, customerName, dayMonth, shortDate } from '@/lib/format';
import { openOrder } from '@/lib/nav';
import { actionsFor, describe, priceLabel, type ActionId, type Order, type Tone, type Viewer } from '@/lib/orders';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import { OrderTracker } from './OrderTracker';

export const TONE_COLOR: Record<Tone, keyof Colors> = { amber: 'warning', sky: 'info', green: 'success', red: 'danger', gray: 'textMuted' };

export function MetaLine({ order }: { order: Order }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, rowGap: 2 }}>
      <View style={meta.item}><CalendarDays size={14} color={colors.placeholder} /><Text size={13} color="textMuted">{dayMonth(order.scheduledDate)}</Text></View>
      {order.location?.lga ? <View style={meta.item}><MapPin size={14} color={colors.placeholder} /><Text size={13} color="textMuted">{order.location.lga}</Text></View> : null}
    </View>
  );
}

type Props = { order: Order; viewer: Viewer; onAction: (id: ActionId, order: Order) => void; busy: string | null };

export function OrderCard({ order, viewer, onAction, busy }: Props) {
  const s = useStyles(styles);
  const { colors } = useTheme();
  const info = describe(order, viewer);
  const who = viewer === 'customer' ? artisanName(order.artisan) : customerName(order.customer);
  // The rest live on the detail screen.
  const actions = actionsFor(order, viewer).filter((a) => a.variant !== 'danger' && a.id !== 'agreement').slice(0, 2);
  return (
    <Pressable
      onPress={() => openOrder(order)}
      accessibilityRole="button"
      accessibilityLabel={`${order.title}. ${info.title}`}
      style={({ pressed }) => [s.card, pressed && { borderColor: colors.borderStrong }]}
    >
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text size={11} color="textSubtle">{viewer === 'customer' ? 'Artisan' : 'Customer'}</Text>
          <Text size={13} weight="500" numberOfLines={1}>{who}</Text>
        </View>
        <View>
          <Text size={11} color="textSubtle">{order.kind === 'booking' ? 'Booked' : 'Requested'}</Text>
          <Text size={13} weight="500">{shortDate(order.placedAt)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text size={11} color="textSubtle">Price</Text>
          <Text size={13} weight="600">{priceLabel(order)}</Text>
        </View>
      </View>
      <View style={s.body}>
        <View>
          <Text size={15} weight="600" color={TONE_COLOR[info.tone]}>{info.title}</Text>
          {info.detail ? <Text size={13} color="textMuted">{info.detail}</Text> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <AppImage src={order.service?.images?.[0]} style={s.image} iconSize={22} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text weight="600" numberOfLines={2}>{order.title}</Text>
            {order.tier ? <Text size={13} color="textSubtle">{order.tier}</Text> : null}
            <MetaLine order={order} />
          </View>
        </View>
        <OrderTracker order={order} />
        {actions.length ? (
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {actions.map((a) => (
              <Button key={a.id} title={a.label} variant={a.variant} loading={busy === `${a.id}:${order.id}`} disabled={!!busy} onPress={() => onAction(a.id, order)} style={{ flex: 1 }} />
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const meta = StyleSheet.create({ item: { flexDirection: 'row', alignItems: 'center', gap: 4 } });
const styles = (c: Colors) =>
  StyleSheet.create({
    card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, overflow: 'hidden' },
    top: { flexDirection: 'row', gap: space.lg, paddingHorizontal: space.lg, paddingVertical: space.sm, backgroundColor: c.surfaceAlt, borderBottomWidth: 1, borderBottomColor: c.border },
    body: { padding: space.lg, gap: space.lg },
    image: { width: 72, height: 72, borderRadius: radius.sm },
  });
