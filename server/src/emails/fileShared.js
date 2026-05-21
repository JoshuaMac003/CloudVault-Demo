import { baseTemplate, button } from './baseTemplate.js';

export const fileSharedTemplate = (sharerName, fileName, shareUrl) =>
  baseTemplate(
    `
    <h2 style="color:#fff;margin:0 0 16px;">File Shared With You</h2>
    <p><strong>${sharerName}</strong> has shared <strong>"${fileName}"</strong> with you on CloudVault.</p>
    ${button('View File', shareUrl)}
    <p style="color:#94a3b8;font-size:14px;">This link may expire based on the sharer's settings.</p>
    `,
    `${sharerName} shared a file with you`
  );
