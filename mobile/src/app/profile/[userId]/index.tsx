import { router, useLocalSearchParams } from 'expo-router';
import { Ban, Flag, Globe, MapPin, MessageCircle, Phone, Share2, UserPen } from 'lucide-react-native';
import { Linking, Share, View } from 'react-native';

import { blockUser } from '@/api/users';
import { HeaderButton, StackHeader } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { FavouriteButton } from '@/components/services/FavouriteButton';
import { ReviewItem } from '@/components/services/Reviews';
import { ServiceCard } from '@/components/services/ServiceCard';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Notice, Row, RowGroup } from '@/components/ui/Card';
import { Stars } from '@/components/ui/Stars';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';
import { Heading, Text } from '@/components/ui/Text';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useProfile, useReviews } from '@/hooks/queries';
import { useRequireLogin } from '@/hooks/useRequireLogin';
import { WEB_URL } from '@/lib/config';
import { confirm } from '@/lib/confirm';
import { artisanName, monthYear, whatsappNumber } from '@/lib/format';
import { paths } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function PublicProfile() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { colors } = useTheme();
  const { user, isDemo } = useAuth();
  const toast = useToast();
  const requireLogin = useRequireLogin();
  const { data, error, isPending, refetch } = useProfile(userId);
  const isArtisan = data?.user.role === 'artisan';
  const reviews = useReviews('artisan', isArtisan ? userId : '');
  if (!data) return <Screen header={<StackHeader title="Profile" />}>{isPending ? <Loading /> : <ErrorState error={error} onRetry={refetch} />}</Screen>;

  const p = data.user;
  const mine = user?._id === p._id;
  const name = isArtisan ? artisanName(p) : p.fullName || p.username || 'Customer';
  const open = (url: string) => Linking.openURL(url).catch(() => toast.error('Couldn’t open that on this phone.'));
  const share = () => Share.share({ message: `${name} on bizzbridge\n${WEB_URL}/profile/${userId}` }).catch(() => {});
  const block = async () => {
    if (!requireLogin()) return;
    if (!(await confirm(`Block ${name}?`, 'You won’t be able to message each other or send each other requests. You can undo this in Settings.', 'Block'))) return;
    try {
      toast.success((await blockUser(userId)).message);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const latest = reviews.data?.pages[0];
  const social = p.business?.socialMedia;

  return (
    <Screen
      header={
        <StackHeader
          title={isArtisan ? 'Artisan' : 'Profile'}
          right={
            <View style={{ flexDirection: 'row', gap: space.lg }}>
              {isArtisan && !mine ? <FavouriteButton target={{ artisanId: userId }} size={22} color={colors.onHeader} /> : null}
              <HeaderButton onPress={share} label="Share"><Share2 size={21} color={colors.onHeader} /></HeaderButton>
            </View>
          }
        />
      }
      onRefresh={() => Promise.all([refetch(), isArtisan ? reviews.refetch() : null])}
    >
      <Card>
        <View style={{ flexDirection: 'row', gap: space.lg, alignItems: 'center' }}>
          <Avatar src={p.profileImage} name={name} size={76} />
          <View style={{ flex: 1, gap: 3 }}>
            <Heading size={20}>{name}</Heading>
            {isArtisan && p.contactName && p.contactName !== name ? <Text size={14} color="textMuted">{p.contactName}</Text> : null}
            {p.analytics?.totalReviews ? <Stars value={p.analytics.averageRating} count={p.analytics.totalReviews} /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <MapPin size={14} color={colors.placeholder} />
              <Text size={13} color="textSubtle">{p.location?.lga ? `${p.location.lga}, Lagos` : 'Lagos'}</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {p.isSample ? <Badge label="Sample artisan" /> : null}
              {p.isEmailVerified ? <Badge label="Email verified" tone="green" /> : null}
            </View>
          </View>
        </View>
        {mine ? (
          <Button title="Edit profile" icon={UserPen} onPress={() => router.push(paths.editProfile)} />
        ) : isArtisan && (p.phoneNumber || p.whatsappNumber) ? (
          user ? (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {p.phoneNumber ? <Button title="Call" icon={Phone} onPress={() => open(`tel:${p.phoneNumber}`)} style={{ flex: 1 }} /> : null}
              {p.whatsappNumber ? <Button title="WhatsApp" icon={MessageCircle} onPress={() => open(`https://wa.me/${whatsappNumber(p.whatsappNumber!)}`)} style={{ flex: 1 }} /> : null}
            </View>
          ) : (
            <Button title="Sign in to contact" onPress={() => requireLogin()} />
          )
        ) : null}
      </Card>
      {p.isSample ? <Notice>This is a sample artisan made for the demo, so the contact details aren’t real.</Notice> : null}
      {isArtisan && (
        <>
          <Card title="About">
            <Text color="textMuted">{p.businessDescription || 'No description yet.'}</Text>
            {p.professional?.experience ? <Text color="textMuted">{p.professional.experience}</Text> : null}
            {p.professional?.specialties?.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{p.professional.specialties.map((x) => <Badge key={x} label={x} tone="red" />)}</View>
            ) : null}
            <Text size={13} color="textSubtle">
              {[p.business?.yearEstablished && `Working since ${p.business.yearEstablished}`, `On bizzbridge since ${monthYear(p.createdAt)}`].filter(Boolean).join(' · ')}
            </Text>
          </Card>
          <Heading size={18}>Services</Heading>
          {data.services.length ? data.services.map((x) => <ServiceCard key={x._id} service={{ ...x, artisan: p }} />) : <EmptyState title="No services yet" />}
          {latest?.total ? (
            <Card title="Recent reviews">
              {latest.reviews.slice(0, 3).map((r) => <ReviewItem key={r._id} review={r} showService />)}
              {latest.total > 3 && <Button title={`See all ${latest.total} reviews`} onPress={() => router.push(paths.artisanReviews(userId))} />}
            </Card>
          ) : null}
          {p.business?.websiteURL || social?.instagram ? (
            <RowGroup title="Links">
              {p.business?.websiteURL ? <Row icon={Globe} title="Website" subtitle={p.business.websiteURL} onPress={() => open(p.business!.websiteURL!)} last={!social?.instagram} /> : null}
              {social?.instagram ? <Row icon={Globe} title="Instagram" subtitle={`@${social.instagram.replace('@', '')}`} onPress={() => open(`https://instagram.com/${social.instagram!.replace('@', '')}`)} last /> : null}
            </RowGroup>
          ) : null}
        </>
      )}
      {!mine && (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.xl }}>
          <Button title="Report" icon={Flag} variant="link" onPress={() => requireLogin() && router.push(paths.report('user', userId))} />
          {!isDemo && <Button title="Block" icon={Ban} variant="link" onPress={block} />}
        </View>
      )}
    </Screen>
  );
}
