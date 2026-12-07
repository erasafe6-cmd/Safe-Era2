CREATE TABLE IF NOT EXISTS incidents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  external_hash TEXT NOT NULL UNIQUE,
  source_name TEXT NOT NULL,
  source_domain TEXT NOT NULL,
  source_url TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  summary_ar TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Global',
  city TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  industry TEXT NOT NULL,
  severity TEXT NOT NULL,
  severity_score INTEGER NOT NULL DEFAULT 50,
  confidence INTEGER NOT NULL DEFAULT 80,
  breaking_score INTEGER NOT NULL DEFAULT 0,
  deaths INTEGER NOT NULL DEFAULT 0,
  injuries INTEGER NOT NULL DEFAULT 0,
  priority TEXT NOT NULL,
  trust_score INTEGER NOT NULL,
  relevance_score INTEGER NOT NULL,
  facts_json TEXT NOT NULL DEFAULT '[]',
  root_causes_json TEXT NOT NULL DEFAULT '[]',
  corrective_actions_json TEXT NOT NULL DEFAULT '[]',
  related_standards_json TEXT NOT NULL DEFAULT '[]',
  raw_json TEXT NOT NULL DEFAULT '{}',
  published_at TEXT NOT NULL,
  collected_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_incidents_priority ON incidents(priority);
CREATE INDEX IF NOT EXISTS idx_incidents_published_at ON incidents(published_at DESC);

CREATE TABLE IF NOT EXISTS ticker_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL,
  priority TEXT NOT NULL,
  badge TEXT NOT NULL,
  headline_ar TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Global',
  breaking_score INTEGER NOT NULL DEFAULT 0,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_ticker_created_at ON ticker_items(created_at DESC);
