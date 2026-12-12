/**
 * Email service with pluggable providers
 *
 * To add a real email provider:
 * 1. Create backend/src/services/mail/providers/yourprovider.js
 * 2. Export an async send({ to, subject, text, html }) function
 * 3. Set MAIL_PROVIDER=yourprovider in .env
 * 4. Done!
 *
 * Example provider (Resend):
 *   export async function send({ to, subject, text, html }) {
 *     const response = await resend.emails.send({
 *       from: process.env.MAIL_FROM,
 *       to,
 *       subject,
 *       html,
 *     });
 *     return { success: true, messageId: response.id };
 *   }
 */

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { getVerifyEmailTemplate } from './templates/verifyEmail.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const MAIL_PROVIDER = process.env.MAIL_PROVIDER || 'demo';

// Validate provider on startup
let provider;
try {
  provider = await import(`./providers/${MAIL_PROVIDER}.js`);
} catch (error) {
  throw new Error(`[MAIL] Unknown provider "${MAIL_PROVIDER}". Available: demo, console. Error: ${error.message}`);
}

console.log(`[MAIL] Using provider: ${MAIL_PROVIDER}`);

/**
 * Send an email
 * @param {Object} options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.text - Plain text body
 * @param {string} options.html - HTML body (optional)
 * @param {string} options.purpose - Email purpose (e.g., 'verify_email')
 * @param {string} options.userId - User ID (for tracking)
 * @returns {Promise<{success: boolean, messageId?: string}>}
 */
export async function sendEmail({ to, subject, text, html, purpose, userId }) {
  if (!to || !subject || !text) {
    throw new Error('Email requires: to, subject, text');
  }

  const normalizedTo = to.toLowerCase().trim();

  try {
    const result = await provider.send({
      to: normalizedTo,
      subject,
      text,
      html,
      purpose,
      userId,
    });
    return result;
  } catch (error) {
    console.error(`[MAIL] Failed to send email to ${normalizedTo}:`, error.message);
    throw error;
  }
}

/**
 * Send a verification email
 * @param {Object} user - User object with email, fullName/contactName
 * @returns {Promise<{code: string, success: boolean}>}
 */
export async function sendVerificationEmail(user, code) {
  const name = user.fullName || user.contactName || user.username || 'User';
  const { subject, text, html } = getVerifyEmailTemplate(name, code);

  const result = await sendEmail({
    to: user.email,
    subject,
    text,
    html,
    purpose: 'verify_email',
    userId: user._id,
  });

  return { code, ...result };
}

export default {
  sendEmail,
  sendVerificationEmail,
};
