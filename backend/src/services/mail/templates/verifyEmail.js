/**
 * Email verification template
 */

export function getVerifyEmailTemplate(name, code) {
  const subject = "Your bizzbridge verification code";

  const text = `
Hello ${name},

Your bizzbridge verification code is:

${code}

This code expires in 10 minutes. If you didn't request this code, please ignore this email.

Best regards,
bizzbridge (demo project)
  `.trim();

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      margin: 0;
      padding: 0;
      background-color: #f5f5f5;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      padding: 40px 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }
    .header {
      text-align: center;
      margin-bottom: 30px;
    }
    .logo {
      font-size: 28px;
      font-weight: bold;
      color: #000;
      text-decoration: none;
    }
    .content {
      text-align: center;
      margin: 30px 0;
    }
    .content h1 {
      font-size: 24px;
      color: #000;
      margin: 0 0 15px 0;
    }
    .content p {
      font-size: 16px;
      color: #666;
      margin: 0 0 25px 0;
    }
    .code-box {
      background-color: #f9f9f9;
      border: 2px solid #e0e0e0;
      border-radius: 6px;
      padding: 20px;
      margin: 25px 0;
    }
    .code {
      font-size: 32px;
      font-weight: bold;
      letter-spacing: 4px;
      color: #000;
      font-family: 'Courier New', monospace;
    }
    .expiry {
      font-size: 14px;
      color: #999;
      margin-top: 15px;
      border-top: 1px solid #e0e0e0;
      padding-top: 15px;
    }
    .footer {
      text-align: center;
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      font-size: 12px;
      color: #999;
    }
    .security-note {
      background-color: #f0f8ff;
      border-left: 4px solid #0066cc;
      padding: 12px 15px;
      margin: 20px 0;
      border-radius: 4px;
      font-size: 13px;
      color: #333;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">bizzbridge</div>
    </div>
    
    <div class="content">
      <h1>Verify Your Email</h1>
      <p>Hi ${name},</p>
      <p>Thank you for signing up with bizzbridge! To complete your registration, please enter the verification code below.</p>
      
      <div class="code-box">
        <div class="code">${code}</div>
        <div class="expiry">This code expires in 10 minutes</div>
      </div>
      
      <div class="security-note">
        <strong>Didn't request this code?</strong> You can safely ignore this email. Your account is secure.
      </div>
      
      <p style="font-size: 14px; color: #666;">
        If you're having trouble with the code, you can request a new one after signing in to your account.
      </p>
    </div>
    
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} bizzbridge. All rights reserved.</p>
      <p>This is a demo project. bizzbridge does not send real emails.</p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, text, html };
}

export default { getVerifyEmailTemplate };
