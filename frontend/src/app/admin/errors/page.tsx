"use client";

import { useEffect, useState, useCallback } from "react";
import { getAdminErrors, resolveError, deleteError, ErrorLog, Pagination } from "@/lib/api";

export default function AdminErrorsPage() {
  const [errors, setErrors] = useState<ErrorLog[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<"all" | "unresolved" | "resolved">("unresolved");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionMsg, setActionMsg] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getAdminErrors(page, filter);
      setErrors(data.errors);
      setPagination(data.pagination);
    } catch (e: unknown) {
      setLoadError(e instanceof Error ? e.message : "Failed to load errors");
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => {
    load();
  }, [load]);

  const flashMsg = (msg: string) => {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(""), 3000);
  };

  const handleResolve = async (err: ErrorLog) => {
    const newResolved = !err.resolved;
    try {
      await resolveError(err.id, newResolved);
      flashMsg(newResolved ? "Marked as resolved" : "Marked as unresolved");
      load();
    } catch (e: unknown) {
      flashMsg(e instanceof Error ? e.message : "Update failed");
    }
  };

  const handleDelete = async (err: ErrorLog) => {
    if (!confirm("Delete this error log permanently?")) return;
    try {
      await deleteError(err.id);
      flashMsg("Error log deleted");
      load();
    } catch (e: unknown) {
      flashMsg(e instanceof Error ? e.message : "Delete failed");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Error Logs</h1>

      {/* Filter tabs */}
      <div className="flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
        {(["unresolved", "all", "resolved"] as const).map((f) => (
          <button
            key={f}
            onClick={() => { setFilter(f); setPage(1); }}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium capitalize transition ${
              filter === f
                ? "bg-white text-gray-900 shadow dark:bg-gray-700 dark:text-white"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {actionMsg && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-900/20 dark:text-green-400">
          {actionMsg}
        </div>
      )}

      {loadError && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
          {loadError}
        </div>
      )}

      {/* Error list */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-8 text-center text-gray-400">Loading...</div>
        ) : errors.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
            <p className="text-gray-400">
              {filter === "unresolved" ? "No unresolved errors — all clear!" : "No errors found"}
            </p>
          </div>
        ) : (
          errors.map((err) => (
            <div
              key={err.id}
              className={`rounded-xl border bg-white dark:bg-gray-800 ${
                err.resolved
                  ? "border-gray-200 dark:border-gray-700 opacity-60"
                  : "border-red-200 dark:border-red-900/50"
              }`}
            >
              {/* Header row */}
              <div className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        err.method === "GET"
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                          : err.method === "POST"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                            : err.method === "DELETE"
                              ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                              : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                      }`}
                    >
                      {err.method}
                    </span>
                    <code className="text-xs text-gray-500 dark:text-gray-400">{err.route}</code>
                    {err.resolved ? (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-medium text-green-700 dark:bg-green-900/40 dark:text-green-400">
                        resolved
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm font-medium text-red-700 dark:text-red-400">{err.message}</p>
                  <p className="mt-0.5 text-xs text-gray-400">
                    {new Date(err.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex shrink-0 gap-1">
                  {err.stack && (
                    <button
                      onClick={() => setExpandedId(expandedId === err.id ? null : err.id)}
                      className="rounded px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
                    >
                      {expandedId === err.id ? "Hide" : "Stack"}
                    </button>
                  )}
                  <button
                    onClick={() => handleResolve(err)}
                    className={`rounded px-2 py-1 text-xs font-medium ${
                      err.resolved
                        ? "text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/30"
                        : "text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/30"
                    }`}
                  >
                    {err.resolved ? "Unresolve" : "Resolve"}
                  </button>
                  <button
                    onClick={() => handleDelete(err)}
                    className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Stack trace (expandable) */}
              {expandedId === err.id && err.stack && (
                <div className="border-t border-gray-100 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
                  <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-gray-600 dark:text-gray-400">
                    {err.stack}
                  </pre>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-gray-500 dark:text-gray-400">
            Page {pagination.page} of {pagination.pages} ({pagination.total} errors)
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-lg border border-gray-300 px-3 py-1 text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              ← Prev
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= pagination.pages}
              className="rounded-lg border border-gray-300 px-3 py-1 text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
