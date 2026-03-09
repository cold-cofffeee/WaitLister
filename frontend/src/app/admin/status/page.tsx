"use client";

import { useEffect, useState, useCallback } from "react";
import { getSystemHealth, SystemHealth } from "@/lib/api";

function StatusBadge({ status }: { status: "healthy" | "degraded" | "offline" }) {
  const map = {
    healthy: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400",
    degraded: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400",
    offline: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400",
  };
  const icons = { healthy: "●", degraded: "◐", offline: "○" };

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${map[status]}`}>
      {icons[status]} {status}
    </span>
  );
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
    </div>
  );
}

export default function AdminStatusPage() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [error, setError] = useState("");
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await getSystemHealth();
      setHealth(data);
      setError("");
      setLastRefresh(new Date());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to fetch health status");
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000); // Auto-refresh every 30s
    return () => clearInterval(interval);
  }, [load]);

  if (error && !health) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">System Status</h1>
        <div className="rounded-xl border border-red-300 bg-red-50 p-6 dark:border-red-800 dark:bg-red-900/20">
          <p className="font-semibold text-red-700 dark:text-red-400">Unable to reach backend</p>
          <p className="mt-1 text-sm text-red-600 dark:text-red-300">{error}</p>
        </div>
      </div>
    );
  }

  if (!health) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 rounded bg-gray-200 dark:bg-gray-700" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-gray-200 dark:bg-gray-700" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">System Status</h1>
        <div className="flex items-center gap-3">
          {lastRefresh && (
            <span className="text-xs text-gray-400">
              Last check: {lastRefresh.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={load}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Overall Status */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Overall Status</p>
            <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white capitalize">{health.status}</p>
          </div>
          <StatusBadge status={health.status} />
        </div>
      </div>

      {/* Service Status Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Database */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900 dark:text-white">🗄️ Database</h3>
            <StatusBadge status={health.database.status} />
          </div>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Latency: <span className="font-medium text-gray-700 dark:text-gray-300">{health.database.latency_ms}ms</span>
          </p>
        </div>

        {/* Email Service */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900 dark:text-white">📧 Email Service</h3>
            <StatusBadge status={health.email_service.status} />
          </div>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Resend API</p>
        </div>
      </div>

      {/* Metrics */}
      <div>
        <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Server Metrics</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Uptime"
            value={health.uptime_formatted}
          />
          <MetricCard
            label="Memory (RSS)"
            value={`${health.memory.rss_mb} MB`}
            sub={`Heap: ${health.memory.heap_used_mb} / ${health.memory.heap_total_mb} MB`}
          />
          <MetricCard
            label="CPU"
            value={`${health.cpu.cores} cores`}
            sub={`Load avg: ${health.cpu.load_avg_1m}`}
          />
          <MetricCard
            label="Node.js"
            value={health.node_version}
            sub={`Checked: ${new Date(health.timestamp).toLocaleTimeString()}`}
          />
        </div>
      </div>

      {/* Auto-refresh notice */}
      <p className="text-center text-xs text-gray-400 dark:text-gray-500">
        Auto-refreshes every 30 seconds
      </p>
    </div>
  );
}
