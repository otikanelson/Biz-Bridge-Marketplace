// Feature switches read from the environment. Read lazily so tests can change them.

/** 'required' (default): new accounts confirm their email with a 6-digit code.
 *  'off': accounts are treated as verified on signup (simplest local setup). */
export const emailVerificationMode = () =>
  (process.env.EMAIL_VERIFICATION || 'required').toLowerCase() === 'off' ? 'off' : 'required';

export const demoLoginEnabled = () => process.env.DEMO_LOGIN_ENABLED === 'true';

export const mailProvider = () => process.env.MAIL_PROVIDER || 'demo';
