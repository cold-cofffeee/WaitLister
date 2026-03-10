import { Router, Response } from "express";
import jwt from "jsonwebtoken";
import os from "os";
import { db } from "../db/client";
import { config } from "../config";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { requireAdmin } from "../middleware/requireAdmin";
import { validate } from "../middleware/validate";
import { getSiteSettings, updateSiteSettings } from "../services/siteSettings";
import { siteSettingsSchema } from "../validators";

const router = Router();

// All admin panel routes require auth + admin role
router.use(authMiddleware);
router.use(requireAdmin);

// ═══════════════════════════════════════════════════════
// 1. GLOBAL ANALYTICS
// ═══════════════════════════════════════════════════════

// GET /admin/panel/analytics — Platform-wide metrics + chart data
router.get("/analytics", async (_req: AuthRequest, res: Response) => {
  try {
    const [usersR, projectsR, signupsR, referralsR, errors24hR] = await Promise.all([
      db.execute("SELECT COUNT(*) AS c FROM users"),
      db.execute("SELECT COUNT(*) AS c FROM projects"),
      db.execute("SELECT COUNT(*) AS c FROM waitlist_entries"),
      db.execute("SELECT COALESCE(SUM(referral_count), 0) AS c FROM waitlist_entries"),
      db.execute("SELECT COUNT(*) AS c FROM errors WHERE created_at >= datetime('now', '-24 hours')"),
    ]);

    // Signups per day (last 30 days)
    const signupsPerDay = await db.execute(
      `SELECT DATE(created_at) AS day, COUNT(*) AS count
       FROM waitlist_entries
       WHERE created_at >= datetime('now', '-30 days')
       GROUP BY DATE(created_at)
       ORDER BY day ASC`
    );

    // Projects created per day (last 30 days)
    const projectsPerDay = await db.execute(
      `SELECT DATE(created_at) AS day, COUNT(*) AS count
       FROM projects
       WHERE created_at >= datetime('now', '-30 days')
       GROUP BY DATE(created_at)
       ORDER BY day ASC`
    );

    // Users registered per day (last 30 days)
    const usersPerDay = await db.execute(
      `SELECT DATE(created_at) AS day, COUNT(*) AS count
       FROM users
       WHERE created_at >= datetime('now', '-30 days')
       GROUP BY DATE(created_at)
       ORDER BY day ASC`
    );

    res.json({
      totals: {
        users: Number(usersR.rows[0].c),
        projects: Number(projectsR.rows[0].c),
        signups: Number(signupsR.rows[0].c),
        referrals: Number(referralsR.rows[0].c),
        errors_24h: Number(errors24hR.rows[0].c),
      },
      charts: {
        signups_per_day: signupsPerDay.rows.map((r) => ({ day: r.day, count: Number(r.count) })),
        projects_per_day: projectsPerDay.rows.map((r) => ({ day: r.day, count: Number(r.count) })),
        users_per_day: usersPerDay.rows.map((r) => ({ day: r.day, count: Number(r.count) })),
      },
    });
  } catch (err) {
    console.error("Admin analytics error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ═══════════════════════════════════════════════════════
// 2. USER MANAGEMENT
// ═══════════════════════════════════════════════════════

// GET /admin/panel/users — List users with search & pagination
router.get("/users", async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const search = (req.query.search as string) || "";
    const offset = (page - 1) * limit;

    let countSql = "SELECT COUNT(*) AS c FROM users";
    let dataSql = `SELECT id, email, role, created_at FROM users`;
    const args: (string | number)[] = [];

    if (search) {
      const where = " WHERE email LIKE ?";
      countSql += where;
      dataSql += where;
      args.push(`%${search}%`);
    }

    dataSql += " ORDER BY created_at DESC LIMIT ? OFFSET ?";

    const countR = await db.execute({ sql: countSql, args: args.slice() });
    const dataR = await db.execute({ sql: dataSql, args: [...args, limit, offset] });

    res.json({
      users: dataR.rows,
      pagination: {
        page,
        limit,
        total: Number(countR.rows[0].c),
        pages: Math.ceil(Number(countR.rows[0].c) / limit),
      },
    });
  } catch (err) {
    console.error("Admin users list error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /admin/panel/users/:id — Delete a user
router.delete("/users/:id", async (req: AuthRequest, res: Response) => {
  try {
    const userId = parseInt(req.params.id as string);
    if (userId === req.userId) {
      res.status(400).json({ error: "Cannot delete yourself" });
      return;
    }

    // Delete user's projects and cascade waitlist entries
    await db.execute({ sql: "DELETE FROM waitlist_entries WHERE project_id IN (SELECT id FROM projects WHERE user_id = ?)", args: [userId] });
    await db.execute({ sql: "DELETE FROM projects WHERE user_id = ?", args: [userId] });
    await db.execute({ sql: "DELETE FROM users WHERE id = ?", args: [userId] });

    res.json({ message: "User deleted" });
  } catch (err) {
    console.error("Admin delete user error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /admin/panel/users/:id/role — Promote/demote a user
router.patch("/users/:id/role", async (req: AuthRequest, res: Response) => {
  try {
    const userId = parseInt(req.params.id as string);
    const { role } = req.body;

    if (!["admin", "user"].includes(role)) {
      res.status(400).json({ error: "Invalid role. Must be 'admin' or 'user'" });
      return;
    }

    if (userId === req.userId) {
      res.status(400).json({ error: "Cannot change your own role" });
      return;
    }

    await db.execute({ sql: "UPDATE users SET role = ? WHERE id = ?", args: [role, userId] });

    res.json({ message: `User role updated to ${role}` });
  } catch (err) {
    console.error("Admin update role error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /admin/panel/users/:id/projects — View user's projects
router.get("/users/:id/projects", async (req: AuthRequest, res: Response) => {
  try {
    const userId = parseInt(req.params.id as string);

    const result = await db.execute({
      sql: `SELECT p.*,
              (SELECT COUNT(*) FROM waitlist_entries WHERE project_id = p.id) AS total_signups,
              (SELECT COALESCE(SUM(referral_count), 0) FROM waitlist_entries WHERE project_id = p.id) AS total_referrals
            FROM projects p WHERE p.user_id = ? ORDER BY p.created_at DESC`,
      args: [userId],
    });

    res.json({ projects: result.rows });
  } catch (err) {
    console.error("Admin user projects error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ═══════════════════════════════════════════════════════
// 3. PROJECT MANAGEMENT
// ═══════════════════════════════════════════════════════

// GET /admin/panel/projects — List all projects with search & pagination
router.get("/projects", async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const search = (req.query.search as string) || "";
    const offset = (page - 1) * limit;

    let countSql = `SELECT COUNT(*) AS c FROM projects p JOIN users u ON p.user_id = u.id`;
    let dataSql = `SELECT p.*, u.email AS owner_email,
                     (SELECT COUNT(*) FROM waitlist_entries WHERE project_id = p.id) AS total_signups,
                     (SELECT COALESCE(SUM(referral_count), 0) FROM waitlist_entries WHERE project_id = p.id) AS total_referrals
                   FROM projects p JOIN users u ON p.user_id = u.id`;
    const args: (string | number)[] = [];

    if (search) {
      const where = " WHERE p.slug LIKE ? OR u.email LIKE ? OR p.name LIKE ?";
      countSql += where;
      dataSql += where;
      args.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    dataSql += " ORDER BY p.created_at DESC LIMIT ? OFFSET ?";

    const countR = await db.execute({ sql: countSql, args: args.slice() });
    const dataR = await db.execute({ sql: dataSql, args: [...args, limit, offset] });

    res.json({
      projects: dataR.rows,
      pagination: {
        page,
        limit,
        total: Number(countR.rows[0].c),
        pages: Math.ceil(Number(countR.rows[0].c) / limit),
      },
    });
  } catch (err) {
    console.error("Admin projects list error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /admin/panel/projects/:id — Delete a project and its waitlist
router.delete("/projects/:id", async (req: AuthRequest, res: Response) => {
  try {
    const projectId = parseInt(req.params.id as string);
    await db.execute({ sql: "DELETE FROM waitlist_entries WHERE project_id = ?", args: [projectId] });
    await db.execute({ sql: "DELETE FROM projects WHERE id = ?", args: [projectId] });
    res.json({ message: "Project deleted" });
  } catch (err) {
    console.error("Admin delete project error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /admin/panel/projects/:id/stats — Detailed project stats
router.get("/projects/:id/stats", async (req: AuthRequest, res: Response) => {
  try {
    const projectId = parseInt(req.params.id as string);

    const [projectR, signupsR, referralsR, topR] = await Promise.all([
      db.execute({ sql: "SELECT p.*, u.email AS owner_email FROM projects p JOIN users u ON p.user_id = u.id WHERE p.id = ?", args: [projectId] }),
      db.execute({ sql: "SELECT COUNT(*) AS c FROM waitlist_entries WHERE project_id = ?", args: [projectId] }),
      db.execute({ sql: "SELECT COALESCE(SUM(referral_count), 0) AS c FROM waitlist_entries WHERE project_id = ?", args: [projectId] }),
      db.execute({ sql: "SELECT email, referral_count FROM waitlist_entries WHERE project_id = ? ORDER BY referral_count DESC, created_at ASC LIMIT 10", args: [projectId] }),
    ]);

    if (projectR.rows.length === 0) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    res.json({
      project: projectR.rows[0],
      total_signups: Number(signupsR.rows[0].c),
      total_referrals: Number(referralsR.rows[0].c),
      top_referrers: topR.rows,
    });
  } catch (err) {
    console.error("Admin project stats error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ═══════════════════════════════════════════════════════
// 4. WAITLIST MANAGEMENT
// ═══════════════════════════════════════════════════════

// GET /admin/panel/waitlist — List waitlist entries with search & pagination
router.get("/waitlist", async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const search = (req.query.search as string) || "";
    const offset = (page - 1) * limit;

    let countSql = `SELECT COUNT(*) AS c FROM waitlist_entries w JOIN projects p ON w.project_id = p.id`;
    let dataSql = `SELECT w.*, p.name AS project_name, p.slug AS project_slug
                   FROM waitlist_entries w JOIN projects p ON w.project_id = p.id`;
    const args: (string | number)[] = [];

    if (search) {
      const where = " WHERE w.email LIKE ? OR p.slug LIKE ?";
      countSql += where;
      dataSql += where;
      args.push(`%${search}%`, `%${search}%`);
    }

    dataSql += " ORDER BY w.created_at DESC LIMIT ? OFFSET ?";

    const countR = await db.execute({ sql: countSql, args: args.slice() });
    const dataR = await db.execute({ sql: dataSql, args: [...args, limit, offset] });

    res.json({
      entries: dataR.rows,
      pagination: {
        page,
        limit,
        total: Number(countR.rows[0].c),
        pages: Math.ceil(Number(countR.rows[0].c) / limit),
      },
    });
  } catch (err) {
    console.error("Admin waitlist list error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /admin/panel/waitlist/:id — Delete a waitlist entry (spam removal)
router.delete("/waitlist/:id", async (req: AuthRequest, res: Response) => {
  try {
    const entryId = parseInt(req.params.id as string);
    await db.execute({ sql: "DELETE FROM waitlist_entries WHERE id = ?", args: [entryId] });
    res.json({ message: "Entry deleted" });
  } catch (err) {
    console.error("Admin delete waitlist entry error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ═══════════════════════════════════════════════════════
// 5. IMPERSONATION
// ═══════════════════════════════════════════════════════

// POST /admin/panel/impersonate/:userId — Generate temp JWT for a user
router.post("/impersonate/:userId", async (req: AuthRequest, res: Response) => {
  try {
    const targetId = parseInt(req.params.userId as string);

    const userR = await db.execute({
      sql: "SELECT id, email, role FROM users WHERE id = ?",
      args: [targetId],
    });

    if (userR.rows.length === 0) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const target = userR.rows[0];

    // Short-lived token (1 hour) with impersonation flag
    const token = jwt.sign(
      {
        userId: Number(target.id),
        email: target.email as string,
        role: target.role as string,
        impersonatedBy: req.userId,
      },
      config.jwtSecret,
      { expiresIn: "1h" }
    );

    res.json({
      token,
      user: { id: Number(target.id), email: target.email, role: target.role },
    });
  } catch (err) {
    console.error("Admin impersonate error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ═══════════════════════════════════════════════════════
// 6. ACTIVITY FEED
// ═══════════════════════════════════════════════════════

// GET /admin/panel/activity — Latest platform activity
router.get("/activity", async (_req: AuthRequest, res: Response) => {
  try {
    const [recentUsers, recentProjects, recentSignups] = await Promise.all([
      db.execute("SELECT id, email, created_at FROM users ORDER BY created_at DESC LIMIT 10"),
      db.execute("SELECT id, name, slug, created_at FROM projects ORDER BY created_at DESC LIMIT 10"),
      db.execute(
        `SELECT w.id, w.email, w.referral_count, w.referred_by, w.created_at, p.name AS project_name, p.slug AS project_slug
         FROM waitlist_entries w JOIN projects p ON w.project_id = p.id
         ORDER BY w.created_at DESC LIMIT 15`
      ),
    ]);

    res.json({
      recent_users: recentUsers.rows,
      recent_projects: recentProjects.rows,
      recent_signups: recentSignups.rows,
    });
  } catch (err) {
    console.error("Admin activity error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ═══════════════════════════════════════════════════════
// 7. ERROR LOG MANAGEMENT
// ═══════════════════════════════════════════════════════

// GET /admin/panel/errors — List errors with pagination & filter
router.get("/errors", async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const filter = (req.query.filter as string) || "all"; // all | unresolved | resolved
    const offset = (page - 1) * limit;

    let where = "";
    if (filter === "unresolved") where = " WHERE resolved = 0";
    else if (filter === "resolved") where = " WHERE resolved = 1";

    const countR = await db.execute(`SELECT COUNT(*) AS c FROM errors${where}`);
    const dataR = await db.execute({
      sql: `SELECT id, message, stack, route, method, resolved, created_at FROM errors${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      args: [limit, offset],
    });

    res.json({
      errors: dataR.rows,
      pagination: {
        page,
        limit,
        total: Number(countR.rows[0].c),
        pages: Math.ceil(Number(countR.rows[0].c) / limit),
      },
    });
  } catch (err) {
    console.error("Admin errors list error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /admin/panel/errors/:id/resolve — Mark/unmark as resolved
router.patch("/errors/:id/resolve", async (req: AuthRequest, res: Response) => {
  try {
    const errorId = parseInt(req.params.id as string);
    const { resolved } = req.body;
    const val = resolved ? 1 : 0;
    await db.execute({ sql: "UPDATE errors SET resolved = ? WHERE id = ?", args: [val, errorId] });
    res.json({ message: resolved ? "Marked as resolved" : "Marked as unresolved" });
  } catch (err) {
    console.error("Admin resolve error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /admin/panel/errors/:id — Delete an error log
router.delete("/errors/:id", async (req: AuthRequest, res: Response) => {
  try {
    const errorId = parseInt(req.params.id as string);
    await db.execute({ sql: "DELETE FROM errors WHERE id = ?", args: [errorId] });
    res.json({ message: "Error log deleted" });
  } catch (err) {
    console.error("Admin delete error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ═══════════════════════════════════════════════════════
// 8. SYSTEM HEALTH
// ═══════════════════════════════════════════════════════

const serverStartTime = Date.now();

// GET /admin/panel/health — Detailed system health
router.get("/health", async (_req: AuthRequest, res: Response) => {
  const uptimeMs = Date.now() - serverStartTime;
  const mem = process.memoryUsage();
  const cpus = os.cpus();
  const loadAvg = os.loadavg();

  // Test database connectivity
  let dbStatus: "healthy" | "degraded" | "offline" = "offline";
  let dbLatency = 0;
  try {
    const start = Date.now();
    await db.execute("SELECT 1");
    dbLatency = Date.now() - start;
    dbStatus = dbLatency < 500 ? "healthy" : "degraded";
  } catch {
    dbStatus = "offline";
  }

  // Test Resend API reachability
  let emailStatus: "healthy" | "degraded" | "offline" = "offline";
  if (!config.resendApiKey) {
    emailStatus = "offline";
  } else {
    try {
      const start = Date.now();
      const resp = await fetch("https://api.resend.com/domains", {
        method: "GET",
        headers: { Authorization: `Bearer ${config.resendApiKey}` },
        signal: AbortSignal.timeout(5000),
      });
      const latency = Date.now() - start;
      emailStatus = resp.ok ? (latency < 2000 ? "healthy" : "degraded") : "degraded";
    } catch {
      emailStatus = "offline";
    }
  }

  // Overall status
  const overall =
    dbStatus === "healthy" && emailStatus === "healthy"
      ? "healthy"
      : dbStatus === "offline"
        ? "offline"
        : "degraded";

  res.json({
    status: overall,
    uptime_seconds: Math.floor(uptimeMs / 1000),
    uptime_formatted: formatUptime(uptimeMs),
    database: { status: dbStatus, latency_ms: dbLatency },
    email_service: { status: emailStatus },
    memory: {
      rss_mb: Math.round(mem.rss / 1024 / 1024),
      heap_used_mb: Math.round(mem.heapUsed / 1024 / 1024),
      heap_total_mb: Math.round(mem.heapTotal / 1024 / 1024),
    },
    cpu: {
      cores: cpus.length,
      model: cpus[0]?.model || "unknown",
      load_avg_1m: loadAvg[0]?.toFixed(2),
    },
    node_version: process.version,
    timestamp: new Date().toISOString(),
  });
});

function formatUptime(ms: number): string {
  const secs = Math.floor(ms / 1000);
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(" ");
}

// ═══════════════════════════════════════════════════════
// 9. SITE SETTINGS
// ═══════════════════════════════════════════════════════

// GET /admin/panel/settings — Retrieve singleton settings row
router.get("/settings", async (_req: AuthRequest, res: Response) => {
  try {
    const settings = await getSiteSettings();
    res.json({ settings });
  } catch (err) {
    console.error("Admin get settings error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /admin/panel/settings — Update settings (partial update)
router.patch("/settings", validate(siteSettingsSchema), async (req: AuthRequest, res: Response) => {
  try {
    const settings = await updateSiteSettings(req.body);
    res.json({ settings });
  } catch (err) {
    console.error("Admin update settings error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
