// Server data is cached by TanStack Query. The cache is saved on the phone, so screens you have
// already opened still show something with no connection.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { AppState, Platform } from 'react-native';

import { ApiError } from '@/api/client';

const DAY = 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 7 * DAY,
      // Retry when the server is unreachable or waking up, not when it said no.
      retry: (count, err) => count < 2 && err instanceof ApiError && (err.isNetwork || err.status >= 500),
    },
    mutations: { networkMode: 'always' }, // fail with a message instead of waiting silently
  },
});

export const persistOptions = {
  persister: createAsyncStoragePersister({ storage: AsyncStorage, key: 'bizzbridge.cache', throttleTime: 2000 }),
  maxAge: 7 * DAY,
  buster: '1',
};

export async function clearCache() {
  queryClient.clear();
  await persistOptions.persister.removeClient();
}

/** Refetch when the app comes back to the front or the connection returns. */
export function startQueryListeners() {
  const app = AppState.addEventListener('change', (state) => {
    if (Platform.OS !== 'web') focusManager.setFocused(state === 'active');
  });
  const network = Network.addNetworkStateListener((state) => {
    if (Platform.OS !== 'web') onlineManager.setOnline(state.isConnected !== false);
  });
  return () => {
    app.remove();
    network.remove();
  };
}
