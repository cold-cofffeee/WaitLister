import { Request, Response, NextFunction } from "express";
import { db } from "../db/client";

/**
 * Express error-handling middleware.
 * Captures unhandled errors, stores them in the errors table,
 * and returns a generic 500 response.
 */
export function errorLogger(err: Error, req: Request, res: Response, _next: NextFunction) {
  const message = err.message || "Unknown error";
  const stack = err.stack || "";
  const route = req.originalUrl || req.url || "unknown";
  const method = req.method || "unknown";

  // Fire-and-forget write to DB — don't let logging failure break the response
  db.execute({
    sql: "INSERT INTO errors (message, stack, route, method) VALUES (?, ?, ?, ?)",
    args: [message, stack, route, method],
  }).catch((logErr) => {
    console.error("Failed to log error to DB:", logErr);
  });

  console.error(`[ERROR] ${method} ${route}:`, message);

  if (!res.headersSent) {
    res.status(500).json({ error: "Internal server error" });
  }
}
