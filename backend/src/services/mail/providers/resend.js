/**
 * Resend email provider: sends real email through https://resend.com
 * Needs RESEND_API_KEY and MAIL_FROM, e.g. MAIL_FROM="bizzbridge <hello@yourdomain.com>".
 * The domain in MAIL_FROM must be verified in Resend.
 */

export async function send({ to, subject, text, html }) {
  const { RESEND_API_KEY, MAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !MAIL_FROM) throw new Error('RESEND_API_KEY and MAIL_FROM are required for MAIL_PROVIDER=resend');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'bizzbridge/1.0',
    },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({ from: MAIL_FROM, to: [to], subject, text, html }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Resend answered ${res.status}`);
  return { success: true, messageId: data.id };
}

export default { send };
