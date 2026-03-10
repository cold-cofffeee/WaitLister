"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getEmailTemplate, updateEmailTemplate, EmailTemplate } from "@/lib/api";

// GrapesJS types – loaded dynamically to avoid SSR issues
type GrapesjsEditor = {
  getHtml: () => string;
  getCss: () => string;
  setComponents: (html: string) => void;
  destroy: () => void;
};

const ALL_KNOWN_VARS = [
  "email",
  "project_name",
  "position",
  "referral_link",
  "inviter_email",
  "total_signups",
];

export default function EmailEditorPage({ params }: { params: { id: string } }) {
  const containerRef    = useRef<HTMLDivElement>(null);
  const editorRef       = useRef<GrapesjsEditor | null>(null);
  const [template, setTemplate]   = useState<EmailTemplate | null>(null);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [saved, setSaved]         = useState(false);
  const [error, setError]         = useState("");
  const [editingSubject, setEditingSubject] = useState(false);
  const [subject, setSubject]     = useState("");
  const [editorReady, setEditorReady] = useState(false);

  // ── Load template ──────────────────────────────────────────────────────
  useEffect(() => {
    const id = parseInt(params.id, 10);
    if (!isFinite(id)) { setError("Invalid template id"); setLoading(false); return; }

    getEmailTemplate(id)
      .then(({ template }) => {
        setTemplate(template);
        setSubject(template.subject);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params.id]);

  // ── Boot GrapesJS after template is loaded ────────────────────────────
  useEffect(() => {
    if (!template || !containerRef.current || editorRef.current) return;

    let mounted = true;

    (async () => {
      try {
        // Dynamic import to avoid SSR
        const grapesjs = (await import("grapesjs")).default;
        await import("grapesjs-preset-newsletter");

        if (!mounted || !containerRef.current) return;

        const editor = grapesjs.init({
          container: containerRef.current,
          fromElement: false,
          width: "100%",
          height: "100%",
          storageManager: false,
          plugins: ["grapesjs-preset-newsletter"],
          pluginsOpts: {
            "grapesjs-preset-newsletter": {
              modalLabelImport: "Paste HTML here",
              modalLabelExport: "Copy HTML here",
              codeViewerTheme: "material",
            },
          },
          styleManager: {
            sectors: [
              { name: "Typography", open: false,
                properties: ["font-family","font-size","font-weight","color","line-height","letter-spacing","text-align"] },
              { name: "Spacing", open: false,
                properties: ["padding","margin"] },
              { name: "Background", open: false,
                properties: ["background-color"] },
              { name: "Border", open: false,
                properties: ["border","border-radius"] },
              { name: "Dimensions", open: false,
                properties: ["width","max-width","height"] },
            ],
          },
        });

        editorRef.current = editor as unknown as GrapesjsEditor;
        editor.setComponents(template.html_content);
        setEditorReady(true);
      } catch (e) {
        if (mounted) setError(`Failed to load editor: ${e instanceof Error ? e.message : e}`);
      }
    })();

    return () => {
      mounted = false;
      if (editorRef.current) {
        editorRef.current.destroy();
        editorRef.current = null;
      }
    };
  }, [template]);

  // ── Save ───────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!template || !editorRef.current) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const html = editorRef.current.getHtml();
      await updateEmailTemplate(template.id, {
        subject,
        html_content: html,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  // ── Insert variable — copies to clipboard ────────────────────────────
  const [copiedVar, setCopiedVar] = useState<string | null>(null);
  const insertVariable = (varName: string) => {
    const token = `{{${varName}}}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(token).catch(() => {});
    }
    setCopiedVar(varName);
    setTimeout(() => setCopiedVar(null), 1500);
  };

  // ── Render ─────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="flex min-h-[400px] items-center justify-center">
      <p className="animate-pulse text-gray-400">Loading editor…</p>
    </div>
  );

  if (error && !template) return (
    <div className="rounded-xl border border-red-300 bg-red-50 p-6 dark:border-red-700 dark:bg-red-900/20">
      <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
    </div>
  );

  const vars = [...new Set([...(template?.variables ?? []), ...ALL_KNOWN_VARS])];

  return (
    <div className="flex h-full flex-col space-y-0" style={{ minHeight: "calc(100vh - 128px)" }}>
      {/* ── Toolbar ── */}
      <div className="flex flex-shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-900">
        <Link
          href="/admin/email-templates"
          className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ← Templates
        </Link>
        <span className="text-gray-300 dark:text-gray-600">/</span>
        <span className="font-mono text-sm font-medium text-gray-700 dark:text-gray-300">
          {template?.name}
        </span>

        {/* Subject editor */}
        <div className="ml-4 flex-1">
          {editingSubject ? (
            <input
              autoFocus
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              onBlur={() => setEditingSubject(false)}
              onKeyDown={(e) => e.key === "Enter" && setEditingSubject(false)}
              className="w-full rounded border border-indigo-400 bg-transparent px-2 py-1 text-sm text-gray-900 focus:outline-none dark:text-white"
            />
          ) : (
            <button
              onClick={() => setEditingSubject(true)}
              className="group flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              title="Click to edit subject"
            >
              <span className="font-medium">Subject:</span>
              <span className="truncate max-w-md">{subject}</span>
              <span className="text-xs text-gray-400 opacity-0 group-hover:opacity-100">✏️</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {error && (
            <span className="text-xs text-red-500">{error}</span>
          )}
          {saved && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400">✓ Saved</span>
          )}
          <Link
            href={`/admin/email-templates/${params.id}/preview`}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            Preview
          </Link>
          <button
            onClick={handleSave}
            disabled={saving || !editorReady}
            className="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {/* ── Main Editor Area ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* GrapesJS container */}
        <div className="relative flex-1 overflow-hidden">
          {!editorReady && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
              <p className="animate-pulse text-gray-400">Initialising visual editor…</p>
            </div>
          )}
          <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
        </div>

        {/* Variables sidebar */}
        <div className="w-52 flex-shrink-0 overflow-y-auto border-l border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
          <div className="p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Available Variables
            </h3>
            <p className="mb-3 text-xs text-gray-400 dark:text-gray-500">
              Click to insert into selection, or copy and paste.
            </p>
            <div className="space-y-1.5">
              {vars.map((v) => (
                <button
                  key={v}
                  onClick={() => insertVariable(v)}
                  title="Click to copy to clipboard"
                  className={`block w-full rounded-md px-2.5 py-1.5 text-left font-mono text-xs transition-colors ${
                    copiedVar === v
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                      : "bg-gray-100 text-gray-700 hover:bg-indigo-100 hover:text-indigo-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-indigo-900/40 dark:hover:text-indigo-300"
                  }`}
                >
                  {copiedVar === v ? "✓ copied!" : `{{${v}}}`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* GrapesJS global CSS override — scoped so it doesn't bleed */}
      <style>{`
        .gjs-editor { height: 100% !important; }
        .gjs-pn-panels { background: #1e1e2e; }
        .gjs-pn-btn { color: #c0c0d0; }
        .gjs-one-bg { background: #1e1e2e; }
        .gjs-two-bg { background: #27273a; }
        .gjs-three-bg { background: #2c2c42; }
        .gjs-four-bg { background: #363652; }
        .gjs-cv-canvas { background: #f3f4f6; }
      `}</style>
    </div>
  );
}
