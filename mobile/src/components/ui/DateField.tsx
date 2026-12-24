// A small calendar, so picking a date looks and works the same on every phone.
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { dayMonth, isoDay, monthYear } from '@/lib/format';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import { Field } from './Field';
import { Sheet } from './Sheet';
import { Text } from './Text';

type Props = { label: string; value: string; onChange: (isoDate: string) => void; error?: string };
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Value is YYYY-MM-DD. Days before today can't be picked. */
export function DateField({ label, value, onChange, error }: Props) {
  const { colors } = useTheme();
  const s = useStyles(styles);
  const [open, setOpen] = useState(false);
  const today = isoDay(new Date());
  const [month, setMonth] = useState(() => { const d = new Date(value || Date.now()); return new Date(d.getFullYear(), d.getMonth(), 1); });

  const lead = (month.getDay() + 6) % 7; // Monday first
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  while (cells.length % 7) cells.push(null);
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const canGoBack = isoDay(month) > today.slice(0, 7) + '-01';

  return (
    <Field label={label} error={error}>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}${value ? `, ${dayMonth(`${value}T12:00:00`)}` : ''}`} style={[s.box, !!error && { borderColor: colors.danger }]}>
        <CalendarDays size={18} color={colors.textSubtle} />
        <Text color={value ? 'text' : 'placeholder'}>{value ? dayMonth(`${value}T12:00:00`) : 'Pick a date'}</Text>
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <View>
          <View style={s.nav}>
            <Pressable onPress={() => move(-1)} disabled={!canGoBack} hitSlop={12} accessibilityLabel="Previous month" style={!canGoBack && { opacity: 0.3 }}>
              <ChevronLeft size={24} color={colors.text} />
            </Pressable>
            <Text weight="600">{monthYear(month)}</Text>
            <Pressable onPress={() => move(1)} hitSlop={12} accessibilityLabel="Next month"><ChevronRight size={24} color={colors.text} /></Pressable>
          </View>
          <View style={s.grid}>
            {WEEK.map((d) => <View key={d} style={s.cell}><Text size={12} color="textSubtle">{d}</Text></View>)}
            {cells.map((d, i) => {
              if (!d) return <View key={i} style={s.cell} />;
              const iso = isoDay(d);
              const past = iso < today;
              const on = iso === value;
              return (
                <Pressable
                  key={i}
                  disabled={past}
                  onPress={() => { onChange(iso); setOpen(false); }}
                  accessibilityRole="button"
                  accessibilityLabel={dayMonth(d)}
                  accessibilityState={{ selected: on, disabled: past }}
                  style={s.cell}
                >
                  <View style={[s.day, iso === today && { borderColor: colors.borderStrong }, on && { backgroundColor: colors.primary }]}>
                    <Text weight={on ? '700' : '400'} color={on ? 'onPrimary' : past ? 'placeholder' : 'text'} style={past && { opacity: 0.5 }}>{d.getDate()}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Sheet>
    </Field>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    box: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 46, paddingHorizontal: 12, borderWidth: 1, borderColor: c.borderStrong, borderRadius: radius.md, backgroundColor: c.surface },
    nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    cell: { width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' },
    day: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  });
