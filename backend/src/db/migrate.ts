// Migration script — run with `npm run db:migrate`
// Creates all tables in Turso if they don't exist yet.

import { db } from "./client";
import { schema } from "./schema";

async function migrate() {
  console.log("Running database migrations...");

  for (const statement of schema) {
    await db.execute(statement);
    console.log("  ✓ Executed:", statement.slice(0, 60).replace(/\n/g, " ") + "...");
  }

  console.log("Migrations complete.");
  process.exit(0);
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
