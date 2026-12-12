/**
 * Email verification service
 * Pure functions for issuing and verifying email codes
 */

import crypto from 'crypto';
import { sendVerificationEmail } from './mail/index.js';

const EMAIL_CODE_TTL_MINUTES = parseInt(process.env.EMAIL_CODE_TTL_MINUTES || '10', 10);
const RESEND_COOLDOWN_SECONDS = 60;

// Error classes
export class EmailVerificationError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.statusCode = 400;
  }
}

export class ResendCooldownError extends EmailVerificationError {
  constructor(retryAfterSeconds) {
    super('RESEND_COOLDOWN', `Wait ${retryAfterSeconds} seconds before resending`);
    this.retryAfterSeconds = retryAfterSeconds;
    this.statusCode = 429;
  }
}

/**
 * Generate a 6-digit verification code
 * @returns {string} Zero-padded 6-digit code
 */
export function generateCode() {
  const code = crypto.randomInt(0, 1_000_000);
  return code.toString().padStart(6, '0');
}

/**
 * Hash a code using SHA-256
 * @param {string} code
 * @returns {string} Hex-encoded hash
 */
export function hashCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

/**
 * Issue a verification code to a user
 * @param {Object} user - User document (Mongoose)
 * @returns {Promise<{code: string}>}
 * @throws {ResendCooldownError} If called too soon after last send
 * @throws {Error} If mailer fails
 */
export async function issueCode(user) {
  if (!user || !user._id) {
    throw new Error('User object with _id is required');
  }

  // Check cooldown
  if (user.emailVerification?.lastSentAt) {
    const secondsSinceLastSend = Math.floor((Date.now() - user.emailVerification.lastSentAt.getTime()) / 1000);
    if (secondsSinceLastSend < RESEND_COOLDOWN_SECONDS) {
      const retryAfterSeconds = RESEND_COOLDOWN_SECONDS - secondsSinceLastSend;
      throw new ResendCooldownError(retryAfterSeconds);
    }
  }

  // Generate and hash code
  const code = generateCode();
  const codeHash = hashCode(code);

  // Update user document
  user.emailVerification = {
    codeHash,
    expiresAt: new Date(Date.now() + EMAIL_CODE_TTL_MINUTES * 60 * 1000),
    attempts: 0,
    lastSentAt: new Date(),
  };

  await user.save();

  // Send email
  await sendVerificationEmail(user, code);

  return { code };
}

/**
 * Verify a code submitted by a user
 * @param {Object} user - User document (Mongoose)
 * @param {string} submittedCode - The code user submitted
 * @returns {Promise<{success: true, user}>}
 * @throws {EmailVerificationError} If code is invalid
 */
export async function verifyCode(user, submittedCode) {
  if (!user || !user._id) {
    throw new Error('User object with _id is required');
  }

  if (!submittedCode) {
    throw new EmailVerificationError('NO_CODE', 'Verification code is required');
  }

  // Check if already verified
  if (user.emailVerifiedAt) {
    throw new EmailVerificationError('ALREADY_VERIFIED', 'This email is already verified');
  }

  // Check if code was ever issued
  if (!user.emailVerification?.codeHash) {
    throw new EmailVerificationError('NO_CODE_ISSUED', 'No verification code issued. Request one first.');
  }

  // Check if code is expired
  const now = new Date();
  if (now > user.emailVerification.expiresAt) {
    throw new EmailVerificationError('CODE_EXPIRED', 'Verification code has expired. Request a new one.');
  }

  // Check attempt limit
  if (user.emailVerification.attempts >= 5) {
    throw new EmailVerificationError('TOO_MANY_ATTEMPTS', 'Too many failed attempts. Request a new code.');
  }

  // Compare hashes (timing-safe)
  const submittedHash = hashCode(submittedCode);
  const storedHash = user.emailVerification.codeHash;

  let codesMatch = false;
  try {
    // Use timing-safe comparison to prevent timing attacks
    codesMatch = crypto.timingSafeEqual(Buffer.from(submittedHash), Buffer.from(storedHash));
  } catch (error) {
    // Buffers are different lengths, codes don't match
    codesMatch = false;
  }

  if (!codesMatch) {
    // Increment attempts
    user.emailVerification.attempts += 1;
    await user.save();
    throw new EmailVerificationError(
      'CODE_INVALID',
      `Invalid code. ${5 - user.emailVerification.attempts} attempts remaining.`
    );
  }

  // Success! Mark email as verified
  user.emailVerifiedAt = now;
  user.emailVerification = undefined; // Clear verification data
  await user.save();

  return { success: true, user };
}

export default {
  issueCode,
  verifyCode,
  generateCode,
  hashCode,
  EmailVerificationError,
  ResendCooldownError,
};
