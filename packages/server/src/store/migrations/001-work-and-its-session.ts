import type { Migration } from './migration.js';

/** The first tables: each piece of work, its transcript, what was handed over and what was said. */
export const workAndItsSession: Migration = {
  id: 1,
  name: 'work-and-its-session',
  sql: `
    CREATE TABLE work (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      note TEXT,
      source TEXT NOT NULL,
      flow TEXT NOT NULL,
      state TEXT NOT NULL,
      cycle INTEGER NOT NULL,
      position INTEGER,
      step_times TEXT NOT NULL,
      sent_back TEXT,
      gate_handoff TEXT,
      question TEXT,
      briefing TEXT,
      failure TEXT,
      said TEXT,
      command TEXT,
      resumed INTEGER NOT NULL,
      queue_ticket INTEGER,
      branch TEXT NOT NULL,
      base_commit TEXT NOT NULL,
      worktree TEXT,
      pull_request TEXT,
      input_tokens INTEGER NOT NULL,
      output_tokens INTEGER NOT NULL,
      cost_usd REAL NOT NULL,
      agent_reference TEXT,
      added_at TEXT NOT NULL,
      done_at TEXT,
      needs_you_since TEXT
    );

    CREATE TABLE entries (
      id TEXT PRIMARY KEY,
      work_id TEXT NOT NULL REFERENCES work (id) ON DELETE CASCADE,
      seq INTEGER NOT NULL,
      at TEXT NOT NULL,
      cycle INTEGER NOT NULL,
      stage TEXT,
      step TEXT,
      body TEXT NOT NULL,
      call TEXT,
      handoff_id TEXT,
      UNIQUE (work_id, seq)
    );

    CREATE TABLE handoffs (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT NOT NULL UNIQUE,
      work_id TEXT NOT NULL REFERENCES work (id) ON DELETE CASCADE,
      at TEXT NOT NULL,
      cycle INTEGER NOT NULL,
      stage TEXT NOT NULL,
      step TEXT NOT NULL,
      title TEXT NOT NULL,
      brief TEXT,
      summary TEXT NOT NULL,
      links TEXT NOT NULL,
      attachments TEXT NOT NULL,
      decision TEXT
    );

    CREATE TABLE attachments (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT NOT NULL UNIQUE,
      work_id TEXT NOT NULL REFERENCES work (id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      media_type TEXT NOT NULL,
      size INTEGER NOT NULL,
      added_by TEXT NOT NULL,
      stage TEXT,
      cycle INTEGER NOT NULL,
      caption TEXT
    );

    CREATE TABLE uploads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      media_type TEXT NOT NULL,
      size INTEGER NOT NULL
    );

    CREATE TABLE messages (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT NOT NULL UNIQUE,
      work_id TEXT NOT NULL REFERENCES work (id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      attachments TEXT NOT NULL,
      state TEXT NOT NULL
    );

    CREATE TABLE usage (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      work_id TEXT NOT NULL,
      at TEXT NOT NULL,
      input_tokens INTEGER NOT NULL,
      output_tokens INTEGER NOT NULL,
      cost_usd REAL NOT NULL
    );
  `,
};
