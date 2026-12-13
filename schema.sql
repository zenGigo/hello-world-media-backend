-- Hello World Media — Cloudflare D1 (SQLite) schema
--   npx wrangler d1 execute helloworldmediadb --remote --file=./schema.sql
-- (Local test: --local. Nayi database ke liye ye file kaafi hai;
--  purani database par migrations/0002_blog_category.sql aur
--  migrations/0003_logo.sql chalao, phir seed.sql dobara.)
-- Seed data seed.sql me hai (is file ke baad chalao). Free tier only.
--
-- Language columns: name/description/tag = Hinglish (default),
-- *_hi = Hindi (Devanagari), *_en = English. Khaali ho to frontend
-- Hinglish text hi dikhata hai — admin ka likha jaisa hai waisa dikhta hai.

PRAGMA foreign_keys = ON;

-- admin_password_hash khaali rehta hai jab tak Aadil Admin me password
-- nahi badalta; tab tak login ADMIN_PASSWORD secret se check hota hai.
CREATE TABLE IF NOT EXISTS site_content (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS services (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  description    TEXT NOT NULL DEFAULT '',
  icon           TEXT NOT NULL DEFAULT '',
  name_hi        TEXT NOT NULL DEFAULT '',
  description_hi TEXT NOT NULL DEFAULT '',
  name_en        TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  sort_order     INTEGER NOT NULL DEFAULT 0
);

-- link khaali = koi live link nahi (jaise Pankaj Jyoti). Nakli link kabhi nahi.
-- category: 'work' = Hamara Kaam box, 'blog' = Hamare Blog box.
CREATE TABLE IF NOT EXISTS work_items (
  id             TEXT PRIMARY KEY,
  category       TEXT NOT NULL DEFAULT 'work',
  name           TEXT NOT NULL,
  description    TEXT NOT NULL DEFAULT '',
  link           TEXT NOT NULL DEFAULT '',
  logo_url       TEXT NOT NULL DEFAULT '',
  tag            TEXT NOT NULL DEFAULT '',
  name_hi        TEXT NOT NULL DEFAULT '',
  description_hi TEXT NOT NULL DEFAULT '',
  tag_hi         TEXT NOT NULL DEFAULT '',
  name_en        TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  tag_en         TEXT NOT NULL DEFAULT '',
  sort_order     INTEGER NOT NULL DEFAULT 0,
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
