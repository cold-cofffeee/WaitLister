import { createClient } from "@libsql/client";
import { config } from "../config";

// Turso (libSQL) database client — singleton
export const db = createClient({
  url: config.turso.databaseUrl,
  authToken: config.turso.authToken,
});
