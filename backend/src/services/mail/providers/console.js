/**
 * Console email provider: logs emails to stdout
 * Used for local development to see emails in the console
 */

export async function send({ to, subject, text, html, purpose, userId }) {
  const timestamp = new Date().toISOString();
  console.log('\n[MAIL] Email to be sent:');
  console.log(`[MAIL] Time: ${timestamp}`);
  console.log(`[MAIL] To: ${to}`);
  console.log(`[MAIL] Subject: ${subject}`);
  console.log(`[MAIL] Purpose: ${purpose || 'verify_email'}`);
  if (userId) {
    console.log(`[MAIL] User ID: ${userId}`);
  }
  console.log(`[MAIL] Message:\n${text}\n`);

  return { success: true };
}

export default { send };
