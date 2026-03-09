import { Router, Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { db } from "../db/client";
import { config } from "../config";
import { validate } from "../middleware/validate";
import { signupSchema, loginSchema } from "../validators";

const router = Router();

// ── POST /auth/signup ───────────────────────────────
router.post("/signup", validate(signupSchema), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Check if user already exists
    const existing = await db.execute({
      sql: "SELECT id FROM users WHERE email = ?",
      args: [email],
    });

    if (existing.rows.length > 0) {
      res.status(409).json({ error: "Email already registered" });
      return;
    }

    // Hash password with bcrypt (12 salt rounds)
    const passwordHash = await bcrypt.hash(password, 12);

    const result = await db.execute({
      sql: "INSERT INTO users (email, password_hash) VALUES (?, ?)",
      args: [email, passwordHash],
    });

    const userId = Number(result.lastInsertRowid);

    // Generate JWT
    const token = jwt.sign({ userId, email, role: "user" }, config.jwtSecret, {
      expiresIn: "7d",
    });

    res.status(201).json({ token, user: { id: userId, email, role: "user" } });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /auth/login ────────────────────────────────
router.post("/login", validate(loginSchema), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const result = await db.execute({
      sql: "SELECT id, email, password_hash, role FROM users WHERE email = ?",
      args: [email],
    });

    if (result.rows.length === 0) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const user = result.rows[0];
    const passwordValid = await bcrypt.compare(password, user.password_hash as string);

    if (!passwordValid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const userId = Number(user.id);

    const role = (user.role as string) || "user";

    const token = jwt.sign({ userId, email, role }, config.jwtSecret, {
      expiresIn: "7d",
    });

    res.json({ token, user: { id: userId, email, role } });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
