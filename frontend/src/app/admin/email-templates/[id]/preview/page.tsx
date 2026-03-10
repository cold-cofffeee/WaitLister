"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getEmailTemplate, EmailTemplate } from "@/lib/api";

const PREVIEW_VARS: Record<string, string> = {
  email:          "test@example.com",
  project_name:   "Example Startup",
  position:       "12",
  referral_link:  "https://launchlist.dev/ref/abc123",
  inviter_email:  "friend@example.com",
  total_signups:  "248",
};

function renderPreview(html: string, vars: Record<string, string>): string {
  return html.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
}

export default function PreviewPage({ params }: { params: { id: string } }) {
  const [template, setTemplate] = useState<EmailTemplate | null>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [customVars, setCustomVars] = useState<Record<string, string>>(PREVIEW_VARS);

  useEffect(() => {
    const id = parseInt(params.id, 10);
    if (!isFinite(id)) { setError("Invalid template id"); setLoading(false); return; }
    getEmailTemplate(id)
      .then(({ template }) => {
        setTemplate(template);
        // Initialise custom vars with defaults for declared variables
        const initial: Record<string, string> = { ...PREVIEW_VARS };
        for (const v of template.variables ?? []) {
          if (!(v in initial)) initial[v] = `{{${v}}}`;
        }
        setCustomVars(initial);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return (
    <div className="flex min-h-[400px] items-center justify-center">
      <p className="text-gray-400">Loading preview…</p>
    </div>
  );
  if (error) return (
    <div className="rounded-lg border border-red-300 bg-red-50 p-6 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-400">
      {error}
    </div>
  );
  if (!template) return null;

  const renderedHtml = renderPreview(template.html_content, customVars);
  const renderedSubject = renderPreview(template.subject, customVars);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/admin/email-templates" className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400">
          ← Templates
        </Link>
        <span className="text-gray-300 dark:text-gray-600">/</span>
        <span className="font-mono text-sm text-gray-700 dark:text-gray-300">{template.name}</span>
        <span className="text-gray-300 dark:text-gray-600">/</span>
        <span className="text-sm font-medium text-gray-900 dark:text-white">Preview</span>
        <div className="ml-auto">
          <Link
            href={`/admin/email-templates/${template.id}/editor`}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Open Editor
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Variable overrides */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <h3 className="mb-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Preview Variables</h3>
            <div className="space-y-3">
              {Object.keys(customVars).map((key) => (
                <div key={key}>
                  <label className="mb-0.5 block font-mono text-xs font-medium text-gray-500 dark:text-gray-400">
                    {`{{${key}}}`}
                  </label>
                  <input
                    value={customVars[key]}
                    onChange={(e) => setCustomVars((prev) => ({ ...prev, [key]: e.target.value }))}
                    className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Email preview */}
        <div className="lg:col-span-2 space-y-3">
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <p className="text-xs text-gray-400 dark:text-gray-500">Subject</p>
            <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">{renderedSubject}</p>
          </div>
          <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm dark:border-gray-700">
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-2 dark:border-gray-700 dark:bg-gray-900">
              <p className="text-xs text-gray-400">HTML Preview</p>
              <div className="flex gap-1.5">
                <span className="h-3 w-3 rounded-full bg-red-400" />
                <span className="h-3 w-3 rounded-full bg-amber-400" />
                <span className="h-3 w-3 rounded-full bg-green-400" />
              </div>
            </div>
            <iframe
              srcDoc={renderedHtml}
              className="w-full bg-white"
              style={{ height: "640px", border: "none" }}
              sandbox="allow-same-origin"
              title="Email preview"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
