import { Resend } from "resend";
import { config } from "../config";

const resend = new Resend(config.resendApiKey);

interface WelcomeEmailParams {
  to: string;
  projectName: string;
  referralLink: string;
  position: number;
}

/**
 * Send a welcome email after someone joins a waitlist.
 * Contains their referral link and current position.
 */
export async function sendWelcomeEmail({ to, projectName, referralLink, position }: WelcomeEmailParams) {
  // Skip sending if no API key is configured (logs to console instead)
  if (!config.resendApiKey) {
    console.log(`[Email] Skipped (no API key). Would send to ${to}:`);
    console.log(`  Project: ${projectName}, Position: ${position}, Link: ${referralLink}`);
    return;
  }

  try {
    await resend.emails.send({
      from: config.fromEmail,
      to,
      subject: `You're on the ${projectName} waitlist! 🚀`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
          <h1 style="color: #111; font-size: 24px; margin-bottom: 16px;">Welcome to the ${escapeHtml(projectName)} waitlist!</h1>
          
          <p style="color: #555; font-size: 16px; line-height: 1.6;">
            You're currently <strong>#${position}</strong> in line.
          </p>
          
          <p style="color: #555; font-size: 16px; line-height: 1.6;">
            Want to move up? Share your unique referral link with friends. Every person who signs up through your link moves you closer to the front!
          </p>
          
          <div style="background: #f4f4f5; border-radius: 8px; padding: 16px; margin: 24px 0;">
            <p style="margin: 0 0 8px; font-size: 13px; color: #888; text-transform: uppercase; letter-spacing: 0.05em;">Your referral link</p>
            <a href="${escapeHtml(referralLink)}" style="color: #6d28d9; font-size: 15px; word-break: break-all;">${escapeHtml(referralLink)}</a>
          </div>
          
          <p style="color: #999; font-size: 13px; margin-top: 32px;">
            — The ${escapeHtml(projectName)} team, powered by LaunchList
          </p>
        </div>
      `,
    });

    console.log(`[Email] Welcome email sent to ${to}`);
  } catch (err) {
    // Don't let email failures break the signup flow
    console.error("[Email] Failed to send welcome email:", err);
  }
}

/** Basic HTML escaping to prevent injection in email templates */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
