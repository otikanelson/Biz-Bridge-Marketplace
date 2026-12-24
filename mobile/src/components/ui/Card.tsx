import type { LucideIcon } from 'lucide-react-native';
import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import { Heading, Text } from './Text';

export function Card({ children, style, title }: { children: ReactNode; style?: StyleProp<ViewStyle>; title?: string }) {
  const s = useStyles(styles);
  return (
    <View style={[s.card, s.padded, style]}>
      {title ? <Heading size={16}>{title}</Heading> : null}
      {children}
    </View>
  );
}

type Tone = 'info' | 'warning' | 'danger' | 'success' | 'neutral';
/** A tinted box for things worth noticing. */
export function Notice({ tone = 'neutral', icon: Icon, children, action }: { tone?: Tone; icon?: LucideIcon; children: ReactNode; action?: ReactNode }) {
  const { colors: c } = useTheme();
  const s = useStyles(styles);
  const look = {
    info: [c.infoBg, c.infoBorder, 'info'], warning: [c.warningBg, c.warningBorder, 'warning'], danger: [c.dangerBg, c.dangerBorder, 'danger'],
    success: [c.successBg, c.successBorder, 'success'], neutral: [c.surfaceAlt, c.border, 'textMuted'],
  }[tone] as [string, string, keyof Colors];
  return (
    <View style={[s.notice, { backgroundColor: look[0], borderColor: look[1] }]} accessibilityRole={tone === 'danger' ? 'alert' : undefined}>
      {Icon ? <Icon size={18} color={c[look[2]]} style={{ marginTop: 1 }} /> : null}
      <View style={{ flex: 1, gap: space.sm }}>
        {typeof children === 'string' ? <Text size={13} color={look[2]}>{children}</Text> : children}
        {action}
      </View>
    </View>
  );
}

export type RowProps = { icon?: LucideIcon; title: string; subtitle?: string; onPress?: () => void; right?: ReactNode; danger?: boolean; last?: boolean };
/** One line of a settings-style list. Put several inside <RowGroup>. */
export function Row({ icon: Icon, title, subtitle, onPress, right, danger, last }: RowProps) {
  const { colors } = useTheme();
  const s = useStyles(styles);
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} style={({ pressed }) => [s.row, !last && s.rowLine, pressed && { backgroundColor: colors.surfaceAlt }]}>
      {Icon ? <Icon size={20} color={danger ? colors.danger : colors.textMuted} /> : null}
      <View style={{ flex: 1 }}>
        <Text weight="500" color={danger ? 'danger' : 'text'}>{title}</Text>
        {subtitle ? <Text size={13} color="textSubtle">{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <ChevronRight size={18} color={colors.placeholder} /> : null)}
    </Pressable>
  );
}
export function RowGroup({ title, children }: { title?: string; children: ReactNode }) {
  const s = useStyles(styles);
  return (
    <View style={{ gap: space.sm }}>
      {title ? <Text size={13} weight="600" color="textSubtle">{title}</Text> : null}
      <View style={s.card}>{children}</View>
    </View>
  );
}

export function Badge({ label, tone = 'gray' }: { label: string; tone?: 'gray' | 'green' | 'sky' | 'amber' | 'red' }) {
  const { colors: c } = useTheme();
  const [bg, text] = { gray: [c.muted, 'textMuted'], green: [c.successBg, 'success'], sky: [c.infoBg, 'info'], amber: [c.warningBg, 'warning'], red: [c.dangerBg, 'danger'] }[tone] as [string, keyof Colors];
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, alignSelf: 'flex-start' }}>
      <Text size={11} weight="600" color={text}>{label}</Text>
    </View>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, overflow: 'hidden' },
    padded: { padding: space.lg, gap: space.md },
    notice: { flexDirection: 'row', gap: space.sm, padding: space.md, borderWidth: 1, borderRadius: radius.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.lg, paddingVertical: space.sm },
    rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  });
