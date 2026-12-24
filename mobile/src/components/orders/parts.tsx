import { Search, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppImage } from '@/components/ui/AppImage';
import { Input } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { openOrder } from '@/lib/nav';
import type { Order } from '@/lib/orders';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';

export function Attention({ title, children }: { title: string; children: ReactNode }) {
  const s = useStyles(styles);
  return (
    <View style={s.attention}>
      <Text size={14} weight="600">{title}</Text>
      {children}
    </View>
  );
}
export function AttentionRow({ order, text, action }: { order: Order; text: string; action: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Pressable onPress={() => openOrder(order)} accessibilityRole="button" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <AppImage src={order.service?.images?.[0]} style={{ width: 44, height: 44, borderRadius: 6 }} iconSize={18} />
        <View style={{ flex: 1 }}>
          <Text size={14} weight="500" numberOfLines={1}>{order.title}</Text>
          <Text size={12} color="textMuted" numberOfLines={1}>{text}</Text>
        </View>
      </Pressable>
      {action}
    </View>
  );
}

export function StatCard({ icon: Icon, label, value, onPress }: { icon: LucideIcon; label: string; value: string | number; onPress?: () => void }) {
  const s = useStyles(styles);
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={`${label}: ${value}`} style={({ pressed }) => [s.stat, pressed && { backgroundColor: colors.surfaceAlt }]}>
      <Icon size={18} color={colors.warning} />
      <Text size={20} weight="600">{value}</Text>
      <Text size={12} color="textMuted" numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export function OrderSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { colors } = useTheme();
  return <Input value={value} onChangeText={onChange} placeholder="Search orders" autoCorrect={false} left={<Search size={18} color={colors.placeholder} />} />;
}

const styles = (c: Colors) =>
  StyleSheet.create({
    attention: { gap: space.md, padding: space.lg, backgroundColor: c.warningBg, borderWidth: 1, borderColor: c.warningBorder, borderRadius: radius.md },
    stat: { flexGrow: 1, flexBasis: '30%', gap: 2, padding: space.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: radius.md },
  });
