// The home page's sideways-scrolling rows and their cards.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ChevronRight, Star } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppImage } from '@/components/ui/AppImage';
import { Skeleton } from '@/components/ui/States';
import { Heading, Text } from '@/components/ui/Text';
import { artisanName, plural, railPrice } from '@/lib/format';
import { paths } from '@/lib/nav';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import type { RailService } from '@/types';

export function Rail({ title, children, onSeeAll }: { title: string; children: ReactNode; onSeeAll?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: space.md }}>
      <View style={s.head}>
        <Heading size={18} style={{ flex: 1 }}>{title}</Heading>
        {onSeeAll ? (
          <Pressable onPress={onSeeAll} hitSlop={10} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text size={13} weight="600" color="link">See all</Text>
            <ChevronRight size={16} color={colors.link} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>{children}</ScrollView>
    </View>
  );
}

const RatingLabel = ({ value, light }: { value?: number; light?: boolean }) => {
  const { colors } = useTheme();
  return value ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      <Star size={13} color={colors.star} fill={colors.star} />
      <Text size={12} weight="600" color={light ? 'onHeader' : 'textMuted'}>{value.toFixed(1)}</Text>
    </View>
  ) : null;
};

const open = (id: string) => router.push(paths.service(id));

export function HeroCard({ service, badge }: { service: RailService; badge?: string }) {
  const c = useStyles(styles);
  return (
    <Pressable onPress={() => open(service._id)} accessibilityRole="button" accessibilityLabel={`${service.title}, ${railPrice(service)}`} style={c.hero}>
      <AppImage src={service.image} style={StyleSheet.absoluteFill} iconSize={48} />
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.88)']} locations={[0.25, 0.85]} style={StyleSheet.absoluteFill} />
      {badge ? <View style={c.badge}><Text size={11} weight="700" color="onBrand">{badge}</Text></View> : null}
      <View style={c.heroText}>
        <Text size={12} weight="600" style={{ color: '#fbbf24' }}>{service.category}</Text>
        <Text size={17} weight="600" color="onHeader" numberOfLines={2}>{service.title}</Text>
        <Text size={13} color="onHeader" numberOfLines={1} style={{ opacity: 0.9 }}>by {artisanName(service.artisan)}</Text>
        <View style={c.between}>
          <Text size={16} weight="700" color="onHeader">{railPrice(service)}</Text>
          <RatingLabel value={service.ratings?.average} light />
        </View>
      </View>
    </Pressable>
  );
}

export function CategoryCard({ category, image, count }: { category: string; image?: string | null; count: number }) {
  const c = useStyles(styles);
  return (
    <Pressable onPress={() => router.push(paths.services({ category }))} accessibilityRole="button" accessibilityLabel={`${category}, ${plural(count, 'service')}`} style={c.category}>
      <AppImage src={image} style={{ width: '100%', height: 96 }} />
      <View style={{ padding: space.md, gap: 2 }}>
        <Text size={14} weight="600" numberOfLines={1}>{category}</Text>
        <Text size={12} color="textSubtle">{plural(count, 'service')}</Text>
      </View>
    </Pressable>
  );
}

export function MiniCard({ service }: { service: RailService }) {
  const c = useStyles(styles);
  return (
    <Pressable onPress={() => open(service._id)} accessibilityRole="button" accessibilityLabel={`${service.title}, ${railPrice(service)}`} style={c.mini}>
      <AppImage src={service.image} style={{ width: '100%', height: 120 }} />
      <View style={{ padding: space.md, gap: 4, flex: 1 }}>
        <Text size={11} weight="600" color="textSubtle" numberOfLines={1}>{service.category}</Text>
        <Text size={14} weight="600" numberOfLines={2}>{service.title}</Text>
        <View style={[c.between, { marginTop: 'auto' }]}>
          <Text size={13} weight="700" numberOfLines={1} style={{ flexShrink: 1 }}>{railPrice(service)}</Text>
          <RatingLabel value={service.ratings?.average} />
        </View>
      </View>
    </Pressable>
  );
}

export function RailSkeleton({ big }: { big?: boolean }) {
  return (
    <View style={{ gap: space.md, paddingHorizontal: space.lg, overflow: 'hidden' }}>
      <Skeleton width={160} height={20} />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        {[0, 1, 2].map((i) => <Skeleton key={i} width={big ? 270 : 170} height={big ? 270 : 210} style={{ borderRadius: radius.md }} />)}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg },
  row: { paddingHorizontal: space.lg, gap: space.md },
});
const styles = (c: Colors) =>
  StyleSheet.create({
    hero: { width: 270, height: 270, borderRadius: radius.md, overflow: 'hidden', backgroundColor: c.muted },
    heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.lg, gap: 4 },
    badge: { position: 'absolute', top: space.md, right: space.md, backgroundColor: c.dangerSolid, borderRadius: 4, paddingHorizontal: 10, paddingVertical: 4 },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
    category: { width: 160, borderRadius: radius.md, overflow: 'hidden', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    mini: { width: 170, minHeight: 226, borderRadius: radius.md, overflow: 'hidden', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  });
