// Feature switches read from the environment. Read lazily so tests can change them.

/** 'required' (default): new accounts confirm their email with a 6-digit code.
 *  'off': accounts are treated as verified on signup (simplest local setup). */
export const emailVerificationMode = () =>
  (process.env.EMAIL_VERIFICATION || 'required').toLowerCase() === 'off' ? 'off' : 'required';

export const demoLoginEnabled = () => process.env.DEMO_LOGIN_ENABLED === 'true';

export const mailProvider = () => process.env.MAIL_PROVIDER || 'demo';

/** The demo inbox can only be read while logged in, so a reset code sent there would never be seen. */
export const passwordResetEnabled = () => mailProvider() !== 'demo';

/** Lets you ask people to update the mobile app, or pause it, without a new release. */
export const mobileConfig = () => ({
  minVersion: process.env.MOBILE_MIN_VERSION || '1.0.0',
  latestVersion: process.env.MOBILE_LATEST_VERSION || '1.0.0',
  maintenance: process.env.MOBILE_MAINTENANCE === 'true',
  storeUrl: {
    android: process.env.MOBILE_PLAY_STORE_URL || null,
    ios: process.env.MOBILE_APP_STORE_URL || null,
  },
});
