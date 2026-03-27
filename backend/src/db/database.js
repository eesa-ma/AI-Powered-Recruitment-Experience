const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || './data/recruiter.db';

// Ensure data directory exists
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const initSchema = () => {
  db.exec(`
    -- Users table (candidates + recruiters)
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      email       TEXT UNIQUE NOT NULL,
      password    TEXT NOT NULL,
      role        TEXT NOT NULL CHECK(role IN ('candidate','recruiter')),
      name        TEXT NOT NULL,
      created_at  TEXT DEFAULT (datetime('now')),
      updated_at  TEXT DEFAULT (datetime('now'))
    );

    -- Candidate profiles
    CREATE TABLE IF NOT EXISTS profiles (
      id              TEXT PRIMARY KEY,
      user_id         TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      headline        TEXT,
      summary         TEXT,
      location        TEXT,
      phone           TEXT,
      linkedin_url    TEXT,
      github_url      TEXT,
      portfolio_url   TEXT,
      completion_pct  INTEGER DEFAULT 0,
      is_public       INTEGER DEFAULT 1,
      share_token     TEXT UNIQUE,
      created_at      TEXT DEFAULT (datetime('now')),
      updated_at      TEXT DEFAULT (datetime('now'))
    );

    -- Work experience
    CREATE TABLE IF NOT EXISTS experience (
      id          TEXT PRIMARY KEY,
      profile_id  TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      role        TEXT NOT NULL,
      company     TEXT NOT NULL,
      duration    TEXT,
      start_date  TEXT,
      end_date    TEXT,
      is_current  INTEGER DEFAULT 0,
      description TEXT,
      skills      TEXT DEFAULT '[]',   -- JSON array stored as text
      sort_order  INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- Skills
    CREATE TABLE IF NOT EXISTS skills (
      id          TEXT PRIMARY KEY,
      profile_id  TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      name        TEXT NOT NULL,
      level       TEXT CHECK(level IN ('beginner','intermediate','expert')),
      category    TEXT,
      sort_order  INTEGER DEFAULT 0
    );

    -- Projects
    CREATE TABLE IF NOT EXISTS projects (
      id          TEXT PRIMARY KEY,
      profile_id  TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title       TEXT NOT NULL,
      description TEXT,
      tech_stack  TEXT DEFAULT '[]',   -- JSON array
      link        TEXT,
      github_url  TEXT,
      sort_order  INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- Education
    CREATE TABLE IF NOT EXISTS education (
      id          TEXT PRIMARY KEY,
      profile_id  TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      institution TEXT NOT NULL,
      degree      TEXT,
      field       TEXT,
      start_year  TEXT,
      end_year    TEXT,
      grade       TEXT,
      sort_order  INTEGER DEFAULT 0
    );

    -- Recruiter shortlists
    CREATE TABLE IF NOT EXISTS shortlists (
      id            TEXT PRIMARY KEY,
      recruiter_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      candidate_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status        TEXT DEFAULT 'shortlisted' CHECK(status IN ('shortlisted','rejected','hired')),
      notes         TEXT,
      created_at    TEXT DEFAULT (datetime('now')),
      UNIQUE(recruiter_id, candidate_id)
    );

    -- AI chat sessions (for profile building context)
    CREATE TABLE IF NOT EXISTS ai_sessions (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      messages    TEXT DEFAULT '[]',   -- JSON array of {role, content}
      created_at  TEXT DEFAULT (datetime('now')),
      updated_at  TEXT DEFAULT (datetime('now'))
    );
  `);

  console.log('✅ Database schema initialized');
};

initSchema();

module.exports = db;
