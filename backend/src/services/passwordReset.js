// "Forgot password" with an emailed 6-digit code. Same rules as email verification:
// only a hash is stored, codes expire, and five wrong tries burn the code.
import crypto from 'crypto';
import { HttpError } from '../utils/http.js';
import { generateCode, hashCode } from './emailVerification.js';
import { sendEmail } from './mail/index.js';
import { getResetPasswordTemplate } from './mail/templates/resetPassword.js';

const TTL_MINUTES = 15;
const COOLDOWN_SECONDS = 60;
const MAX_ATTEMPTS = 5;
export const RESET_FIELDS =
  '+passwordReset.codeHash +passwordReset.expiresAt +passwordReset.attempts +passwordReset.lastSentAt';

const badCode = () => new HttpError(400, 'That code is wrong or has expired. Request a new one.', 'CODE_INVALID');

export async function issueResetCode(user) {
  const last = user.passwordReset?.lastSentAt;
  if (last && Date.now() - last.getTime() < COOLDOWN_SECONDS * 1000) return; // quietly: don't reveal the account exists

  const code = generateCode();
  user.passwordReset = {
    codeHash: hashCode(code),
    expiresAt: new Date(Date.now() + TTL_MINUTES * 60 * 1000),
    attempts: 0,
    lastSentAt: new Date(),
  };
  await user.save();

  const name = user.fullName || user.contactName || user.username;
  await sendEmail({
    to: user.email,
    ...getResetPasswordTemplate(name, code, TTL_MINUTES),
    purpose: 'reset_password',
    userId: user._id,
  });
}

/** Throws unless `code` is right. The caller sets the new password and saves. */
export async function consumeResetCode(user, code) {
  const r = user?.passwordReset;
  if (!r?.codeHash || r.expiresAt < new Date() || r.attempts >= MAX_ATTEMPTS) throw badCode();

  const matches = crypto.timingSafeEqual(Buffer.from(hashCode(code)), Buffer.from(r.codeHash));
  if (!matches) {
    user.passwordReset.attempts += 1;
    await user.save();
    throw badCode();
  }
  user.passwordReset = undefined;
}
