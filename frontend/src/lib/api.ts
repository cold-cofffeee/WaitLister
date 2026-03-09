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

// ── Admin ───────────────────────────────────────────
export function exportCSV(slug: string) {
  return request<string>(`/admin/export/${encodeURIComponent(slug)}`);
}
