import { baseTemplate, button } from './baseTemplate.js';

export const welcomeTemplate = (name, appUrl) =>
  baseTemplate(
    `
    <h2 style="color:#fff;margin:0 0 16px;">Welcome aboard, ${name}! 🎉</h2>
    <p>Your CloudVault account is ready. Start uploading, organizing, and sharing your files securely in the cloud.</p>
    <ul style="color:#cbd5e1;padding-left:20px;">
      <li>5GB free storage</li>
      <li>Secure file sharing</li>
      <li>Real-time sync</li>
    </ul>
    ${button('Go to Dashboard', appUrl)}
    `,
    'Welcome to CloudVault - your cloud storage is ready'
  );
