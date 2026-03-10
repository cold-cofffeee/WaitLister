import { Resend } from "resend";
import { config } from "../config";
import { getEmailTemplateByName, renderTemplate } from "./emailTemplates";

const resend = new Resend(config.resendApiKey);

interface WelcomeEmailParams {
  to: string;
  projectName: string;
  referralLink: string;
  position: number;
}

/**
 * Send a welcome email after someone joins a waitlist.
 * Fetches the `waitlist_joined` template from the DB; falls back to hardcoded HTML.
 */
export async function sendWelcomeEmail({ to, projectName, referralLink, position }: WelcomeEmailParams) {
  if (!config.resendApiKey) {
    console.log(`[Email] Skipped (no API key). Would send to ${to}:`);
    console.log(`  Project: ${projectName}, Position: ${position}, Link: ${referralLink}`);
    return;
  }

  const vars: Record<string, string> = {
    email:         to,
    project_name:  projectName,
    position:      String(position),
    referral_link: referralLink,
  };

  // Try DB template first
  let subject = `You're on the ${projectName} waitlist! 🚀`;
  let html    = FALLBACK_HTML(vars);
  let text: string | undefined;

  try {
    const tpl = await getEmailTemplateByName("waitlist_joined");
    if (tpl) {
      subject = renderTemplate(tpl.subject, vars);
      html    = renderTemplate(tpl.html_content, vars);
      if (tpl.text_content) text = renderTemplate(tpl.text_content, vars);
    }
  } catch (err) {
    console.warn("[Email] Could not load DB template, using fallback:", err);
  }

  try {
    await resend.emails.send({
      from: config.fromEmail,
      to,
      subject,
      html,
      ...(text ? { text } : {}),
    });
    console.log(`[Email] Welcome email sent to ${to}`);
  } catch (err) {
    console.error("[Email] Failed to send welcome email:", err);
  }
}

// ── Hardcoded fallback (used when DB template is unavailable) ─────────────
function FALLBACK_HTML(v: Record<string, string>): string {
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px;">
      <h1 style="color:#111;font-size:24px;margin-bottom:16px;">Welcome to the ${escapeHtml(v.project_name)} waitlist!</h1>
      <p style="color:#555;font-size:16px;line-height:1.6;">You're currently <strong>#${escapeHtml(v.position)}</strong> in line.</p>
      <p style="color:#555;font-size:16px;line-height:1.6;">Share your referral link to move up:</p>
      <div style="background:#f4f4f5;border-radius:8px;padding:16px;margin:24px 0;">
        <a href="${escapeHtml(v.referral_link)}" style="color:#6d28d9;font-size:15px;word-break:break-all;">${escapeHtml(v.referral_link)}</a>
      </div>
      <p style="color:#999;font-size:13px;margin-top:32px;">— The ${escapeHtml(v.project_name)} team, powered by LaunchList</p>
    </div>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

