import { Router, Response } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { requireAdmin } from "../middleware/requireAdmin";
import { validate } from "../middleware/validate";
import {
  listEmailTemplates,
  getEmailTemplate,
  createEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
} from "../services/emailTemplates";
import { emailTemplateSchema, emailTemplateUpdateSchema } from "../validators";

const router = Router();

// All email template routes require auth + admin role
router.use(authMiddleware);
router.use(requireAdmin);

// ── GET /admin/email-templates ─────────────────────────────────────────────
router.get("/", async (_req: AuthRequest, res: Response) => {
  try {
    const templates = await listEmailTemplates();
    // Parse variables JSON for each template
    const parsed = templates.map((t) => ({
      ...t,
      variables: safeParseJson(t.variables, []),
    }));
    res.json({ templates: parsed });
  } catch (err) {
    console.error("List email templates error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /admin/email-templates/:id ────────────────────────────────────────
router.get("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (!isFinite(id)) { res.status(400).json({ error: "Invalid id" }); return; }

    const template = await getEmailTemplate(id);
    if (!template) { res.status(404).json({ error: "Template not found" }); return; }

    res.json({ template: { ...template, variables: safeParseJson(template.variables, []) } });
  } catch (err) {
    console.error("Get email template error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /admin/email-templates ───────────────────────────────────────────
router.post("/", validate(emailTemplateSchema), async (req: AuthRequest, res: Response) => {
  try {
    const template = await createEmailTemplate(req.body);
    res.status(201).json({ template: { ...template, variables: safeParseJson(template.variables, []) } });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("UNIQUE constraint") || msg.includes("already exists")) {
      res.status(409).json({ error: "A template with that name already exists" });
      return;
    }
    console.error("Create email template error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PATCH /admin/email-templates/:id ─────────────────────────────────────
router.patch("/:id", validate(emailTemplateUpdateSchema), async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (!isFinite(id)) { res.status(400).json({ error: "Invalid id" }); return; }

    const template = await updateEmailTemplate(id, req.body);
    if (!template) { res.status(404).json({ error: "Template not found" }); return; }

    res.json({ template: { ...template, variables: safeParseJson(template.variables, []) } });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("UNIQUE constraint") || msg.includes("already exists")) {
      res.status(409).json({ error: "A template with that name already exists" });
      return;
    }
    console.error("Update email template error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── DELETE /admin/email-templates/:id ─────────────────────────────────────
router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (!isFinite(id)) { res.status(400).json({ error: "Invalid id" }); return; }

    const deleted = await deleteEmailTemplate(id);
    if (!deleted) { res.status(404).json({ error: "Template not found" }); return; }

    res.json({ message: "Template deleted" });
  } catch (err) {
    console.error("Delete email template error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

function safeParseJson(val: unknown, fallback: unknown): unknown {
  if (typeof val !== "string") return fallback;
  try { return JSON.parse(val); } catch { return fallback; }
}

export default router;
