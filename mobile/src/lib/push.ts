// Push notifications. The native module is loaded on demand because Expo Go on Android no longer
// includes remote push and complains when it is imported.
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { registerDevice, unregisterDevice } from '@/api/social';
import { readJson, writeJson } from './storage';

const KEY = 'bizzbridge.pushToken';
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;

export const pushSupported = Platform.OS !== 'web' && !isExpoGo && Device.isDevice && !!projectId;

type Notifications = typeof import('expo-notifications');
export const loadNotifications = async (): Promise<Notifications | null> =>
  Platform.OS === 'web' || isExpoGo ? null : import('expo-notifications');

export type PushResult = 'on' | 'denied' | 'unsupported';

/** Asks for permission if needed (`prompt`) and tells the server about this phone. */
export async function enablePush(prompt: boolean): Promise<PushResult> {
  if (!pushSupported) return 'unsupported';
  const N = await loadNotifications();
  if (!N) return 'unsupported';
  if (Platform.OS === 'android') {
    await N.setNotificationChannelAsync('default', { name: 'Requests, bookings and messages', importance: N.AndroidImportance.HIGH });
  }
  let { granted, canAskAgain } = await N.getPermissionsAsync();
  if (!granted && prompt && canAskAgain) ({ granted } = await N.requestPermissionsAsync());
  if (!granted) return 'denied';

  const { data: token } = await N.getExpoPushTokenAsync({ projectId });
  await registerDevice(token, Platform.OS);
  await writeJson(KEY, token);
  return 'on';
}

export async function disablePush() {
  const token = await readJson<string>(KEY);
  if (!token) return;
  await writeJson(KEY, null);
  await unregisterDevice(token).catch(() => {});
}
export const isPushOn = async () => !!(await readJson<string>(KEY));
