"use client";

import { useEffect, useState } from "react";
import { getAdminAnalytics, getActivityFeed, AdminAnalytics, ActivityFeed } from "@/lib/api";
import { AreaChart } from "@/components/charts";

function StatCard({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [activity, setActivity] = useState<ActivityFeed | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getAdminAnalytics(), getActivityFeed()])
      .then(([a, f]) => {
        setAnalytics(a);
        setActivity(f);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-6 dark:border-red-800 dark:bg-red-900/20">
        <p className="font-semibold text-red-700 dark:text-red-400">Error loading analytics</p>
        <p className="mt-1 text-sm text-red-600 dark:text-red-300">{error}</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-gray-200 dark:bg-gray-700" />
          ))}
        </div>
        <div className="h-72 rounded-xl bg-gray-200 dark:bg-gray-700" />
      </div>
    );
  }

  const { totals, charts } = analytics;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total Users" value={totals.users} color="text-blue-600 dark:text-blue-400" />
        <StatCard label="Total Projects" value={totals.projects} color="text-violet-600 dark:text-violet-400" />
        <StatCard label="Total Signups" value={totals.signups} color="text-emerald-600 dark:text-emerald-400" />
        <StatCard label="Total Referrals" value={totals.referrals} color="text-amber-600 dark:text-amber-400" />
        <StatCard label="Errors (24h)" value={totals.errors_24h} color={totals.errors_24h > 0 ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"} />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <h3 className="mb-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Signups (last 30 days)</h3>
          <AreaChart
            data={charts.signups_per_day.map((d) => ({ label: d.day, value: d.count }))}
            color="#10b981"
            height={180}
          />
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <h3 className="mb-4 text-sm font-semibold text-gray-700 dark:text-gray-300">New Users (last 30 days)</h3>
          <AreaChart
            data={charts.users_per_day.map((d) => ({ label: d.day, value: d.count }))}
            color="#3b82f6"
            height={180}
          />
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800 lg:col-span-2">
          <h3 className="mb-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Projects (last 30 days)</h3>
          <AreaChart
            data={charts.projects_per_day.map((d) => ({ label: d.day, value: d.count }))}
            color="#7c3aed"
            height={180}
          />
        </div>
      </div>

      {/* Activity Feed */}
      {activity && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Recent Users */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
            <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Recent Users</h3>
            <ul className="space-y-2">
              {activity.recent_users.map((u) => (
                <li key={u.id} className="flex items-center justify-between text-sm">
                  <span className="truncate text-gray-800 dark:text-gray-200">{u.email}</span>
                  <span className="ml-2 whitespace-nowrap text-xs text-gray-400">{timeAgo(u.created_at)}</span>
                </li>
              ))}
              {activity.recent_users.length === 0 && (
                <li className="text-sm text-gray-400">No users yet</li>
              )}
            </ul>
          </div>

          {/* Recent Projects */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
            <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Recent Projects</h3>
            <ul className="space-y-2">
              {activity.recent_projects.map((p) => (
                <li key={p.id} className="flex items-center justify-between text-sm">
                  <span className="truncate text-gray-800 dark:text-gray-200">{p.name}</span>
                  <span className="ml-2 whitespace-nowrap text-xs text-gray-400">{timeAgo(p.created_at)}</span>
                </li>
              ))}
              {activity.recent_projects.length === 0 && (
                <li className="text-sm text-gray-400">No projects yet</li>
              )}
            </ul>
          </div>

          {/* Recent Signups */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
            <h3 className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Recent Signups</h3>
            <ul className="space-y-2">
              {activity.recent_signups.map((s) => (
                <li key={s.id} className="text-sm">
                  <div className="flex items-center justify-between">
                    <span className="truncate text-gray-800 dark:text-gray-200">{s.email}</span>
                    <span className="ml-2 whitespace-nowrap text-xs text-gray-400">{timeAgo(s.created_at)}</span>
                  </div>
                  <p className="text-xs text-gray-400">
                    {s.project_name} · {s.referral_count} referrals
                    {s.referred_by && ` · via ${s.referred_by}`}
                  </p>
                </li>
              ))}
              {activity.recent_signups.length === 0 && (
                <li className="text-sm text-gray-400">No signups yet</li>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
