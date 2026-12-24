import { fonts } from '@/theme/tokens';
import { Input, type InputProps } from './Field';

/** Six digits. Phones offer the code from the message automatically. */
export function CodeInput({ onChangeText, ...props }: InputProps) {
  return (
    <Input
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      maxLength={6}
      placeholder="••••••"
      onChangeText={(v) => onChangeText?.(v.replace(/\D/g, '').slice(0, 6))}
      style={{ textAlign: 'center', fontSize: 24, letterSpacing: 10, fontFamily: fonts['600'], paddingVertical: 12 }}
      {...props}
    />
  );
}
