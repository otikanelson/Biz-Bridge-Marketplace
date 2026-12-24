import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEPLOYED_API = 'https://biz-bridge-marketplacebackend.vercel.app/api';

/** While developing, the API normally runs on the same computer as `expo start`. */
function developmentApi() {
  if (Platform.OS === 'web') return 'http://localhost:5000/api';
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:5000/api` : DEPLOYED_API;
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || (__DEV__ ? developmentApi() : DEPLOYED_API)).replace(/\/$/, '');
export const API_BASE_URL = API_URL.replace(/\/api$/, '');
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL || 'https://biz-bridge-marketplace.vercel.app').replace(/\/$/, '');
export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
