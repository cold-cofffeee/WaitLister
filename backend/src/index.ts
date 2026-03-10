import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { config } from "./config";

import authRoutes from "./routes/auth";
import projectRoutes from "./routes/projects";
import waitlistRoutes, { adminRouter } from "./routes/waitlist";
import adminPanelRoutes from "./routes/adminPanel";
import { errorLogger } from "./middleware/errorLogger";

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
app.use("/auth", authLimiter, authRoutes);
app.use("/projects", projectRoutes);
app.use("/waitlist", waitlistRoutes);
app.use("/admin", adminRouter);app.use("/admin/panel", adminPanelRoutes);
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
