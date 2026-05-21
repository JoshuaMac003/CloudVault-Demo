import { baseTemplate, button } from './baseTemplate.js';

export const resetPasswordTemplate = (name, resetUrl) =>
  baseTemplate(
    `
    <h2 style="color:#fff;margin:0 0 16px;">Password Reset</h2>
    <p>Hi ${name}, we received a request to reset your password. Click the button below to create a new password.</p>
    <p style="color:#94a3b8;font-size:14px;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
    ${button('Reset Password', resetUrl)}
    `,
    'Reset your CloudVault password'
  );
