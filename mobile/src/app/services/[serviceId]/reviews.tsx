import { useLocalSearchParams } from 'expo-router';

import { ReviewList } from '@/components/services/ReviewList';

export default function ServiceReviews() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  return <ReviewList of="service" id={serviceId} />;
}
