import { Check, ChevronDown, Search } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import { Field, Input } from './Field';
import { Sheet } from './Sheet';
import { Text } from './Text';

export type Option<T extends string = string> = { value: T; label: string };
type Props<T extends string> = {
  label?: string;
  title?: string;
  value: T | '';
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  error?: string;
  optional?: boolean;
};

export function Select<T extends string>({ label, title, value, options, onChange, placeholder = 'Choose…', error, optional }: Props<T>) {
  const [open, setOpen] = useState(false);
  const { colors } = useTheme();
  const s = useStyles(styles);
  const current = options.find((o) => o.value === value)?.label;
  return (
    <Field label={label} error={error} optional={optional}>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="combobox"
        accessibilityLabel={`${label ?? title ?? placeholder}${current ? `, ${current}` : ''}`}
        style={[s.box, !!error && { borderColor: colors.danger }]}
      >
        <Text style={{ flex: 1 }} color={current ? 'text' : 'placeholder'} numberOfLines={1}>{current ?? placeholder}</Text>
        <ChevronDown size={18} color={colors.textSubtle} />
      </Pressable>
      <OptionSheet open={open} title={title ?? label ?? placeholder} value={value} options={options} onClose={() => setOpen(false)} onChange={onChange} />
    </Field>
  );
}

type SheetProps<T extends string> = Pick<Props<T>, 'value' | 'options' | 'onChange'> & { open: boolean; title: string; onClose: () => void };

export function OptionSheet<T extends string>({ open, title, value, options, onClose, onChange }: SheetProps<T>) {
  const [query, setQuery] = useState('');
  const { colors } = useTheme();
  const s = useStyles(styles);
  const shown = query ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase())) : options;
  const close = () => { setQuery(''); onClose(); };
  return (
    <Sheet open={open} onClose={close} title={title} scroll={false}>
      {options.length > 10 && (
        <View style={{ padding: space.lg, paddingBottom: space.sm }}>
          <Input value={query} onChangeText={setQuery} placeholder="Search" autoCorrect={false} left={<Search size={18} color={colors.placeholder} />} />
        </View>
      )}
      <FlatList
        data={shown}
        keyExtractor={(o) => o.value}
        keyboardShouldPersistTaps="handled"
        style={{ flexShrink: 1 }}
        ListEmptyComponent={<Text center color="textSubtle" style={{ padding: space.xl }}>No matches</Text>}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => { onChange(item.value); close(); }}
            accessibilityRole="menuitem"
            accessibilityState={{ selected: item.value === value }}
            style={({ pressed }) => [s.option, pressed && { backgroundColor: colors.surfaceAlt }]}
          >
            <Text style={{ flex: 1 }} weight={item.value === value ? '600' : '400'}>{item.label}</Text>
            {item.value === value && <Check size={18} color={colors.warning} />}
          </Pressable>
        )}
      />
    </Sheet>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    box: {
      flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 46, paddingHorizontal: 12, borderWidth: 1,
      borderColor: c.borderStrong, borderRadius: radius.md, backgroundColor: c.surface,
    },
    option: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: space.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  });
