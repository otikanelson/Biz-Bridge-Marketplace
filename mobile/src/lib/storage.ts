// The session token goes in the phone's Keychain / Keystore. Everything else is plain storage.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN = 'bizzbridge.token';

export const tokenStore = {
  get: () => (Platform.OS === 'web' ? AsyncStorage.getItem(TOKEN) : SecureStore.getItemAsync(TOKEN)),
  set: (token: string) =>
    Platform.OS === 'web' ? AsyncStorage.setItem(TOKEN, token) : SecureStore.setItemAsync(TOKEN, token),
  clear: () => (Platform.OS === 'web' ? AsyncStorage.removeItem(TOKEN) : SecureStore.deleteItemAsync(TOKEN)),
};

export async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export const writeJson = (key: string, value: unknown) =>
  (value === null ? AsyncStorage.removeItem(key) : AsyncStorage.setItem(key, JSON.stringify(value))).catch(() => {});
