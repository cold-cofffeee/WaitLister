// SQL statements that define the LaunchList database schema.
// Turso uses libSQL (SQLite-compatible) so we use SQLite syntax.

export const schema = [
  `CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'user',
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );`,

  `CREATE TABLE IF NOT EXISTS projects (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    name        TEXT    NOT NULL,
    description TEXT    NOT NULL DEFAULT '',
    slug        TEXT    NOT NULL UNIQUE,
    logo_url    TEXT    NOT NULL DEFAULT '',
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );`,

  `CREATE TABLE IF NOT EXISTS waitlist_entries (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id     INTEGER NOT NULL,
    email          TEXT    NOT NULL,
    referral_code  TEXT    NOT NULL UNIQUE,
    referred_by    TEXT,
    referral_count INTEGER NOT NULL DEFAULT 0,
    created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    UNIQUE(project_id, email)
  );`,

  `CREATE TABLE IF NOT EXISTS errors (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    message    TEXT    NOT NULL,
    stack      TEXT,
    route      TEXT,
    method     TEXT,
    resolved   INTEGER NOT NULL DEFAULT 0,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );`,

  `CREATE TABLE IF NOT EXISTS site_settings (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    site_title       TEXT    NOT NULL DEFAULT 'LaunchList',
    site_description TEXT    NOT NULL DEFAULT '',
    meta_keywords    TEXT    NOT NULL DEFAULT '',
    meta_description TEXT    NOT NULL DEFAULT '',
    favicon_url      TEXT    NOT NULL DEFAULT '',
    logo_url         TEXT    NOT NULL DEFAULT '',
    support_email    TEXT    NOT NULL DEFAULT '',
    primary_color    TEXT    NOT NULL DEFAULT '#4f46e5',
    created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT    NOT NULL DEFAULT (datetime('now'))
  );`,

  `CREATE TABLE IF NOT EXISTS email_templates (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT    NOT NULL UNIQUE,
    subject      TEXT    NOT NULL DEFAULT '',
    html_content TEXT    NOT NULL DEFAULT '',
    text_content TEXT    NOT NULL DEFAULT '',
    variables    TEXT    NOT NULL DEFAULT '[]',
    created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
  );`,
];
