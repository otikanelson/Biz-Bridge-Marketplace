import { Text as RNText, type TextProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, type Colors, type FontWeight } from '@/theme/tokens';

export type AppTextProps = TextProps & {
  size?: number;
  weight?: FontWeight;
  color?: keyof Colors;
  center?: boolean;
};

/** All text goes through here so it uses the brand font and theme colours. */
export function Text({ size = 15, weight = '400', color = 'text', center, style, ...props }: AppTextProps) {
  const { colors } = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      {...props}
      style={[
        { fontFamily: fonts[weight], fontSize: size, lineHeight: Math.round(size * (size >= 20 ? 1.28 : 1.45)), color: colors[color] },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}

/** Screen and section titles, announced as headings. */
export const Heading = ({ size = 20, weight = '600', ...props }: AppTextProps) => (
  <Text accessibilityRole="header" size={size} weight={weight} {...props} />
);
