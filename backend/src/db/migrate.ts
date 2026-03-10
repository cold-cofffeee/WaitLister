// Migration script — run with `npm run db:migrate`
// Creates all tables in Turso if they don't exist yet.

import { db } from "./client";
import { schema } from "./schema";
import { DEFAULT_TEMPLATES } from "./seedTemplates";

// Incremental migrations that ALTER existing tables
const alterMigrations = [
  {
    name: "add_role_to_users",
    sql: `ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'`,
  },
  {
    name: "add_resolved_to_errors",
    sql: `ALTER TABLE errors ADD COLUMN resolved INTEGER NOT NULL DEFAULT 0`,
  },
];

async function migrate() {
  console.log("Running database migrations...");

  // Create tables
  for (const statement of schema) {
    await db.execute(statement);
    console.log("  ✓ Executed:", statement.slice(0, 60).replace(/\n/g, " ") + "...");
  }

  // Run ALTER migrations (skip if column already exists)
  for (const m of alterMigrations) {
    try {
      await db.execute(m.sql);
      console.log(`  ✓ Migration: ${m.name}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("duplicate column") || msg.includes("already exists")) {
        console.log(`  ⏭ Skipped (already applied): ${m.name}`);
      } else {
        throw err;
      }
    }
  }

  // Seed default email templates
  await seedDefaultTemplates();

  console.log("Migrations complete.");
  process.exit(0);
}

async function seedDefaultTemplates() {
  for (const t of DEFAULT_TEMPLATES) {
    try {
      await db.execute({
        sql: `INSERT INTO email_templates (name, subject, html_content, text_content, variables)
              VALUES (?, ?, ?, ?, ?)`,
        args: [t.name, t.subject, t.html_content, t.text_content, JSON.stringify(t.variables)],
      });
      console.log(`  ✓ Seeded template: ${t.name}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("UNIQUE constraint") || msg.includes("already exists")) {
        console.log(`  ⏭ Template exists already: ${t.name}`);
      } else {
        throw err;
      }
    }
  }
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
