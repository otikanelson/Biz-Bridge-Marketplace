import { router, useLocalSearchParams } from 'expo-router';
import { Flag, HandCoins, MapPin, Pencil, Share2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native';

import { StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { AdvertContent } from '@/components/services/AdvertContent';
import { FavouriteButton } from '@/components/services/FavouriteButton';
import { PricingBox } from '@/components/services/PricingBox';
import { ReviewItem, ReviewSummary } from '@/components/services/Reviews';
import { AppImage } from '@/components/ui/AppImage';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Notice } from '@/components/ui/Card';
import { Stars } from '@/components/ui/Stars';
import { ErrorState, Loading } from '@/components/ui/States';
import { Heading, Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useReviews, useService } from '@/hooks/queries';
import { addRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { WEB_URL } from '@/lib/config';
import { artisanName, listPrice } from '@/lib/format';
import { paths } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

function Gallery({ images, title }: { images: string[]; title: string }) {
  const { colors } = useTheme();
  const { width: screen } = useWindowDimensions();
  const width = Math.min(screen, 720);
  const [index, setIndex] = useState(0);
  const list = images.length ? images : [''];
  return (
    <View style={{ width, alignSelf: 'center' }}>
      <FlatList
        horizontal
        pagingEnabled
        data={list}
        keyExtractor={(x, i) => `${i}-${x}`}
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item, index: i }) => <AppImage src={item} accessibilityLabel={`${title}, photo ${i + 1} of ${list.length}`} style={{ width, height: width * 0.72 }} iconSize={48} />}
      />
      {list.length > 1 && (
        <View style={s.dots}>
          {list.map((_, i) => <View key={i} style={[s.dot, { backgroundColor: i === index ? colors.primary : 'rgba(255,255,255,0.65)' }]} />)}
        </View>
      )}
    </View>
  );
}

export default function ServiceDetail() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const { colors } = useTheme();
  const { user, isAuthenticated, isArtisan, needsVerification } = useAuth();
  const toast = useToast();
  const { data: service, error, isPending, refetch } = useService(serviceId);
  const reviews = useReviews('service', serviceId);
  const id = service?._id;
  useEffect(() => { if (id) addRecentlyViewed(id); }, [id]);

  if (!service) {
    return <Screen header={<StackHeader title="Service" />}>{isPending ? <Loading /> : <ErrorState error={error} onRetry={refetch} />}</Screen>;
  }
  const { artisan } = service;
  const mine = !!user && artisan?._id === user._id;
  const here = `/services/${serviceId}`;
  const request = () => {
    if (!isAuthenticated) return router.push(paths.login(here));
    if (isArtisan) return toast.error('Requests are sent from customer accounts. Sign in as a customer to request this service.');
    if (needsVerification) return router.push(paths.verifyEmail(here));
    router.push(paths.requestService(serviceId));
  };
  const share = () => Share.share({ message: `${service.title} by ${artisanName(artisan)} on bizzbridge\n${WEB_URL}${here}` }).catch(() => {});
  const firstReviews = reviews.data?.pages[0];
  const blocks = service.richContent?.enabled ? service.richContent.blocks : [];

  return (
    <Screen
      header={
        <StackHeader
          title={service.category}
          right={
            <View style={{ flexDirection: 'row', gap: space.lg }}>
              <FavouriteButton target={{ serviceId }} size={22} color={colors.onHeader} />
              <Pressable onPress={share} hitSlop={8} accessibilityRole="button" accessibilityLabel="Share"><Share2 size={21} color={colors.onHeader} /></Pressable>
            </View>
          }
        />
      }
      onRefresh={() => Promise.all([refetch(), reviews.refetch()])}
      footer={
        mine ? (
          <Button title="Edit your listing" icon={Pencil} onPress={() => router.push(paths.editService(serviceId))} style={{ flex: 1 }} />
        ) : (
          <>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Text size={12} color="textSubtle">{service.pricing.type === 'negotiate' ? 'Price' : 'Set by the artisan'}</Text>
              <Text weight="700" size={16} numberOfLines={1}>{listPrice(service)}</Text>
            </View>
            <Button title={service.isActive ? (service.pricing.type === 'negotiate' ? 'Request a quote' : 'Request this service') : 'Not available'} variant="primary" disabled={!service.isActive} onPress={request} />
          </>
        )
      }
    >
      <View style={{ marginTop: -space.lg, marginHorizontal: -space.lg }}><Gallery images={service.images ?? []} title={service.title} /></View>
      <View style={{ gap: 6 }}>
        <Heading size={22} weight="700">{service.title}</Heading>
        {service.ratings?.count ? <Stars value={service.ratings.average} count={service.ratings.count} /> : <Text size={13} color="textSubtle">No reviews yet</Text>}
        {service.isSample ? <Text size={12} color="textSubtle">Sample listing created for this demo. The artisan and reviews are not real.</Text> : null}
        {!service.isActive ? <Badge label="Paused" /> : null}
      </View>
      <PricingBox pricing={service.pricing} />
      <Card title="Description"><Text color="textMuted" style={{ lineHeight: 23 }}>{service.description}</Text></Card>
      {service.locations?.length ? (
        <Card title="Service areas">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {service.locations.map((l, i) => (
              <View key={i} style={[s.area, { backgroundColor: colors.background }]}>
                <MapPin size={13} color={colors.textSubtle} />
                <Text size={13} color="textMuted">{l.name || l.lga}{l.type === 'locality' && l.lga ? ` (${l.lga})` : ''}</Text>
              </View>
            ))}
          </View>
        </Card>
      ) : null}
      {artisan ? (
        <Card>
          <Pressable onPress={() => router.push(paths.profile(artisan._id))} accessibilityRole="button" accessibilityLabel={`View ${artisanName(artisan)}’s profile`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Avatar src={artisan.profileImage} name={artisanName(artisan)} size={52} />
            <View style={{ flex: 1 }}>
              <Text weight="600">{artisanName(artisan)}</Text>
              <Text size={13} color="textMuted">{[artisan.contactName, artisan.location?.lga].filter(Boolean).join(' · ')}</Text>
              {artisan.analytics?.totalReviews ? <Stars value={artisan.analytics.averageRating} count={artisan.analytics.totalReviews} size={13} /> : null}
            </View>
            <Text size={13} weight="600" color="link">View profile</Text>
          </Pressable>
        </Card>
      ) : null}
      {blocks.length > 0 && (
        <View style={{ gap: space.lg, marginTop: space.sm }}>
          <Heading size={20}>From the artisan</Heading>
          <AdvertContent blocks={blocks} />
        </View>
      )}
      {firstReviews?.total ? (
        <Card title="Reviews">
          <ReviewSummary page={firstReviews} />
          {firstReviews.reviews.slice(0, 3).map((r) => <View key={r._id} style={[s.review, { borderTopColor: colors.border }]}><ReviewItem review={r} /></View>)}
          {firstReviews.total > 3 && <Button title={`See all ${firstReviews.total} reviews`} onPress={() => router.push(paths.serviceReviews(serviceId))} />}
        </Card>
      ) : null}
      <Notice tone="warning" icon={HandCoins}>bizzbridge does not process payments. You arrange payment directly with the artisan.</Notice>
      {!mine && <Button title="Report this listing" icon={Flag} variant="link" onPress={() => router.push(isAuthenticated ? paths.report('service', serviceId) : paths.login(here))} />}
    </Screen>
  );
}

const s = StyleSheet.create({
  dots: { position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  area: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  review: { borderTopWidth: 1, paddingTop: space.md },
});
