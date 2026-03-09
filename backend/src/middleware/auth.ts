import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";

// Extend Express Request to carry authenticated user info
export interface AuthRequest extends Request {
  userId?: number;
  userEmail?: string;
  userRole?: string;
}

/**
 * JWT authentication middleware.
 * Expects header: Authorization: Bearer <token>
 */
export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  const token = header.split(" ")[1];

  try {
    const payload = jwt.verify(token, config.jwtSecret) as {
      userId: number;
      email: string;
      role?: string;
    };
    req.userId = payload.userId;
    req.userEmail = payload.email;
    req.userRole = payload.role || "user";
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}
