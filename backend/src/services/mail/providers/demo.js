/**
 * Demo email provider: saves emails to the database (EmailMessage collection)
 * Used for portfolio demos where real email isn't available
 */

import EmailMessage from '../../../models/emailMessage.js';

export async function send({ to, subject, text, html, purpose, userId }) {
  if (!userId) {
    throw new Error('userId is required for demo provider');
  }

  try {
    const message = new EmailMessage({
      to: to.toLowerCase(),
      subject,
      text,
      html,
      purpose: purpose || 'verify_email',
      user: userId,
    });

    await message.save();
    return { success: true, messageId: message._id };
  } catch (error) {
    throw new Error(`Failed to save demo email: ${error.message}`);
  }
}

export default { send };
