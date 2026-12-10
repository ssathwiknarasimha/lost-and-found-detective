import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env.js';

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    const dir = path.dirname(env.sqliteDbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    dbInstance = new DatabaseSync(env.sqliteDbPath);
    dbInstance.exec('PRAGMA foreign_keys = ON;');
    dbInstance.exec('PRAGMA journal_mode = WAL;');
    initSchema(dbInstance);
  }
  return dbInstance;
}

export function initSchema(db: DatabaseSync): void {
  db.exec(`
    -- 1. users
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin', 'coordinator')),
      email_verified INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 2. profiles
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      student_id_code TEXT,
      department TEXT,
      phone TEXT,
      avatar_url TEXT,
      contact_preference TEXT NOT NULL DEFAULT 'in_app' CHECK (contact_preference IN ('in_app', 'email', 'both')),
      notification_email_enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 13. campus_locations
    CREATE TABLE IF NOT EXISTS campus_locations (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      building_code TEXT NOT NULL,
      zone TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      map_x REAL NOT NULL DEFAULT 50,
      map_y REAL NOT NULL DEFAULT 50,
      nearby_locations TEXT NOT NULL DEFAULT '[]',
      description TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 3. lost_items
    CREATE TABLE IF NOT EXISTS lost_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      brand TEXT,
      colour TEXT,
      model_or_features TEXT,
      date_lost TEXT NOT NULL,
      time_lost TEXT,
      location_id TEXT REFERENCES campus_locations(id),
      location_name TEXT NOT NULL,
      additional_details TEXT,
      confidential_details TEXT,
      contact_preference TEXT NOT NULL DEFAULT 'in_app',
      is_sensitive INTEGER NOT NULL DEFAULT 0,
      is_flagged INTEGER NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'LOST',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 4. found_items
    CREATE TABLE IF NOT EXISTS found_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      brand TEXT,
      colour TEXT,
      distinctive_features TEXT,
      confidential_details TEXT,
      date_found TEXT NOT NULL,
      time_found TEXT,
      location_id TEXT REFERENCES campus_locations(id),
      location_name TEXT NOT NULL,
      additional_info TEXT,
      is_sensitive INTEGER NOT NULL DEFAULT 0,
      is_flagged INTEGER NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'FOUND',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 5. item_images
    CREATE TABLE IF NOT EXISTS item_images (
      id TEXT PRIMARY KEY,
      item_type TEXT NOT NULL CHECK (item_type IN ('lost', 'found')),
      lost_item_id TEXT REFERENCES lost_items(id) ON DELETE CASCADE,
      found_item_id TEXT REFERENCES found_items(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      storage_path TEXT,
      mime_type TEXT,
      file_size INTEGER,
      is_primary INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 6. image_analysis
    CREATE TABLE IF NOT EXISTS image_analysis (
      id TEXT PRIMARY KEY,
      image_id TEXT NOT NULL REFERENCES item_images(id) ON DELETE CASCADE,
      item_type TEXT NOT NULL CHECK (item_type IN ('lost', 'found')),
      item_id TEXT NOT NULL,
      primary_object TEXT NOT NULL,
      predicted_category TEXT NOT NULL,
      detected_colours TEXT NOT NULL DEFAULT '[]',
      detected_brand TEXT,
      visual_features TEXT NOT NULL DEFAULT '[]',
      structured_description TEXT NOT NULL,
      embedding_vector TEXT,
      analysis_mode TEXT NOT NULL DEFAULT 'local-heuristic',
      confidence REAL NOT NULL DEFAULT 0.0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 7. ai_matches
    CREATE TABLE IF NOT EXISTS ai_matches (
      id TEXT PRIMARY KEY,
      lost_item_id TEXT NOT NULL REFERENCES lost_items(id) ON DELETE CASCADE,
      found_item_id TEXT NOT NULL REFERENCES found_items(id) ON DELETE CASCADE,
      overall_score REAL NOT NULL,
      image_score REAL NOT NULL,
      description_score REAL NOT NULL,
      attribute_score REAL NOT NULL,
      location_score REAL NOT NULL,
      time_score REAL NOT NULL,
      match_category TEXT NOT NULL,
      explanation TEXT NOT NULL,
      matching_attributes TEXT NOT NULL DEFAULT '[]',
      conflicting_attributes TEXT NOT NULL DEFAULT '[]',
      ai_mode TEXT NOT NULL DEFAULT 'local-heuristic',
      status TEXT NOT NULL DEFAULT 'MATCH IDENTIFIED',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (lost_item_id, found_item_id)
    );

    -- 8. agent_activity
    CREATE TABLE IF NOT EXISTS agent_activity (
      id TEXT PRIMARY KEY,
      investigation_id TEXT NOT NULL,
      match_id TEXT REFERENCES ai_matches(id) ON DELETE SET NULL,
      agent_name TEXT NOT NULL,
      current_task TEXT NOT NULL,
      processing_status TEXT NOT NULL,
      findings TEXT NOT NULL,
      execution_mode TEXT NOT NULL DEFAULT 'local-heuristic',
      duration_ms INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 11. claims
    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY,
      match_id TEXT NOT NULL REFERENCES ai_matches(id) ON DELETE CASCADE,
      lost_item_id TEXT NOT NULL REFERENCES lost_items(id) ON DELETE CASCADE,
      found_item_id TEXT NOT NULL REFERENCES found_items(id) ON DELETE CASCADE,
      claimant_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'CLAIM PENDING',
      verification_confidence REAL,
      ai_recommendation TEXT,
      ai_explanation TEXT,
      admin_decision_by TEXT REFERENCES users(id),
      admin_override_reason TEXT,
      recovery_instructions TEXT,
      handover_recorded_by TEXT REFERENCES users(id),
      handover_at TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 9. verification_questions
    CREATE TABLE IF NOT EXISTS verification_questions (
      id TEXT PRIMARY KEY,
      claim_id TEXT NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
      question_text TEXT NOT NULL,
      question_type TEXT NOT NULL DEFAULT 'open_text',
      expected_hint TEXT,
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 10. verification_answers
    CREATE TABLE IF NOT EXISTS verification_answers (
      id TEXT PRIMARY KEY,
      claim_id TEXT NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
      question_id TEXT NOT NULL REFERENCES verification_questions(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      answer_text TEXT NOT NULL,
      similarity_score REAL,
      evaluation_notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 12. notifications
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      notification_type TEXT NOT NULL,
      link_url TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      email_sent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 14. item_status_history
    CREATE TABLE IF NOT EXISTS item_status_history (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      previous_status TEXT,
      new_status TEXT NOT NULL,
      changed_by TEXT REFERENCES users(id),
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 15. admin_actions
    CREATE TABLE IF NOT EXISTS admin_actions (
      id TEXT PRIMARY KEY,
      admin_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action_type TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- App settings table for configurable matching weights
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_lost_items_user ON lost_items(user_id);
    CREATE INDEX IF NOT EXISTS idx_lost_items_status ON lost_items(status);
    CREATE INDEX IF NOT EXISTS idx_found_items_user ON found_items(user_id);
    CREATE INDEX IF NOT EXISTS idx_found_items_status ON found_items(status);
    CREATE INDEX IF NOT EXISTS idx_ai_matches_score ON ai_matches(overall_score DESC);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_agent_activity_inv ON agent_activity(investigation_id);
  `);
}
