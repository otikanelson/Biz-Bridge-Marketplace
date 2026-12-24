import { Redirect, useLocalSearchParams } from 'expo-router';

import { paths } from '@/lib/nav';

/** The website answers on /user/:id too. */
export default function UserAlias() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  return <Redirect href={paths.profile(userId)} />;
}
