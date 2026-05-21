export const baseTemplate = (content, preheader = '') => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CloudVault</title>
</head>
<body style="margin:0;padding:0;background:#0f172a;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <span style="display:none;max-height:0;overflow:hidden;">${preheader}</span>
  <table width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#0f172a 0%,#1e1b4b 100%);padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:rgba(255,255,255,0.05);backdrop-filter:blur(10px);border-radius:16px;border:1px solid rgba(255,255,255,0.1);overflow:hidden;">
          <tr>
            <td style="padding:32px 40px;background:linear-gradient(135deg,#6366f1,#8b5cf6);text-align:center;">
              <h1 style="margin:0;color:#fff;font-size:28px;font-weight:700;">☁️ CloudVault</h1>
              <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);font-size:14px;">Enterprise Cloud File Management</p>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;color:#e2e8f0;font-size:16px;line-height:1.6;">
              ${content}
            </td>
          </tr>
          <tr>
            <td style="padding:24px 40px;background:rgba(0,0,0,0.2);text-align:center;border-top:1px solid rgba(255,255,255,0.1);">
              <p style="margin:0;color:#94a3b8;font-size:12px;">© ${new Date().getFullYear()} CloudVault. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

export const button = (text, url) => `
  <table cellpadding="0" cellspacing="0" style="margin:24px auto;">
    <tr>
      <td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:8px;">
        <a href="${url}" style="display:inline-block;padding:14px 32px;color:#fff;text-decoration:none;font-weight:600;font-size:16px;">${text}</a>
      </td>
    </tr>
  </table>
`;
