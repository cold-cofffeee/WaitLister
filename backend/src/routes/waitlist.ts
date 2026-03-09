import { Router, Request, Response } from "express";
import { db } from "../db/client";
import { config } from "../config";
import { validate } from "../middleware/validate";
import { waitlistJoinSchema } from "../validators";
import { sendWelcomeEmail } from "../services/email";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import crypto from "crypto";

const router = Router();

/** Generate a short uppercase referral code */
function generateReferralCode(): string {
  return crypto.randomBytes(4).toString("hex").toUpperCase(); // 8 chars, e.g. "A3F1B2C8"
}

// ── POST /waitlist/:slug/join — Join a waitlist ─────
router.post("/:slug/join", validate(waitlistJoinSchema), async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;
    const { email, ref } = req.body;

    // Look up the project
    const projectResult = await db.execute({
      sql: "SELECT id, name FROM projects WHERE slug = ?",
      args: [slug],
    });

    if (projectResult.rows.length === 0) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const project = projectResult.rows[0];
    const projectId = Number(project.id);

    // Check if already on waitlist
    const exists = await db.execute({
      sql: "SELECT id FROM waitlist_entries WHERE project_id = ? AND email = ?",
      args: [projectId, email],
    });

    if (exists.rows.length > 0) {
      res.status(409).json({ error: "Email already on this waitlist" });
      return;
    }

    // Generate unique referral code
    let referralCode = generateReferralCode();
    let attempts = 0;
    while (attempts < 5) {
      const dup = await db.execute({
        sql: "SELECT id FROM waitlist_entries WHERE referral_code = ?",
        args: [referralCode],
      });
      if (dup.rows.length === 0) break;
      referralCode = generateReferralCode();
      attempts++;
    }

    // If there's a referral code, credit the referrer
    let referredBy: string | null = null;
    if (ref) {
      const referrer = await db.execute({
        sql: "SELECT id FROM waitlist_entries WHERE referral_code = ? AND project_id = ?",
        args: [ref, projectId],
      });

      if (referrer.rows.length > 0) {
        referredBy = ref;
        // Increment referrer's referral_count
        await db.execute({
          sql: "UPDATE waitlist_entries SET referral_count = referral_count + 1 WHERE referral_code = ? AND project_id = ?",
          args: [ref, projectId],
        });
      }
    }

    // Insert the new waitlist entry
    await db.execute({
      sql: "INSERT INTO waitlist_entries (project_id, email, referral_code, referred_by) VALUES (?, ?, ?, ?)",
      args: [projectId, email, referralCode, referredBy],
    });

    // Calculate position: users with more referrals or earlier signup are ahead
    const positionResult = await db.execute({
      sql: `SELECT COUNT(*) + 1 AS position
            FROM waitlist_entries
            WHERE project_id = ?
              AND (referral_count > 0 OR created_at < (SELECT created_at FROM waitlist_entries WHERE referral_code = ?))`,
      args: [projectId, referralCode],
    });

    const position = Number(positionResult.rows[0].position);

    // Build referral link
    const referralLink = `${config.frontendUrl}/join/${slug}?ref=${referralCode}`;

    // Send welcome email (fire and forget)
    sendWelcomeEmail({
      to: email,
      projectName: project.name as string,
      referralLink,
      position,
    });

    res.status(201).json({
      message: "Successfully joined the waitlist!",
      referral_code: referralCode,
      referral_link: referralLink,
      position,
    });
  } catch (err) {
    console.error("Waitlist join error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /waitlist/:slug/leaderboard — Public leaderboard ─
router.get("/:slug/leaderboard", async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;

    const projectResult = await db.execute({
      sql: "SELECT id, name, description, logo_url FROM projects WHERE slug = ?",
      args: [slug],
    });

    if (projectResult.rows.length === 0) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const project = projectResult.rows[0];
    const projectId = Number(project.id);

    // Top 10 by referral_count, then by earliest signup
    const leaderboard = await db.execute({
      sql: `SELECT email, referral_count
            FROM waitlist_entries
            WHERE project_id = ?
            ORDER BY referral_count DESC, created_at ASC
            LIMIT 10`,
      args: [projectId],
    });

    // Mask emails for privacy (e.g., j***@gmail.com)
    const entries = leaderboard.rows.map((row, idx) => {
      const email = row.email as string;
      const [local, domain] = email.split("@");
      const masked = local.charAt(0) + "***@" + domain;
      return {
        rank: idx + 1,
        email: masked,
        referral_count: Number(row.referral_count),
      };
    });

    // Total signups for this project
    const totalResult = await db.execute({
      sql: "SELECT COUNT(*) AS total FROM waitlist_entries WHERE project_id = ?",
      args: [projectId],
    });

    res.json({
      project: {
        name: project.name,
        description: project.description,
        logo_url: project.logo_url,
      },
      total_signups: Number(totalResult.rows[0].total),
      leaderboard: entries,
    });
  } catch (err) {
    console.error("Leaderboard error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /waitlist/:slug/info — Public project info for the waitlist page ─
router.get("/:slug/info", async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;

    const projectResult = await db.execute({
      sql: "SELECT id, name, description, logo_url FROM projects WHERE slug = ?",
      args: [slug],
    });

    if (projectResult.rows.length === 0) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const project = projectResult.rows[0];
    const projectId = Number(project.id);

    const totalResult = await db.execute({
      sql: "SELECT COUNT(*) AS total FROM waitlist_entries WHERE project_id = ?",
      args: [projectId],
    });

    res.json({
      project: {
        name: project.name,
        description: project.description,
        logo_url: project.logo_url,
        slug,
      },
      total_signups: Number(totalResult.rows[0].total),
    });
  } catch (err) {
    console.error("Project info error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /admin/export/:slug — Export waitlist emails as CSV (auth required) ─
export const adminRouter = Router();
adminRouter.use(authMiddleware);

adminRouter.get("/export/:slug", async (req: AuthRequest, res: Response) => {
  try {
    const slug = req.params.slug as string;
    const userId = req.userId!;

    // Verify ownership
    const project = await db.execute({
      sql: "SELECT id FROM projects WHERE slug = ? AND user_id = ?",
      args: [slug, userId],
    });

    if (project.rows.length === 0) {
      res.status(404).json({ error: "Project not found or access denied" });
      return;
    }

    const projectId = Number(project.rows[0].id);

    const entries = await db.execute({
      sql: `SELECT email, referral_code, referred_by, referral_count, created_at
            FROM waitlist_entries
            WHERE project_id = ?
            ORDER BY referral_count DESC, created_at ASC`,
      args: [projectId],
    });

    // Build CSV
    const header = "email,referral_code,referred_by,referral_count,created_at";
    const rows = entries.rows.map(
      (r) => `${r.email},${r.referral_code},${r.referred_by || ""},${r.referral_count},${r.created_at}`
    );
    const csv = [header, ...rows].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${slug}-waitlist.csv"`);
    res.send(csv);
  } catch (err) {
    console.error("Export error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
