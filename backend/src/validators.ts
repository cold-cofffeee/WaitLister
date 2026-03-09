import { z } from "zod";

// ── Auth ────────────────────────────────────────────
export const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// ── Projects ────────────────────────────────────────
export const createProjectSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).default(""),
  slug: z
    .string()
    .min(3, "Slug must be at least 3 characters")
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens only"),
  logo_url: z.string().url("Invalid URL").optional().or(z.literal("")),
});

// ── Waitlist ────────────────────────────────────────
export const waitlistJoinSchema = z.object({
  email: z.string().email("Invalid email address"),
  ref: z.string().optional(), // referral code
});
