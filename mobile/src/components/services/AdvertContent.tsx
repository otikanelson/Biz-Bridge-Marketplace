// Renders the blocks an artisan put together in the advert builder.
import {
  Award, CircleCheck, Clock, Hammer, Heart, Leaf, Package, Palette, Ruler, Shield, Sparkles, Star, Truck, Users, Wrench, Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppImage } from '@/components/ui/AppImage';
import { Heading, Text } from '@/components/ui/Text';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import type { AdvertBlock, IconName } from '@/types';

export const ADVERT_ICONS: Record<IconName, LucideIcon> = {
  hammer: Hammer, ruler: Ruler, truck: Truck, shield: Shield, clock: Clock, award: Award, leaf: Leaf, sparkles: Sparkles,
  palette: Palette, wrench: Wrench, star: Star, heart: Heart, 'check-circle': CircleCheck, zap: Zap, package: Package, users: Users,
};

function Block({ block }: { block: AdvertBlock }) {
  const s = useStyles(styles);
  const { colors } = useTheme();
  switch (block.type) {
    case 'banner':
      return <AppImage src={block.data.image} accessibilityLabel={block.data.alt} style={s.wide} />;
    case 'heading':
      return (
        <View style={{ gap: 4 }}>
          <Heading size={22} weight="800">{block.data.title}</Heading>
          {block.data.subtitle ? <Text color="textMuted">{block.data.subtitle}</Text> : null}
        </View>
      );
    case 'featureStrip':
      return (
        <View style={s.features}>
          {(block.data.items ?? []).map((item, i) => {
            const Icon = ADVERT_ICONS[item.icon] ?? Star;
            return (
              <View key={i} style={s.feature}>
                <Icon size={24} color={colors.brandText} />
                <Text weight="700" size={14}>{item.title}</Text>
                <Text size={13} color="textMuted">{item.text}</Text>
              </View>
            );
          })}
        </View>
      );
    case 'imageText': {
      const image = <AppImage key="i" src={block.data.image} accessibilityLabel={block.data.alt} style={s.wide} />;
      const text = (
        <View key="t" style={{ gap: 4 }}>
          <Heading size={18} weight="700">{block.data.title}</Heading>
          <Text color="textMuted">{block.data.text}</Text>
        </View>
      );
      // Side by side on the website; one above the other on a phone.
      return <View style={{ gap: space.md }}>{block.data.imagePosition === 'right' ? [text, image] : [image, text]}</View>;
    }
    case 'gallery':
      return (
        <View style={s.gallery}>
          {(block.data.images ?? []).map((img, i) => <AppImage key={i} src={img.image} accessibilityLabel={img.alt} style={s.tile} />)}
        </View>
      );
    default:
      return null;
  }
}

export function AdvertContent({ blocks }: { blocks: AdvertBlock[] }) {
  return (
    <View style={{ gap: space.xl }}>
      {[...blocks].sort((a, b) => a.order - b.order).map((b) => <Block key={b.id} block={b} />)}
    </View>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    wide: { width: '100%', height: 200, borderRadius: radius.lg },
    features: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: radius.lg, padding: space.sm },
    feature: { width: '50%', padding: space.md, gap: 4 },
    gallery: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
    tile: { flexGrow: 1, flexBasis: '45%', height: 150, borderRadius: radius.lg },
  });
