import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.resolve(DATA_DIR, 'safety-intelligence.db');
const SCHEMA_PATH = path.resolve(__dirname, 'schema.sql');

let dbInstance: DatabaseSync | null = null;

function ensureColumnMigrations(db: DatabaseSync) {
  const incidentCols = db.prepare('PRAGMA table_info(incidents)').all() as Array<{ name: string }>;
  const incNames = new Set(incidentCols.map((c) => c.name));
  const incAdditions: Array<[string, string]> = [
    ['country', "TEXT NOT NULL DEFAULT 'Global'"],
    ['city', "TEXT NOT NULL DEFAULT ''"],
    ['severity_score', 'INTEGER NOT NULL DEFAULT 50'],
    ['confidence', 'INTEGER NOT NULL DEFAULT 80'],
    ['breaking_score', 'INTEGER NOT NULL DEFAULT 0'],
    ['deaths', 'INTEGER NOT NULL DEFAULT 0'],
    ['injuries', 'INTEGER NOT NULL DEFAULT 0'],
    ['raw_json', "TEXT NOT NULL DEFAULT '{}'"],
  ];
  for (const [col, def] of incAdditions) {
    if (!incNames.has(col)) {
      db.exec(`ALTER TABLE incidents ADD COLUMN ${col} ${def};`);
    }
  }

  const tickerCols = db.prepare('PRAGMA table_info(ticker_items)').all() as Array<{ name: string }>;
  const tkNames = new Set(tickerCols.map((c) => c.name));
  const tkAdditions: Array<[string, string]> = [
    ['country', "TEXT NOT NULL DEFAULT 'Global'"],
    ['breaking_score', 'INTEGER NOT NULL DEFAULT 0'],
  ];
  for (const [col, def] of tkAdditions) {
    if (!tkNames.has(col)) {
      db.exec(`ALTER TABLE ticker_items ADD COLUMN ${col} ${def};`);
    }
  }

  db.exec('CREATE INDEX IF NOT EXISTS idx_incidents_breaking ON incidents(breaking_score DESC);');
}

export function getSafetyDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  db.exec(schemaSql);
  ensureColumnMigrations(db);
  dbInstance = db;
  return db;
}

export interface StoredIncidentRow {
  id: number;
  external_hash: string;
  source_name: string;
  source_domain: string;
  source_url: string;
  title_en: string;
  title_ar: string;
  summary_ar: string;
  country: string;
  city: string;
  category: string;
  industry: string;
  severity: string;
  severity_score: number;
  confidence: number;
  breaking_score: number;
  deaths: number;
  injuries: number;
  priority: 'critical' | 'important' | 'informational';
  trust_score: number;
  relevance_score: number;
  facts_json: string;
  root_causes_json: string;
  corrective_actions_json: string;
  related_standards_json: string;
  raw_json: string;
  published_at: string;
  collected_at: string;
}

export interface StoredTickerRow {
  id: number;
  incident_id: number;
  priority: 'critical' | 'important' | 'informational';
  badge: string;
  headline_ar: string;
  country: string;
  breaking_score: number;
  source_name: string;
  source_url: string;
  created_at: string;
}

export function incidentExistsByHash(externalHash: string): boolean {
  const db = getSafetyDb();
  const stmt = db.prepare('SELECT 1 FROM incidents WHERE external_hash = ? LIMIT 1');
  const row = stmt.get(externalHash);
  return Boolean(row);
}

export function insertIncidentRecord(record: Omit<StoredIncidentRow, 'id' | 'collected_at'>): number {
  const db = getSafetyDb();
  const stmt = db.prepare(`
    INSERT INTO incidents (
      external_hash, source_name, source_domain, source_url,
      title_en, title_ar, summary_ar, country, city, category, industry,
      severity, severity_score, confidence, breaking_score, deaths, injuries,
      priority, trust_score, relevance_score,
      facts_json, root_causes_json, corrective_actions_json,
      related_standards_json, raw_json, published_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const res = stmt.run(
    record.external_hash,
    record.source_name,
    record.source_domain,
    record.source_url,
    record.title_en,
    record.title_ar,
    record.summary_ar,
    record.country,
    record.city,
    record.category,
    record.industry,
    record.severity,
    record.severity_score,
    record.confidence,
    record.breaking_score,
    record.deaths,
    record.injuries,
    record.priority,
    record.trust_score,
    record.relevance_score,
    record.facts_json,
    record.root_causes_json,
    record.corrective_actions_json,
    record.related_standards_json,
    record.raw_json,
    record.published_at,
  );
  return Number(res.lastInsertRowid);
}

export function listIncidents(params?: {
  priority?: string;
  category?: string;
  limit?: number;
}): StoredIncidentRow[] {
  const db = getSafetyDb();
  const clauses: string[] = [];
  const values: Array<string | number> = [];

  if (params?.priority && ['critical', 'important', 'informational'].includes(params.priority)) {
    clauses.push('priority = ?');
    values.push(params.priority);
  }
  if (params?.category && params.category !== 'all') {
    clauses.push('category = ?');
    values.push(params.category);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const limit = Math.min(100, Math.max(1, Number(params?.limit || 30)));
  values.push(limit);

  const stmt = db.prepare(
    `SELECT * FROM incidents ${whereSql} ORDER BY breaking_score DESC, published_at DESC, id DESC LIMIT ?`,
  );
  return stmt.all(...values) as unknown as StoredIncidentRow[];
}

export function getIncidentById(id: number): StoredIncidentRow | null {
  const db = getSafetyDb();
  const stmt = db.prepare('SELECT * FROM incidents WHERE id = ? LIMIT 1');
  const row = stmt.get(id) as StoredIncidentRow | undefined;
  return row || null;
}

export function replaceTickerItems(
  items: Array<Omit<StoredTickerRow, 'id' | 'created_at'>>,
): void {
  const db = getSafetyDb();
  db.exec('BEGIN TRANSACTION;');
  try {
    db.exec('DELETE FROM ticker_items;');
    const insertStmt = db.prepare(`
      INSERT INTO ticker_items (incident_id, priority, badge, headline_ar, country, breaking_score, source_name, source_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of items) {
      insertStmt.run(
        item.incident_id,
        item.priority,
        item.badge,
        item.headline_ar,
        item.country,
        item.breaking_score,
        item.source_name,
        item.source_url,
      );
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

export function listTickerItems(limit = 15): StoredTickerRow[] {
  const db = getSafetyDb();
  const safeLimit = Math.min(50, Math.max(1, Number(limit || 15)));
  const stmt = db.prepare('SELECT * FROM ticker_items ORDER BY id ASC LIMIT ?');
  return stmt.all(safeLimit) as unknown as StoredTickerRow[];
}
