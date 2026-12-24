// Sends push messages through Expo's push service. No SDK needed: it is one HTTP call.
// https://docs.expo.dev/push-notifications/sending-notifications/
import User from '../models/user.js';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const TIMEOUT_MS = 3000;

export const isExpoPushToken = (token) =>
  typeof token === 'string' && /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/.test(token);

/** Never throws: a failed push must not fail the action that caused it. */
export async function sendPush(userId, { title, body, data }) {
  try {
    const user = await User.findById(userId).select('+pushTokens');
    const tokens = (user?.pushTokens || []).map((t) => t.token);
    if (!tokens.length || process.env.NODE_ENV === 'test') return { sent: 0 };

    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (process.env.EXPO_ACCESS_TOKEN) headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;

    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify(tokens.map((to) => ({ to, title, body, data, sound: 'default', channelId: 'default' }))),
    });
    const { data: tickets = [] } = await res.json();

    // Phones that uninstalled the app: forget them.
    const gone = tokens.filter((_, i) => tickets[i]?.details?.error === 'DeviceNotRegistered');
    if (gone.length) await User.updateOne({ _id: userId }, { $pull: { pushTokens: { token: { $in: gone } } } });
    return { sent: tokens.length - gone.length };
  } catch (err) {
    console.error('[PUSH] Could not send:', err.message);
    return { sent: 0 };
  }
}
