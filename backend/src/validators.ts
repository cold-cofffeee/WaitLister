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

// ── Site Settings ───────────────────────────────────
export const siteSettingsSchema = z.object({
  site_title:       z.string().min(1).max(200).optional(),
  site_description: z.string().max(500).optional(),
  meta_keywords:    z.string().max(500).optional(),
  meta_description: z.string().max(500).optional(),
  favicon_url:      z.string().url("Invalid URL").optional().or(z.literal("")),
  logo_url:         z.string().url("Invalid URL").optional().or(z.literal("")),
  support_email:    z.string().email("Invalid email").optional().or(z.literal("")),
  primary_color:    z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid hex color").optional(),
});

// ── Email Templates ─────────────────────────────────
export const emailTemplateSchema = z.object({
  name:         z.string().min(1).max(100).regex(/^[a-z0-9_]+$/, "Only lowercase letters, digits and underscores"),
  subject:      z.string().min(1).max(500),
  html_content: z.string().min(1),
  text_content: z.string().optional().default(""),
  variables:    z.array(z.string().max(100)).optional().default([]),
});

export const emailTemplateUpdateSchema = z.object({
  name:         z.string().min(1).max(100).regex(/^[a-z0-9_]+$/, "Only lowercase letters, digits and underscores").optional(),
  subject:      z.string().min(1).max(500).optional(),
  html_content: z.string().min(1).optional(),
  text_content: z.string().optional(),
  variables:    z.array(z.string().max(100)).optional(),
});
