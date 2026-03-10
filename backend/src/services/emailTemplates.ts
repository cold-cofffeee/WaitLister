import { db } from "../db/client";

export interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  html_content: string;
  text_content: string;
  variables: string; // JSON array stored in DB
  created_at: string;
  updated_at: string;
}

export interface EmailTemplateInput {
  name: string;
  subject: string;
  html_content: string;
  text_content?: string;
  variables?: string[]; // JS array — serialised before DB write
}

// ── Sanitize HTML ──────────────────────────────────────────────────────────
// Strips <script>, event handlers, javascript: hrefs, and <iframe> to prevent
// stored XSS attacks.  Template bodies are admin-authored but we still sanitize
// as a defence-in-depth measure.
export function sanitizeHtml(html: string): string {
  return html
    // Remove script tags (tags + their content)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    // Remove iframe tags
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    // Remove on* event attributes  e.g. onclick="…"
    .replace(/\s+on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]*)/gi, "")
    // Remove javascript: href/src values
    .replace(/(href|src)\s*=\s*["']?\s*javascript:[^"'\s>]*/gi, '$1="#"');
}

// ── Variable replacement ───────────────────────────────────────────────────
/** Replace {{key}} placeholders in a template string with provided values. */
export function renderTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const value = vars[key];
    return value !== undefined ? value : `{{${key}}}`;
  });
}

// ── CRUD ───────────────────────────────────────────────────────────────────
export async function listEmailTemplates(): Promise<EmailTemplate[]> {
  const result = await db.execute(
    "SELECT id, name, subject, html_content, text_content, variables, created_at, updated_at FROM email_templates ORDER BY name ASC"
  );
  return result.rows as unknown as EmailTemplate[];
}

export async function getEmailTemplate(id: number): Promise<EmailTemplate | null> {
  const result = await db.execute({
    sql: "SELECT * FROM email_templates WHERE id = ?",
    args: [id],
  });
  return (result.rows[0] as unknown as EmailTemplate) ?? null;
}

export async function getEmailTemplateByName(name: string): Promise<EmailTemplate | null> {
  const result = await db.execute({
    sql: "SELECT * FROM email_templates WHERE name = ?",
    args: [name],
  });
  return (result.rows[0] as unknown as EmailTemplate) ?? null;
}

export async function createEmailTemplate(input: EmailTemplateInput): Promise<EmailTemplate> {
  const safeHtml = sanitizeHtml(input.html_content);
  const vars = JSON.stringify(input.variables ?? []);

  const result = await db.execute({
    sql: `INSERT INTO email_templates (name, subject, html_content, text_content, variables)
          VALUES (?, ?, ?, ?, ?)
          RETURNING *`,
    args: [input.name, input.subject, safeHtml, input.text_content ?? "", vars],
  });
  return result.rows[0] as unknown as EmailTemplate;
}

export async function updateEmailTemplate(
  id: number,
  input: Partial<EmailTemplateInput>
): Promise<EmailTemplate | null> {
  const current = await getEmailTemplate(id);
  if (!current) return null;

  const safeHtml =
    input.html_content !== undefined ? sanitizeHtml(input.html_content) : current.html_content;
  const vars =
    input.variables !== undefined
      ? JSON.stringify(input.variables)
      : current.variables;

  await db.execute({
    sql: `UPDATE email_templates
          SET name         = ?,
              subject      = ?,
              html_content = ?,
              text_content = ?,
              variables    = ?,
              updated_at   = datetime('now')
          WHERE id = ?`,
    args: [
      input.name    ?? current.name,
      input.subject ?? current.subject,
      safeHtml,
      input.text_content ?? current.text_content,
      vars,
      id,
    ],
  });

  return getEmailTemplate(id);
}

export async function deleteEmailTemplate(id: number): Promise<boolean> {
  const result = await db.execute({
    sql: "DELETE FROM email_templates WHERE id = ?",
    args: [id],
  });
  return (result.rowsAffected ?? 0) > 0;
}
