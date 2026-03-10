"use client";

import { useEffect, useState } from "react";
import { getAdminSiteSettings, updateAdminSiteSettings, SiteSettings, SiteSettingsInput } from "@/lib/api";

type FormState = Omit<SiteSettings, "id" | "created_at" | "updated_at">;

const INITIAL: FormState = {
  site_title: "",
  site_description: "",
  meta_description: "",
  meta_keywords: "",
  favicon_url: "",
  logo_url: "",
  support_email: "",
  primary_color: "#4f46e5",
};

function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder = "",
  hint = "",
}: {
  label: string;
  name: keyof FormState;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  type?: string;
  placeholder?: string;
  hint?: string;
}) {
  const base =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:border-indigo-400";

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </label>
      {type === "textarea" ? (
        <textarea
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          rows={3}
          className={base + " resize-none"}
        />
      ) : (
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={base}
        />
      )}
      {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

export default function AdminSettingsPage() {
  const [form, setForm] = useState<FormState>(INITIAL);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getAdminSiteSettings()
      .then(({ settings }) => {
        setForm({
          site_title:       settings.site_title,
          site_description: settings.site_description,
          meta_description: settings.meta_description,
          meta_keywords:    settings.meta_keywords,
          favicon_url:      settings.favicon_url,
          logo_url:         settings.logo_url,
          support_email:    settings.support_email,
          primary_color:    settings.primary_color,
        });
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);

    // Send only fields the backend knows about (strip empty strings for URLs to avoid validation errors)
    const payload: SiteSettingsInput = {
      site_title:       form.site_title       || undefined,
      site_description: form.site_description,
      meta_description: form.meta_description,
      meta_keywords:    form.meta_keywords,
      favicon_url:      form.favicon_url,
      logo_url:         form.logo_url,
      support_email:    form.support_email,
      primary_color:    form.primary_color     || undefined,
    };

    try {
      const { settings } = await updateAdminSiteSettings(payload);
      setForm({
        site_title:       settings.site_title,
        site_description: settings.site_description,
        meta_description: settings.meta_description,
        meta_keywords:    settings.meta_keywords,
        favicon_url:      settings.favicon_url,
        logo_url:         settings.logo_url,
        support_email:    settings.support_email,
        primary_color:    settings.primary_color,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3500);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 rounded bg-gray-200 dark:bg-gray-700" />
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-16 rounded-lg bg-gray-200 dark:bg-gray-700" />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Site Settings</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Configure global platform metadata and branding. Changes take effect within 60 seconds.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      {saved && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">
          ✓ Settings saved successfully.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ── Branding ── */}
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Branding
          </h2>
          <div className="space-y-4">
            <Field
              label="Site Title"
              name="site_title"
              value={form.site_title}
              onChange={handleChange}
              placeholder="LaunchList"
              hint="Displayed in browser tabs and search results."
            />
            <Field
              label="Site Description"
              name="site_description"
              value={form.site_description}
              onChange={handleChange}
              type="textarea"
              placeholder="Create viral waitlist pages for your startup."
              hint="Short tagline shown on the landing page."
            />
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <Field
                  label="Primary Brand Color"
                  name="primary_color"
                  value={form.primary_color}
                  onChange={handleChange}
                  placeholder="#4f46e5"
                  hint="Hex color code, e.g. #4f46e5"
                />
              </div>
              <div
                className="mb-5 h-10 w-10 flex-shrink-0 rounded-lg border border-gray-300 shadow-sm dark:border-gray-600"
                style={{ backgroundColor: /^#[0-9a-fA-F]{6}$/.test(form.primary_color) ? form.primary_color : "#4f46e5" }}
              />
            </div>
            <Field
              label="Logo URL"
              name="logo_url"
              value={form.logo_url}
              onChange={handleChange}
              placeholder="https://cdn.example.com/logo.png"
              hint="Optional. Used in platform header and emails."
            />
          </div>
        </section>

        {/* ── SEO Metadata ── */}
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            SEO &amp; Metadata
          </h2>
          <div className="space-y-4">
            <Field
              label="Meta Description"
              name="meta_description"
              value={form.meta_description}
              onChange={handleChange}
              type="textarea"
              placeholder="Appears in search engine result snippets."
            />
            <Field
              label="Meta Keywords"
              name="meta_keywords"
              value={form.meta_keywords}
              onChange={handleChange}
              placeholder="waitlist, startup, launch, referral"
              hint="Comma-separated keywords."
            />
          </div>
        </section>

        {/* ── Favicon ── */}
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Favicon
          </h2>
          <div className="space-y-4">
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <Field
                  label="Favicon URL"
                  name="favicon_url"
                  value={form.favicon_url}
                  onChange={handleChange}
                  placeholder="/favicon.ico  or  https://cdn.example.com/icon.png"
                  hint="Leave blank to use the default /favicon.ico file."
                />
              </div>
              {form.favicon_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.favicon_url}
                  alt="Favicon preview"
                  className="mb-5 h-10 w-10 flex-shrink-0 rounded border border-gray-300 object-contain p-1 dark:border-gray-600"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                />
              )}
            </div>
          </div>
        </section>

        {/* ── Contact ── */}
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Contact
          </h2>
          <Field
            label="Support Email"
            name="support_email"
            value={form.support_email}
            onChange={handleChange}
            type="email"
            placeholder="support@yourdomain.com"
            hint="Shown in transactional emails and footer."
          />
        </section>

        {/* ── Actions ── */}
        <div className="flex items-center justify-end gap-3 pb-8">
          {saved && (
            <span className="text-sm text-emerald-600 dark:text-emerald-400">✓ Saved</span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60 dark:focus:ring-offset-gray-900"
          >
            {saving ? "Saving…" : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
