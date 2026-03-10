import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { config } from "./config";

import authRoutes from "./routes/auth";
import projectRoutes from "./routes/projects";
import waitlistRoutes, { adminRouter } from "./routes/waitlist";
import adminPanelRoutes from "./routes/adminPanel";
import emailTemplateRoutes from "./routes/emailTemplates";
import { errorLogger } from "./middleware/errorLogger";
import { getSiteSettings } from "./services/siteSettings";

const app = express();

// ── Global Middleware ───────────────────────────────
app.use(cors({ origin: config.frontendUrl, credentials: true }));
app.use(express.json({ limit: "1mb" }));

// Rate limiting — 100 requests per minute per IP
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please try again later" },
});
app.use(limiter);

// Stricter limiter for auth routes — 20 per minute
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: "Too many auth attempts, please try again later" },
});

// ── Routes ──────────────────────────────────────────
app.use("/favicon.ico", express.static("../frontend/public/favicon.ico"));

// Public settings — no auth required (used by SSR metadata in Next.js)
app.get("/public/settings", async (_req, res) => {
  try {
    const s = await getSiteSettings();
    res.json({
      site_title:       s.site_title,
      site_description: s.site_description,
      meta_keywords:    s.meta_keywords,
      meta_description: s.meta_description,
      favicon_url:      s.favicon_url,
      logo_url:         s.logo_url,
      primary_color:    s.primary_color,
    });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

app.use("/auth", authLimiter, authRoutes);
app.use("/projects", projectRoutes);
app.use("/waitlist", waitlistRoutes);
app.use("/admin", adminRouter);app.use("/admin/panel", adminPanelRoutes);
app.use("/admin/email-templates", emailTemplateRoutes);
// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ── Error Logging (must be after all routes) ────────
app.use(errorLogger);

// ── Start Server ────────────────────────────────────
app.listen(config.port, () => {
  console.log(`🚀 LaunchList API running on http://localhost:${config.port}`);
  console.log(`   Environment: ${config.nodeEnv}`);
});

export default app;
