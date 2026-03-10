/** Default email templates seeded on first migration. */

export interface DefaultTemplate {
  name: string;
  subject: string;
  html_content: string;
  text_content: string;
  variables: string[];
}

export const DEFAULT_TEMPLATES: DefaultTemplate[] = [
  // ── waitlist_joined ──────────────────────────────────────────────────────
  {
    name: "waitlist_joined",
    subject: "You're on the waitlist for {{project_name}} 🚀",
    variables: ["email", "project_name", "position", "referral_link"],
    text_content: `Welcome to the {{project_name}} waitlist!

Hi {{email}},

You're in! You're currently #{{position}} on the {{project_name}} waitlist.

Share your unique referral link to move up the queue:
{{referral_link}}

Every person who signs up through your link moves you closer to the front.

— The {{project_name}} team, powered by LaunchList`,

    html_content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>You're on the waitlist!</title>
</head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="560" cellpadding="0" cellspacing="0" role="presentation" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background:#4f46e5;padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.3px;">🚀 You're on the list!</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <p style="margin:0 0 16px;color:#111827;font-size:16px;line-height:1.6;">
                Hi <strong>{{email}}</strong>,
              </p>
              <p style="margin:0 0 16px;color:#374151;font-size:15px;line-height:1.7;">
                You've successfully joined the <strong>{{project_name}}</strong> waitlist.
                You're currently <strong style="color:#4f46e5;">#{{position}}</strong> in line.
              </p>
              <p style="margin:0 0 24px;color:#374151;font-size:15px;line-height:1.7;">
                Want to move up? Share your unique referral link — every signup through your link bumps you forward!
              </p>
              <!-- Referral box -->
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                <tr>
                  <td style="background:#f3f4f6;border-radius:8px;padding:20px;">
                    <p style="margin:0 0 8px;font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.08em;font-weight:600;">Your referral link</p>
                    <a href="{{referral_link}}" style="color:#4f46e5;font-size:14px;word-break:break-all;font-weight:500;">{{referral_link}}</a>
                  </td>
                </tr>
              </table>
              <!-- CTA -->
              <table cellpadding="0" cellspacing="0" role="presentation" style="margin-top:28px;">
                <tr>
                  <td style="background:#4f46e5;border-radius:8px;">
                    <a href="{{referral_link}}" style="display:inline-block;padding:13px 28px;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;">Share &amp; Move Up →</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:24px 40px;border-top:1px solid #f3f4f6;">
              <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">
                You're receiving this because you signed up for the <strong>{{project_name}}</strong> waitlist.<br />
                Powered by <a href="https://launchlist.dev" style="color:#6d28d9;text-decoration:none;">LaunchList</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
  },

  // ── referral_invite ──────────────────────────────────────────────────────
  {
    name: "referral_invite",
    subject: "{{inviter_email}} wants you on the {{project_name}} waitlist",
    variables: ["email", "inviter_email", "project_name", "referral_link"],
    text_content: `{{inviter_email}} invited you to join {{project_name}}!

Hi {{email}},

Your friend {{inviter_email}} thought you'd love {{project_name}} and saved you a spot.

Join the waitlist using their referral link and both of you will move up the queue:
{{referral_link}}

— The {{project_name}} team, powered by LaunchList`,

    html_content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>You've been invited!</title>
</head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="560" cellpadding="0" cellspacing="0" role="presentation" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:#4f46e5;padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">You've been invited! 🎉</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <p style="margin:0 0 16px;color:#111827;font-size:16px;line-height:1.6;">Hi <strong>{{email}}</strong>,</p>
              <p style="margin:0 0 16px;color:#374151;font-size:15px;line-height:1.7;">
                <strong>{{inviter_email}}</strong> thought you'd love <strong>{{project_name}}</strong> and personally invited you to join the waitlist.
              </p>
              <p style="margin:0 0 24px;color:#374151;font-size:15px;line-height:1.7;">
                Join using their referral link and both of you will move up the queue together.
              </p>
              <table cellpadding="0" cellspacing="0" role="presentation">
                <tr>
                  <td style="background:#4f46e5;border-radius:8px;">
                    <a href="{{referral_link}}" style="display:inline-block;padding:13px 28px;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;">Join the Waitlist →</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 40px;border-top:1px solid #f3f4f6;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                Powered by <a href="https://launchlist.dev" style="color:#6d28d9;text-decoration:none;">LaunchList</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
  },

  // ── admin_notification ───────────────────────────────────────────────────
  {
    name: "admin_notification",
    subject: "[LaunchList] New signup on {{project_name}}",
    variables: ["project_name", "email", "position", "total_signups"],
    text_content: `New waitlist signup!

Project: {{project_name}}
Email: {{email}}
Position: #{{position}}
Total signups: {{total_signups}}

— LaunchList Admin Notifications`,

    html_content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>New signup notification</title>
</head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="560" cellpadding="0" cellspacing="0" role="presentation" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:#111827;padding:28px 40px;">
              <h1 style="margin:0;color:#ffffff;font-size:18px;font-weight:600;">📬 New Signup Alert</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr><td style="padding:8px 0;border-bottom:1px solid #f3f4f6;font-size:14px;color:#6b7280;">Project</td><td style="padding:8px 0;border-bottom:1px solid #f3f4f6;font-size:14px;font-weight:600;color:#111827;">{{project_name}}</td></tr>
                <tr><td style="padding:8px 0;border-bottom:1px solid #f3f4f6;font-size:14px;color:#6b7280;">Email</td><td style="padding:8px 0;border-bottom:1px solid #f3f4f6;font-size:14px;font-weight:600;color:#111827;">{{email}}</td></tr>
                <tr><td style="padding:8px 0;border-bottom:1px solid #f3f4f6;font-size:14px;color:#6b7280;">Position</td><td style="padding:8px 0;border-bottom:1px solid #f3f4f6;font-size:14px;font-weight:600;color:#4f46e5;">#{{position}}</td></tr>
                <tr><td style="padding:8px 0;font-size:14px;color:#6b7280;">Total Signups</td><td style="padding:8px 0;font-size:14px;font-weight:600;color:#111827;">{{total_signups}}</td></tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 40px;border-top:1px solid #f3f4f6;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">LaunchList Admin Notifications</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
  },
];
