import { Response, NextFunction } from "express";
import { AuthRequest } from "./auth";

/**
 * Middleware that requires the authenticated user to have the "admin" role.
 * Must be used AFTER authMiddleware.
 */
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.userRole !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
}
