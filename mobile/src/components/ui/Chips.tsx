import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useStyles } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import { Text } from './Text';

type Chip<T extends string> = { id: T; label: string; count?: number };
type Props<T extends string> = { options: readonly Chip<T>[]; value: T | readonly T[]; onChange: (id: T) => void; wrap?: boolean };

/** Filter pills. Scroll sideways by default; pass an array as value for multi-select. */
export function Chips<T extends string>({ options, value, onChange, wrap }: Props<T>) {
  const s = useStyles(styles);
  const isOn = (id: T) => (Array.isArray(value) ? value.includes(id) : value === id);
  const chips = options.map((o) => {
    const on = isOn(o.id);
    return (
      <Pressable key={o.id} onPress={() => onChange(o.id)} accessibilityRole="button" accessibilityState={{ selected: on }} hitSlop={4} style={[s.chip, on && s.on]}>
        <Text size={13} weight="500" color={on ? 'onInverse' : 'textMuted'}>
          {o.label}
          {o.count !== undefined ? `  ${o.count}` : ''}
        </Text>
      </Pressable>
    );
  });
  if (wrap) return <View style={s.wrap}>{chips}</View>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>{chips}</ScrollView>;
}

type Tab<T extends string> = Chip<T> & { highlight?: boolean };
/** Underlined tabs, like the website's dashboard sections. */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly Tab<T>[]; value: T; onChange: (id: T) => void }) {
  const s = useStyles(styles);
  return (
    <View style={s.tabs} accessibilityRole="tablist">
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <Pressable key={t.id} onPress={() => onChange(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[s.tab, on && s.tabOn]}>
            <Text size={14} weight={on ? '600' : '400'} color={on ? 'text' : 'textMuted'}>{t.label}</Text>
            {t.count !== undefined && (
              <View style={[s.count, t.highlight && t.count > 0 && s.countHot]}>
                <Text size={11} weight="600" color={t.highlight && t.count > 0 ? 'onPrimary' : 'textMuted'}>{t.count}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    row: { gap: space.sm, paddingRight: space.lg },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
    chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: c.borderStrong, backgroundColor: c.surface },
    on: { backgroundColor: c.inverse, borderColor: c.inverse },
    tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: c.border },
    tab: { flex: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
    tabOn: { borderBottomColor: c.primaryBorder },
    count: { minWidth: 20, paddingHorizontal: 5, paddingVertical: 1, borderRadius: radius.pill, backgroundColor: c.muted, alignItems: 'center' },
    countHot: { backgroundColor: c.primary },
  });
