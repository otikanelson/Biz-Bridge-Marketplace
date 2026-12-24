// Password reset code email.
const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function getResetPasswordTemplate(name, code, minutes) {
  const subject = `${code} is your bizzbridge password reset code`;
  const text = `Hi ${name},

Use this code to choose a new password: ${code}

It expires in ${minutes} minutes. If you didn't ask for this, you can ignore this email; your password hasn't changed.

bizzbridge`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111827">
  <p>Hi ${escapeHtml(name)},</p>
  <p>Use this code to choose a new password:</p>
  <p style="font-size:32px;font-weight:700;letter-spacing:8px;background:#f3f4f6;padding:16px;text-align:center;border-radius:8px">${code}</p>
  <p>It expires in ${minutes} minutes. If you didn't ask for this, you can ignore this email; your password hasn't changed.</p>
  <p style="color:#6b7280">bizzbridge</p>
</div>`;
  return { subject, text, html };
}
