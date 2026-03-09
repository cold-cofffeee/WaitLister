import dotenv from "dotenv";

dotenv.config();

// Fail fast if critical environment variables are missing
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  port: parseInt(process.env.PORT || "4000", 10),
  nodeEnv: process.env.NODE_ENV || "development",

  // Turso
  turso: {
    databaseUrl: requireEnv("TURSO_DATABASE_URL"),
    authToken: requireEnv("TURSO_AUTH_TOKEN"),
  },

  // JWT — must be set; no insecure fallback
  jwtSecret: requireEnv("JWT_SECRET"),

  // Resend (optional in dev — emails will be logged to console)
  resendApiKey: process.env.RESEND_API_KEY || "",
  fromEmail: process.env.FROM_EMAIL || "onboarding@resend.dev",

  // Frontend
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
};
