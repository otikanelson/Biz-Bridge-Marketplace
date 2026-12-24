// Every piece of server data the screens read, in one place.
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as orders from '@/api/orders';
import * as services from '@/api/services';
import * as social from '@/api/social';
import * as users from '@/api/users';
import { useAuth } from '@/context/AuthContext';

export const keys = {
  home: ['home'] as const,
  services: (f: services.ServiceFilters) => ['services', f] as const,
  service: (id: string) => ['service', id] as const,
  myServices: ['my-services'] as const,
  profile: (id: string) => ['profile', id] as const,
  me: ['me'] as const,
  orders: ['orders'] as const,
  addresses: ['addresses'] as const,
  favourites: ['favourites'] as const,
  favouriteIds: ['favourites', 'ids'] as const,
  notifications: ['notifications'] as const,
  unread: ['unread'] as const,
  threads: ['threads'] as const,
  thread: (id: string) => ['thread', id] as const,
  blocked: ['blocked'] as const,
};

// Browsing
export const useHomeRails = () => useQuery({ queryKey: keys.home, queryFn: services.getHomeRails });
export const useFeatured = () =>
  useQuery({
    queryKey: [...keys.home, 'featured'],
    queryFn: services.getFeatured,
    // The same light shape as the other rails
    select: (list) => list.map((s) => ({ ...s, image: s.images?.[0], pricingType: s.pricing.type, basePrice: s.pricing.basePrice })),
  });
export const useServices = (filters: services.ServiceFilters) =>
  useInfiniteQuery({
    queryKey: keys.services(filters),
    queryFn: ({ pageParam }) => services.browseServices(filters, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
export const useService = (id: string) => useQuery({ queryKey: keys.service(id), queryFn: () => services.getService(id), enabled: !!id });
export const useReviews = (of: 'service' | 'artisan', id: string) =>
  useInfiniteQuery({
    queryKey: ['reviews', of, id],
    queryFn: ({ pageParam }) => (of === 'service' ? services.getServiceReviews(id, pageParam) : users.getArtisanReviews(id, pageParam)),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
    enabled: !!id,
  });
export const useProfile = (id: string) => useQuery({ queryKey: keys.profile(id), queryFn: () => users.getProfile(id), enabled: !!id });
export const useServicesByIds = (ids: string[]) =>
  useQuery({ queryKey: ['services-by-ids', ids], queryFn: () => services.getServicesByIds(ids), enabled: ids.length > 0, placeholderData: keepPreviousData });

// Your account
export const useMyProfile = () => useQuery({ queryKey: keys.me, queryFn: users.getMyProfile });
export const useMyServices = () => useQuery({ queryKey: keys.myServices, queryFn: services.getMyServices });
export const useAddresses = (enabled = true) => useQuery({ queryKey: keys.addresses, queryFn: users.getAddresses, enabled });
export const useBlocked = () => useQuery({ queryKey: keys.blocked, queryFn: users.getBlocked });

// Orders
export const useCustomerOrders = () =>
  useQuery({
    queryKey: [...keys.orders, 'customer'],
    queryFn: async () => {
      const [summary, requests, bookings] = await Promise.all([orders.getDashboardSummary(), orders.getMyRequests(), orders.getMyBookings()]);
      return { summary, requests, bookings };
    },
  });
export const useArtisanOrders = () =>
  useQuery({
    queryKey: [...keys.orders, 'artisan'],
    queryFn: async () => {
      const [summary, requests, bookings] = await Promise.all([orders.getDashboardSummary(), orders.getInbox(), orders.getMyWork()]);
      return { summary, requests, bookings };
    },
  });
export const useBooking = (id: string, enabled = true) =>
  useQuery({ queryKey: [...keys.orders, 'booking', id], queryFn: () => orders.getBooking(id), enabled });
export const useRequest = (id: string, enabled = true) =>
  useQuery({ queryKey: [...keys.orders, 'request', id], queryFn: () => orders.getRequest(id), enabled });

// Notifications and chat
export function useUnread() {
  const { isAuthenticated } = useAuth();
  return useQuery({ queryKey: keys.unread, queryFn: social.getUnread, enabled: isAuthenticated, refetchInterval: 60 * 1000 }).data;
}
export const useNotifications = () =>
  useInfiniteQuery({
    queryKey: keys.notifications,
    queryFn: ({ pageParam }) => social.getNotifications(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
  });
export const useThreads = () => useQuery({ queryKey: keys.threads, queryFn: social.getThreads, refetchInterval: 20 * 1000 });
export const useThread = (id: string) =>
  useQuery({ queryKey: keys.thread(id), queryFn: () => social.getThread(id), refetchInterval: 6 * 1000, staleTime: 0 });

// Favourites
export function useFavouriteIds() {
  const { isAuthenticated } = useAuth();
  return useQuery({ queryKey: keys.favouriteIds, queryFn: social.getFavouriteIds, enabled: isAuthenticated }).data;
}
export const useFavourites = () => useQuery({ queryKey: [...keys.favourites, 'list'], queryFn: social.getFavourites });

export function useToggleFavourite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ target, saved }: { target: social.FavouriteTarget; saved: boolean }) =>
      saved ? social.removeFavourite(target) : social.addFavourite(target),
    // Fill the heart immediately; put it back if the server says no.
    onMutate: async ({ target, saved }) => {
      await qc.cancelQueries({ queryKey: keys.favouriteIds });
      const before = qc.getQueryData<social.FavouriteIds>(keys.favouriteIds);
      const next = { serviceIds: [...(before?.serviceIds ?? [])], artisanIds: [...(before?.artisanIds ?? [])] };
      const [list, id] = 'serviceId' in target ? (['serviceIds', target.serviceId] as const) : (['artisanIds', target.artisanId] as const);
      next[list] = saved ? next[list].filter((x) => x !== id) : [...next[list], id];
      qc.setQueryData(keys.favouriteIds, next);
      return { before };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(keys.favouriteIds, ctx?.before),
    onSuccess: (ids) => {
      qc.setQueryData(keys.favouriteIds, { serviceIds: ids.serviceIds, artisanIds: ids.artisanIds });
      qc.invalidateQueries({ queryKey: [...keys.favourites, 'list'] });
    },
  });
}

/** After anything that changes requests, bookings or ratings. */
export function useRefreshOrders() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: keys.orders }),
      qc.invalidateQueries({ queryKey: keys.unread }),
      qc.invalidateQueries({ queryKey: keys.threads }),
    ]);
}
/** After an artisan changes a listing. */
export function useRefreshServices() {
  const qc = useQueryClient();
  return () =>
    Promise.all(
      [keys.myServices, keys.home, ['services'], ['service'], ['services-by-ids'], keys.orders, ['profile']].map((queryKey) =>
        qc.invalidateQueries({ queryKey }),
      ),
    );
}
