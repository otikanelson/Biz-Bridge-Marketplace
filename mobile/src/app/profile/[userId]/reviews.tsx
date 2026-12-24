import { useLocalSearchParams } from 'expo-router';

import { ReviewList } from '@/components/services/ReviewList';

export default function ArtisanReviews() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  return <ReviewList of="artisan" id={userId} />;
}
