// Labelled inputs with hints and errors.
import { Eye, EyeOff } from 'lucide-react-native';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space, type Colors } from '@/theme/tokens';
import { Text } from './Text';

type FieldProps = { label?: string; hint?: string; error?: string; optional?: boolean; children: ReactNode };

export function Field({ label, hint, error, optional, children }: FieldProps) {
  return (
    <View>
      {label ? (
        <Text size={14} weight="500" style={{ marginBottom: 6 }}>
          {label}
          {optional ? <Text size={14} color="textSubtle"> (optional)</Text> : null}
        </Text>
      ) : null}
      {children}
      {error ? (
        <Text size={12} color="danger" style={{ marginTop: 4 }} accessibilityLiveRegion="polite">{error}</Text>
      ) : hint ? (
        <Text size={12} color="textSubtle" style={{ marginTop: 4 }}>{hint}</Text>
      ) : null}
    </View>
  );
}

export type InputProps = ComponentProps<typeof TextInput> & Omit<FieldProps, 'children'> & { right?: ReactNode; left?: ReactNode };

export function Input({ label, hint, error, optional, right, left, style, multiline, ref, ...props }: InputProps) {
  const { colors, isDark } = useTheme();
  const s = useStyles(styles);
  const [focused, setFocused] = useState(false);
  return (
    <Field label={label} hint={hint} error={error} optional={optional}>
      <View style={[s.box, multiline && s.multiline, focused && s.focused, !!error && s.error]}>
        {left}
        <TextInput
          ref={ref}
          accessibilityLabel={label ?? props.placeholder}
          placeholderTextColor={colors.placeholder}
          keyboardAppearance={isDark ? 'dark' : 'light'}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          maxFontSizeMultiplier={1.4}
          {...props}
          onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
          style={[s.input, multiline && s.inputMultiline, style]}
        />
        {right}
      </View>
    </Field>
  );
}

export function PasswordInput(props: InputProps) {
  const { colors } = useTheme();
  const [show, setShow] = useState(false);
  const Icon = show ? EyeOff : Eye;
  return (
    <Input
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="current-password"
      {...props}
      secureTextEntry={!show}
      right={
        <Pressable onPress={() => setShow((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'}>
          <Icon size={20} color={colors.textSubtle} />
        </Pressable>
      }
    />
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    box: {
      flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 46, paddingHorizontal: 12,
      borderWidth: 1, borderColor: c.borderStrong, borderRadius: radius.md, backgroundColor: c.surface,
    },
    multiline: { alignItems: 'flex-start' },
    focused: { borderColor: c.primaryBorder },
    error: { borderColor: c.danger },
    // outlineWidth only matters on the web, where the box already shows focus
    input: { flex: 1, minWidth: 0, paddingVertical: 10, fontFamily: fonts['400'], fontSize: 15, color: c.text, outlineWidth: 0 },
    inputMultiline: { minHeight: 96 },
  });
