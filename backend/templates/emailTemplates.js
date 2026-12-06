const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const resetPasswordTemplate = (passcode, userName = "") => {
  const greeting = userName ? `Hello ${escapeHtml(userName)},` : "Hello,";

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Password Reset Code</title>
      </head>
      <body style="margin: 0; padding: 24px; font-family: Arial, sans-serif; background-color: #f4f4f4; color: #333;">
        <div style="max-width: 500px; margin: 0 auto; padding: 32px; background-color: #ffffff; border-radius: 8px;">
          <h2>Password Reset</h2>
          <p>${greeting}</p>
          <p>We received a request to reset your password. Use the code below to continue:</p>
          <div style="margin: 24px 0; padding: 16px; text-align: center; background-color: #f4f4f4; border-radius: 6px;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px;">${escapeHtml(passcode)}</span>
          </div>
          <p>This code will expire in 10 minutes.</p>
          <p>If you did not request a password reset, please ignore this email.</p>
          <p>Best regards,<br />PortfolioGenie Team</p>
        </div>
      </body>
    </html>
  `;
};

const resetPasswordText = (passcode) =>
  `Your PortfolioGenie password reset code is ${passcode}. It expires in 10 minutes. ` +
  "If you did not request this, ignore this email.";

module.exports = { resetPasswordTemplate, resetPasswordText };
