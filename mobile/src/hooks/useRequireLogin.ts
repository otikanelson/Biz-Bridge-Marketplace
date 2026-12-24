import { router, usePathname } from 'expo-router';

import { useAuth } from '@/context/AuthContext';
import { paths } from '@/lib/nav';

/** if (!requireLogin()) return;  sends visitors to the login screen and back again afterwards. */
export function useRequireLogin() {
  const { isAuthenticated } = useAuth();
  const here = usePathname();
  return () => {
    if (!isAuthenticated) router.push(paths.login(here));
    return isAuthenticated;
  };
}
