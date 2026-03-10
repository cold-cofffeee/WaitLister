const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

/** Helper to make authenticated API requests */
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("ll_token") : null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(body.error || `HTTP ${res.status}`);
  }

  // Handle CSV downloads
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("text/csv")) {
    return (await res.text()) as unknown as T;
  }

  return res.json();
}

// ── Auth ────────────────────────────────────────────
export function signup(email: string, password: string) {
  return request<{ token: string; user: { id: number; email: string } }>("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function login(email: string, password: string) {
  return request<{ token: string; user: { id: number; email: string } }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

// ── Projects ────────────────────────────────────────
export interface Project {
  id: number;
  user_id: number;
  name: string;
  description: string;
  slug: string;
  logo_url: string;
  created_at: string;
  total_signups?: number;
  total_referrals?: number;
}

export function createProject(data: { name: string; description: string; slug: string; logo_url?: string }) {
  return request<{ project: Project }>("/projects", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function listProjects() {
  return request<{ projects: Project[] }>("/projects");
}

export function getProject(slug: string) {
  return request<{ project: Project }>(`/projects/${encodeURIComponent(slug)}`);
}

// ── Waitlist ────────────────────────────────────────
export interface LeaderboardEntry {
  rank: number;
  email: string;
  referral_count: number;
}

export interface WaitlistInfo {
  project: { name: string; description: string; logo_url: string; slug: string };
  total_signups: number;
}

export interface LeaderboardData {
  project: { name: string; description: string; logo_url: string };
  total_signups: number;
  leaderboard: LeaderboardEntry[];
}

export function getWaitlistInfo(slug: string) {
  return request<WaitlistInfo>(`/waitlist/${encodeURIComponent(slug)}/info`);
}

export function joinWaitlist(slug: string, email: string, ref?: string) {
  return request<{ message: string; referral_code: string; referral_link: string; position: number }>(
    `/waitlist/${encodeURIComponent(slug)}/join`,
    {
      method: "POST",
      body: JSON.stringify({ email, ref: ref || undefined }),
    }
  );
}

export function getLeaderboard(slug: string) {
  return request<LeaderboardData>(`/waitlist/${encodeURIComponent(slug)}/leaderboard`);
}

// ── Admin (project owner export) ────────────────────
export function exportCSV(slug: string) {
  return request<string>(`/admin/export/${encodeURIComponent(slug)}`);
}

// ═══════════════════════════════════════════════════════
// ADMIN PANEL API
// ═══════════════════════════════════════════════════════

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface AdminAnalytics {
  totals: { users: number; projects: number; signups: number; referrals: number; errors_24h: number };
  charts: {
    signups_per_day: { day: string; count: number }[];
    projects_per_day: { day: string; count: number }[];
    users_per_day: { day: string; count: number }[];
  };
}

export interface AdminUser {
  id: number;
  email: string;
  role: string;
  created_at: string;
}

export interface AdminProject {
  id: number;
  user_id: number;
  name: string;
  description: string;
  slug: string;
  logo_url: string;
  created_at: string;
  owner_email: string;
  total_signups: number;
  total_referrals: number;
}

export interface AdminWaitlistEntry {
  id: number;
  project_id: number;
  email: string;
  referral_code: string;
  referred_by: string | null;
  referral_count: number;
  created_at: string;
  project_name: string;
  project_slug: string;
}

export interface SystemHealth {
  status: "healthy" | "degraded" | "offline";
  uptime_seconds: number;
  uptime_formatted: string;
  database: { status: "healthy" | "degraded" | "offline"; latency_ms: number };
  email_service: { status: "healthy" | "degraded" | "offline" };
  memory: { rss_mb: number; heap_used_mb: number; heap_total_mb: number };
  cpu: { cores: number; model: string; load_avg_1m: string };
  node_version: string;
  timestamp: string;
}

export interface ActivityFeed {
  recent_users: { id: number; email: string; created_at: string }[];
  recent_projects: { id: number; name: string; slug: string; created_at: string }[];
  recent_signups: { id: number; email: string; referral_count: number; referred_by: string | null; created_at: string; project_name: string; project_slug: string }[];
}

// Analytics
export function getAdminAnalytics() {
  return request<AdminAnalytics>("/admin/panel/analytics");
}

// Users
export function getAdminUsers(page = 1, search = "") {
  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (search) params.set("search", search);
  return request<{ users: AdminUser[]; pagination: Pagination }>(`/admin/panel/users?${params}`);
}

export function deleteAdminUser(id: number) {
  return request<{ message: string }>(`/admin/panel/users/${id}`, { method: "DELETE" });
}

export function updateUserRole(id: number, role: "admin" | "user") {
  return request<{ message: string }>(`/admin/panel/users/${id}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

export function getUserProjects(id: number) {
  return request<{ projects: Project[] }>(`/admin/panel/users/${id}/projects`);
}

// Projects
export function getAdminProjects(page = 1, search = "") {
  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (search) params.set("search", search);
  return request<{ projects: AdminProject[]; pagination: Pagination }>(`/admin/panel/projects?${params}`);
}

export function deleteAdminProject(id: number) {
  return request<{ message: string }>(`/admin/panel/projects/${id}`, { method: "DELETE" });
}

// Waitlist
export function getAdminWaitlist(page = 1, search = "") {
  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (search) params.set("search", search);
  return request<{ entries: AdminWaitlistEntry[]; pagination: Pagination }>(`/admin/panel/waitlist?${params}`);
}

export function deleteAdminWaitlistEntry(id: number) {
  return request<{ message: string }>(`/admin/panel/waitlist/${id}`, { method: "DELETE" });
}

// Impersonation
export function impersonateUser(userId: number) {
  return request<{ token: string; user: { id: number; email: string; role: string } }>(
    `/admin/panel/impersonate/${userId}`,
    { method: "POST" }
  );
}

// System Health
export function getSystemHealth() {
  return request<SystemHealth>("/admin/panel/health");
}

// Activity Feed
export function getActivityFeed() {
  return request<ActivityFeed>("/admin/panel/activity");
}

// ── Error Logs ──────────────────────────────────────
export interface ErrorLog {
  id: number;
  message: string;
  stack: string | null;
  route: string;
  method: string;
  resolved: number;
  created_at: string;
}

export function getAdminErrors(page = 1, filter: "all" | "unresolved" | "resolved" = "all") {
  const params = new URLSearchParams({ page: String(page), limit: "20", filter });
  return request<{ errors: ErrorLog[]; pagination: Pagination }>(`/admin/panel/errors?${params}`);
}

export function resolveError(id: number, resolved: boolean) {
  return request<{ message: string }>(`/admin/panel/errors/${id}/resolve`, {
    method: "PATCH",
    body: JSON.stringify({ resolved }),
  });
}

export function deleteError(id: number) {
  return request<{ message: string }>(`/admin/panel/errors/${id}`, { method: "DELETE" });
}

// ═══════════════════════════════════════════════════════
// SITE SETTINGS
// ═══════════════════════════════════════════════════════

export interface SiteSettings {
  id: number;
  site_title: string;
  site_description: string;
  meta_keywords: string;
  meta_description: string;
  favicon_url: string;
  logo_url: string;
  support_email: string;
  primary_color: string;
  created_at: string;
  updated_at: string;
}

export interface PublicSettings {
  site_title: string;
  site_description: string;
  meta_keywords: string;
  meta_description: string;
  favicon_url: string;
  logo_url: string;
  primary_color: string;
}

export type SiteSettingsInput = Partial<Omit<SiteSettings, "id" | "created_at" | "updated_at">>;

export function getAdminSiteSettings() {
  return request<{ settings: SiteSettings }>("/admin/panel/settings");
}

export function updateAdminSiteSettings(data: SiteSettingsInput) {
  return request<{ settings: SiteSettings }>("/admin/panel/settings", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// ═══════════════════════════════════════════════════════
// EMAIL TEMPLATES
// ═══════════════════════════════════════════════════════

export interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  html_content: string;
  text_content: string;
  variables: string[];
  created_at: string;
  updated_at: string;
}

export interface EmailTemplateInput {
  name: string;
  subject: string;
  html_content: string;
  text_content?: string;
  variables?: string[];
}

export type EmailTemplateUpdateInput = Partial<EmailTemplateInput>;

export function listEmailTemplates() {
  return request<{ templates: EmailTemplate[] }>("/admin/email-templates");
}

export function getEmailTemplate(id: number) {
  return request<{ template: EmailTemplate }>(`/admin/email-templates/${id}`);
}

export function createEmailTemplate(data: EmailTemplateInput) {
  return request<{ template: EmailTemplate }>("/admin/email-templates", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateEmailTemplate(id: number, data: EmailTemplateUpdateInput) {
  return request<{ template: EmailTemplate }>(`/admin/email-templates/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteEmailTemplate(id: number) {
  return request<{ message: string }>(`/admin/email-templates/${id}`, {
    method: "DELETE",
  });
}
