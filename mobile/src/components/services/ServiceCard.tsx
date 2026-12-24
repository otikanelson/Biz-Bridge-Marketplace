import { router } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppImage } from '@/components/ui/AppImage';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Card';
import { Stars } from '@/components/ui/Stars';
import { Text } from '@/components/ui/Text';
import { artisanName, listPrice, PRICING_LABEL } from '@/lib/format';
import { paths } from '@/lib/nav';
import { useStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, type Colors } from '@/theme/tokens';
import type { Person, ServiceWithArtisan } from '@/types';
import { FavouriteButton } from './FavouriteButton';

/** A search result. */
export function ServiceCard({ service }: { service: ServiceWithArtisan }) {
  const s = useStyles(styles);
  const { colors } = useTheme();
  const area = service.locations?.[0]?.lga ?? service.artisan?.location?.lga;
  return (
    <Pressable
      onPress={() => router.push(paths.service(service._id))}
      accessibilityRole="button"
      accessibilityLabel={`${service.title}, ${listPrice(service)}, by ${artisanName(service.artisan)}`}
      style={({ pressed }) => [s.card, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      <AppImage src={service.images?.[0]} style={s.image} />
      <View style={s.body}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Text size={15} weight="600" numberOfLines={2} style={{ flex: 1 }}>{service.title}</Text>
          <FavouriteButton target={{ serviceId: service._id }} />
        </View>
        <Text size={13} color="textMuted" numberOfLines={1}>{artisanName(service.artisan)}</Text>
        {service.ratings?.count ? <Stars value={service.ratings.average} count={service.ratings.count} size={14} /> : null}
        <Text size={15} weight="700">{listPrice(service)}</Text>
        <View style={s.meta}>
          <Text size={12} color="textSubtle">{PRICING_LABEL[service.pricing.type]}</Text>
          {area ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 1 }}>
              <MapPin size={12} color={colors.placeholder} />
              <Text size={12} color="textSubtle" numberOfLines={1} style={{ flexShrink: 1 }}>{area}</Text>
            </View>
          ) : null}
          {service.isSample ? <Badge label="Sample" /> : null}
        </View>
      </View>
    </Pressable>
  );
}

export function ArtisanRow({ artisan }: { artisan: Person }) {
  const s = useStyles(styles);
  const { colors } = useTheme();
  return (
    <Pressable onPress={() => router.push(paths.profile(artisan._id))} accessibilityRole="button" style={({ pressed }) => [s.card, s.artisan, pressed && { backgroundColor: colors.surfaceAlt }]}>
      <Avatar src={artisan.profileImage} name={artisanName(artisan)} size={52} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight="600">{artisanName(artisan)}</Text>
        <Text size={13} color="textMuted" numberOfLines={1}>
          {[artisan.professional?.specialties?.[0], artisan.location?.lga].filter(Boolean).join(' · ') || 'Lagos'}
        </Text>
        {artisan.analytics?.totalReviews ? <Stars value={artisan.analytics.averageRating} count={artisan.analytics.totalReviews} size={14} /> : null}
      </View>
      <FavouriteButton target={{ artisanId: artisan._id }} />
    </Pressable>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    card: { flexDirection: 'row', backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, overflow: 'hidden' },
    artisan: { alignItems: 'center', gap: space.md, padding: space.lg },
    image: { width: 124, minHeight: 148 },
    body: { flex: 1, padding: space.md, gap: 4 },
    meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm, rowGap: 4, marginTop: 'auto' },
  });
