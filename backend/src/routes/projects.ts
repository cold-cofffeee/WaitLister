import { Router, Response } from "express";
import { db } from "../db/client";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { createProjectSchema } from "../validators";

const router = Router();

// All project routes require authentication
router.use(authMiddleware);

// ── POST /projects — Create a new project ───────────
router.post("/", validate(createProjectSchema), async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, slug, logo_url } = req.body;
    const userId = req.userId!;

    // Check slug uniqueness
    const existing = await db.execute({
      sql: "SELECT id FROM projects WHERE slug = ?",
      args: [slug],
    });

    if (existing.rows.length > 0) {
      res.status(409).json({ error: "Slug already taken" });
      return;
    }

    const result = await db.execute({
      sql: "INSERT INTO projects (user_id, name, description, slug, logo_url) VALUES (?, ?, ?, ?, ?)",
      args: [userId, name, description || "", slug, logo_url || ""],
    });

    const projectId = Number(result.lastInsertRowid);

    res.status(201).json({
      project: { id: projectId, user_id: userId, name, description, slug, logo_url: logo_url || "" },
    });
  } catch (err) {
    console.error("Create project error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /projects — List current user's projects ────
router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const result = await db.execute({
      sql: `SELECT p.*, 
              (SELECT COUNT(*) FROM waitlist_entries WHERE project_id = p.id) AS total_signups,
              (SELECT COALESCE(SUM(referral_count), 0) FROM waitlist_entries WHERE project_id = p.id) AS total_referrals
            FROM projects p
            WHERE p.user_id = ?
            ORDER BY p.created_at DESC`,
      args: [userId],
    });

    res.json({ projects: result.rows });
  } catch (err) {
    console.error("List projects error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /projects/:slug — Get project details ───────
router.get("/:slug", async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const slug = req.params.slug as string;

    const result = await db.execute({
      sql: `SELECT p.*, 
              (SELECT COUNT(*) FROM waitlist_entries WHERE project_id = p.id) AS total_signups,
              (SELECT COALESCE(SUM(referral_count), 0) FROM waitlist_entries WHERE project_id = p.id) AS total_referrals
            FROM projects p
            WHERE p.slug = ? AND p.user_id = ?`,
      args: [slug, userId],
    });

    if (result.rows.length === 0) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    res.json({ project: result.rows[0] });
  } catch (err) {
    console.error("Get project error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
