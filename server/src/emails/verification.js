import { baseTemplate, button } from './baseTemplate.js';

export const verificationTemplate = (name, verifyUrl) =>
  baseTemplate(
    `
    <h2 style="color:#fff;margin:0 0 16px;">Verify Your Email</h2>
    <p>Hi ${name}, please verify your email address to unlock all CloudVault features.</p>
    ${button('Verify Email', verifyUrl)}
    <p style="color:#94a3b8;font-size:14px;">Link expires in 24 hours.</p>
    `,
    'Verify your CloudVault account'
  );
