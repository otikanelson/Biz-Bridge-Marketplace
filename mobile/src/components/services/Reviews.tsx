import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Card';
import { Stars } from '@/components/ui/Stars';
import { Text } from '@/components/ui/Text';
import { plural, timeAgo } from '@/lib/format';
import { useStyles } from '@/theme/ThemeProvider';
import { space, type Colors } from '@/theme/tokens';
import type { PublicReview, ReviewPage } from '@/types';

export function ReviewSummary({ page }: { page: ReviewPage }) {
  const s = useStyles(styles);
  return (
    <View style={{ flexDirection: 'row', gap: space.xl, alignItems: 'center' }}>
      <View style={{ alignItems: 'center' }}>
        <Text size={34} weight="700">{page.average.toFixed(1)}</Text>
        <Stars value={page.average} size={14} />
        <Text size={12} color="textSubtle" style={{ marginTop: 2 }}>{plural(page.total, 'review')}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        {(['5', '4', '3', '2', '1'] as const).map((n) => (
          <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityLabel={`${n} stars: ${page.breakdown[n]}`}>
            <Text size={12} color="textSubtle" style={{ width: 10 }}>{n}</Text>
            <View style={s.track}><View style={[s.fill, { width: `${page.total ? (page.breakdown[n] / page.total) * 100 : 0}%` }]} /></View>
          </View>
        ))}
      </View>
    </View>
  );
}

export function ReviewItem({ review, showService }: { review: PublicReview; showService?: boolean }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Avatar src={review.author.profileImage} name={review.author.name} size={32} />
        <View style={{ flex: 1 }}>
          <Text size={14} weight="600">{review.author.name}</Text>
          <Text size={12} color="textSubtle">{timeAgo(review.createdAt)}</Text>
        </View>
        {review.author.isSample ? <Badge label="Sample" /> : null}
      </View>
      <Stars value={review.rating} size={14} />
      {review.comment ? <Text size={14}>{review.comment}</Text> : null}
      {showService ? <Text size={12} color="textSubtle">{review.serviceTitle}</Text> : null}
    </View>
  );
}

const styles = (c: Colors) =>
  StyleSheet.create({
    track: { flex: 1, height: 7, borderRadius: 4, backgroundColor: c.muted, overflow: 'hidden' },
    fill: { height: '100%', backgroundColor: c.star },
  });
