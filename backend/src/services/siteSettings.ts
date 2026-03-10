import { db } from "../db/client";

export interface SiteSettings {
  id: number;
  site_title: string;
  site_description: string;
  meta_keywords: string;
  meta_description: string;
  favicon_url: string;
  logo_url: string;
  support_email: string;
  primary_color: string;
  created_at: string;
  updated_at: string;
}

export type SiteSettingsInput = Omit<SiteSettings, "id" | "created_at" | "updated_at">;

// Whitelisted updatable fields — prevents SQL injection via dynamic field names
const ALLOWED_FIELDS = new Set<string>([
  "site_title",
  "site_description",
  "meta_keywords",
  "meta_description",
  "favicon_url",
  "logo_url",
  "support_email",
  "primary_color",
]);

// ── In-memory cache ────────────────────────────────────────────────────────
let cache: SiteSettings | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 60_000;

export function invalidateSettingsCache() {
  cache = null;
  cacheExpiry = 0;
}

// ── Read ───────────────────────────────────────────────────────────────────
export async function getSiteSettings(): Promise<SiteSettings> {
  if (cache && Date.now() < cacheExpiry) return cache;

  let row = (await db.execute("SELECT * FROM site_settings ORDER BY id ASC LIMIT 1")).rows[0];

  if (!row) {
    // Bootstrap default singleton row
    await db.execute(
      `INSERT INTO site_settings
         (site_title, site_description, meta_keywords, meta_description,
          favicon_url, logo_url, support_email, primary_color)
       VALUES
         ('LaunchList', 'Create viral waitlist pages for your startup.', '', '',
          '', '', '', '#4f46e5')`
    );
    row = (await db.execute("SELECT * FROM site_settings ORDER BY id ASC LIMIT 1")).rows[0];
  }

  cache = row as unknown as SiteSettings;
  cacheExpiry = Date.now() + CACHE_TTL_MS;
  return cache;
}

// ── Write ──────────────────────────────────────────────────────────────────
export async function updateSiteSettings(data: Partial<SiteSettingsInput>): Promise<SiteSettings> {
  // Ensure singleton exists before updating
  await getSiteSettings();

  const fields = Object.keys(data).filter((f) => ALLOWED_FIELDS.has(f));
  if (fields.length === 0) return getSiteSettings();

  const setClauses = fields.map((f) => `${f} = ?`).join(", ");
  const values: (string | number | null)[] = fields.map(
    (f) => (data as Record<string, string | number | null>)[f]
  );

  await db.execute({
    sql: `UPDATE site_settings
          SET ${setClauses}, updated_at = datetime('now')
          WHERE id = (SELECT id FROM site_settings ORDER BY id ASC LIMIT 1)`,
    args: values,
  });

  invalidateSettingsCache();
  return getSiteSettings();
}
