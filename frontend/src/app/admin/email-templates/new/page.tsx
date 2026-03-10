"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createEmailTemplate } from "@/lib/api";

const BLANK_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Email</title>
</head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="560" cellpadding="0" cellspacing="0" role="presentation" style="background:#ffffff;border-radius:12px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
          <tr>
            <td>
              <h1 style="margin:0 0 16px;color:#111827;font-size:22px;">Hello {{email}},</h1>
              <p style="margin:0;color:#374151;font-size:15px;line-height:1.7;">Your email body goes here.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

export default function NewTemplatePage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name:         "",
    subject:      "",
    html_content: BLANK_HTML,
    text_content: "",
    variables:    "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const vars = form.variables
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);

      const { template } = await createEmailTemplate({
        name:         form.name,
        subject:      form.subject,
        html_content: form.html_content,
        text_content: form.text_content,
        variables:    vars,
      });

      // Send directly to editor for visual design
      router.push(`/admin/email-templates/${template.id}/editor`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to create template");
      setSaving(false);
    }
  };

  const base =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/email-templates" className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
          ← Templates
        </Link>
        <span className="text-gray-300 dark:text-gray-600">/</span>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">New Template</h1>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Template Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                placeholder="e.g. waitlist_joined"
                pattern="[a-z0-9_]+"
                title="Only lowercase letters, digits, and underscores"
                className={base}
              />
              <p className="mt-1 text-xs text-gray-400">Lowercase letters, digits, underscores only. Used as identifier.</p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Subject Line <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="subject"
                value={form.subject}
                onChange={handleChange}
                required
                placeholder="e.g. You're on the {{project_name}} waitlist! 🚀"
                className={base}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Available Variables
              </label>
              <input
                type="text"
                name="variables"
                value={form.variables}
                onChange={handleChange}
                placeholder="email, project_name, position, referral_link"
                className={base}
              />
              <p className="mt-1 text-xs text-gray-400">Comma-separated. Use them in subject/body as {`{{variable_name}}`}.</p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Plain Text Content
              </label>
              <textarea
                name="text_content"
                value={form.text_content}
                onChange={handleChange}
                rows={4}
                placeholder="Optional plain text fallback."
                className={base + " resize-none"}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-800 dark:bg-indigo-900/20">
          <p className="text-sm text-indigo-700 dark:text-indigo-300">
            💡 After saving, you'll be taken to the <strong>Visual Editor</strong> to design the HTML.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link
            href="/admin/email-templates"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Creating…" : "Create & Open Editor →"}
          </button>
        </div>
      </form>
    </div>
  );
}
