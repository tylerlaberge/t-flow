-- The board of a second repository, `ledger`: one at work, one done, one at a gate.
-- Recorded with the last version of T-Flow that kept a board in the git folder of its repository.
-- `RecordedBoard` fills in what is in double braces.

CREATE TABLE migrations (id INTEGER PRIMARY KEY, name TEXT NOT NULL);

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
    , model_picked TEXT, model_running TEXT, context_tokens INTEGER, context_window INTEGER, plan_limit TEXT, briefing_holds_outside_text INTEGER NOT NULL DEFAULT 0);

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
    , digest TEXT);

CREATE TABLE uploads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      media_type TEXT NOT NULL,
      size INTEGER NOT NULL
    , digest TEXT);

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

CREATE TABLE plan_hold (
      which TEXT,
      resets_at TEXT,
      until TEXT NOT NULL
    );

CREATE TABLE trust (
      git_folder TEXT PRIMARY KEY,
      given_at TEXT NOT NULL
    );

INSERT INTO migrations (id, name) VALUES (1, 'work-and-its-session');
INSERT INTO migrations (id, name) VALUES (2, 'attachment-digests');
INSERT INTO migrations (id, name) VALUES (3, 'models');
INSERT INTO migrations (id, name) VALUES (4, 'context');
INSERT INTO migrations (id, name) VALUES (5, 'plan-hold');
INSERT INTO migrations (id, name) VALUES (6, 'outside-text');
INSERT INTO migrations (id, name) VALUES (7, 'trust');
INSERT INTO work (seq, id, title, description, note, source, flow, state, cycle, position, step_times, sent_back, gate_handoff, question, briefing, failure, said, command, resumed, queue_ticket, branch, base_commit, worktree, pull_request, input_tokens, output_tokens, cost_usd, agent_reference, added_at, done_at, needs_you_since, model_picked, model_running, context_tokens, context_window, plan_limit, briefing_holds_outside_text) VALUES (1, '78ff2b898882c360', 'Round half to even in the trial balance', 'Round half to even in the trial balance', NULL, '{"kind":"described"}', '{"id":"quick-fix","name":"Quick fix","description":"For a small change to the books: one look before it merges.","default":true,"input":"description","model":null,"stages":[{"id":"fix","name":"Fix","steps":[{"id":"fix-the-entry","name":"Fix the entry","by":"agent","guidance":"Make the smallest change that balances. Touch no migration.","changesReturnTo":null},{"id":"check-the-balance","name":"Check the balance","by":"human","guidance":"You judge the diff and the trial balance.","changesReturnTo":"fix"}]}]}', 'working', 1, 0, '[{"startedAt":"2026-12-28T17:17:32.867Z","endedAt":null},null]', NULL, NULL, NULL, NULL, NULL, 'Reading the rounding rules.', NULL, 0, NULL, 'tf/round-half-to-even-in-the-trial-balance', '{{head}}', '{{worktrees}}/tf-round-half-to-even-in-the-trial-balance', NULL, 0, 0, 0, 'puppet:78ff2b898882c360', '2026-12-28T17:17:32.867Z', NULL, NULL, NULL, 'claude-opus-5-6', NULL, NULL, NULL, 0);
INSERT INTO work (seq, id, title, description, note, source, flow, state, cycle, position, step_times, sent_back, gate_handoff, question, briefing, failure, said, command, resumed, queue_ticket, branch, base_commit, worktree, pull_request, input_tokens, output_tokens, cost_usd, agent_reference, added_at, done_at, needs_you_since, model_picked, model_running, context_tokens, context_window, plan_limit, briefing_holds_outside_text) VALUES (2, '12dd9869aa577e0a', 'Drop the unused currency table', 'Drop the unused currency table', NULL, '{"kind":"described"}', '{"id":"quick-fix","name":"Quick fix","description":"For a small change to the books: one look before it merges.","default":true,"input":"description","model":null,"stages":[{"id":"fix","name":"Fix","steps":[{"id":"fix-the-entry","name":"Fix the entry","by":"agent","guidance":"Make the smallest change that balances. Touch no migration.","changesReturnTo":null},{"id":"check-the-balance","name":"Check the balance","by":"human","guidance":"You judge the diff and the trial balance.","changesReturnTo":"fix"}]}]}', 'done', 1, NULL, '[{"startedAt":"2026-12-28T17:17:32.915Z","endedAt":"2026-12-28T17:17:32.922Z"},{"startedAt":"2026-12-28T17:17:32.922Z","endedAt":"2026-12-28T17:17:32.927Z"}]', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 'tf/drop-the-unused-currency-table', '{{head}}', NULL, NULL, 0, 0, 0, 'puppet:12dd9869aa577e0a', '2026-12-28T17:17:32.915Z', '2026-12-28T17:17:32.927Z', NULL, NULL, 'claude-opus-5-6', NULL, NULL, NULL, 0);
INSERT INTO work (seq, id, title, description, note, source, flow, state, cycle, position, step_times, sent_back, gate_handoff, question, briefing, failure, said, command, resumed, queue_ticket, branch, base_commit, worktree, pull_request, input_tokens, output_tokens, cost_usd, agent_reference, added_at, done_at, needs_you_since, model_picked, model_running, context_tokens, context_window, plan_limit, briefing_holds_outside_text) VALUES (3, 'a606b44e5db64adf', 'Close November', 'Close November', NULL, '{"kind":"described"}', '{"id":"close-the-month","name":"Close the month","description":"","default":false,"input":"description","model":null,"stages":[{"id":"close","name":"Close","steps":[{"id":"reconcile","name":"Reconcile","by":"agent","guidance":"Reconcile the ledger with the bank''s statement. List what does not match.","changesReturnTo":null},{"id":"sign-off","name":"Sign off","by":"human","guidance":"You sign the month off.","changesReturnTo":"close"}]}]}', 'waiting', 1, 1, '[{"startedAt":"2026-12-28T17:17:32.974Z","endedAt":"2026-12-28T17:17:32.979Z"},{"startedAt":"2026-12-28T17:17:32.979Z","endedAt":null}]', NULL, 'f71ecc00377ab597', NULL, NULL, NULL, NULL, NULL, 0, NULL, 'tf/close-november', '{{head}}', '{{worktrees}}/tf-close-november', NULL, 0, 0, 0, 'puppet:a606b44e5db64adf', '2026-12-28T17:17:32.974Z', NULL, '2026-12-28T17:17:32.980Z', NULL, 'claude-opus-5-6', NULL, NULL, NULL, 0);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('685fa609a05cbb82', '78ff2b898882c360', 1, '2026-12-28T17:17:32.867Z', 1, 'Fix', 'Fix the entry', '{"kind":"marker","marker":"added","note":null}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('76e53ba673cea431', '78ff2b898882c360', 2, '2026-12-28T17:17:32.867Z', 1, 'Fix', 'Fix the entry', '{"kind":"marker","marker":"step-started","note":null}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('29c7d63799d63725', '78ff2b898882c360', 3, '2026-12-28T17:17:32.867Z', 1, 'Fix', 'Fix the entry', '{"kind":"instruction","text":"You are working on: Round half to even in the trial balance\n\nYour step now: Fix · Fix the entry\n\nMake the smallest change that balances. Touch no migration.\n\nWhen the step is done, hand it over. Do not start the step after it."}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('062de44a860ab669', '78ff2b898882c360', 4, '2026-12-28T17:17:32.874Z', 1, 'Fix', 'Fix the entry', '{"kind":"text","text":"Reading the rounding rules."}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('8ed82395aa55ae7f', '12dd9869aa577e0a', 1, '2026-12-28T17:17:32.915Z', 1, 'Fix', 'Fix the entry', '{"kind":"marker","marker":"added","note":null}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('da602c3e615efd6f', '12dd9869aa577e0a', 2, '2026-12-28T17:17:32.915Z', 1, 'Fix', 'Fix the entry', '{"kind":"marker","marker":"step-started","note":null}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('d6790e29bbd043d7', '12dd9869aa577e0a', 3, '2026-12-28T17:17:32.915Z', 1, 'Fix', 'Fix the entry', '{"kind":"instruction","text":"You are working on: Drop the unused currency table\n\nYour step now: Fix · Fix the entry\n\nMake the smallest change that balances. Touch no migration.\n\nWhen the step is done, hand it over. Do not start the step after it."}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('f5217ce703dc6321', '12dd9869aa577e0a', 4, '2026-12-28T17:17:32.922Z', 1, 'Fix', 'Fix the entry', '{"kind":"handoff","handoff":"f8e89d1c7fcf6ee2","title":"Fix the entry: handed over"}', NULL, 'f8e89d1c7fcf6ee2');
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('a4eeda20cb4f6c94', '12dd9869aa577e0a', 5, '2026-12-28T17:17:32.927Z', 1, 'Fix', 'Check the balance', '{"kind":"marker","marker":"approved","note":null}', NULL, 'f8e89d1c7fcf6ee2');
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('3a692944a016007a', '12dd9869aa577e0a', 6, '2026-12-28T17:17:32.927Z', 1, NULL, NULL, '{"kind":"marker","marker":"done","note":null}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('39829905a48c8ee5', 'a606b44e5db64adf', 1, '2026-12-28T17:17:32.974Z', 1, 'Close', 'Reconcile', '{"kind":"marker","marker":"added","note":null}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('caf0a64d4b051a58', 'a606b44e5db64adf', 2, '2026-12-28T17:17:32.974Z', 1, 'Close', 'Reconcile', '{"kind":"marker","marker":"step-started","note":null}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('745950d853927be2', 'a606b44e5db64adf', 3, '2026-12-28T17:17:32.974Z', 1, 'Close', 'Reconcile', '{"kind":"instruction","text":"You are working on: Close November\n\nYour step now: Close · Reconcile\n\nReconcile the ledger with the bank''s statement. List what does not match.\n\nWhen the step is done, hand it over. Do not start the step after it."}', NULL, NULL);
INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES ('b5e8066ad094922c', 'a606b44e5db64adf', 4, '2026-12-28T17:17:32.979Z', 1, 'Close', 'Reconcile', '{"kind":"handoff","handoff":"f71ecc00377ab597","title":"Reconcile: handed over"}', NULL, 'f71ecc00377ab597');
INSERT INTO handoffs (seq, id, work_id, at, cycle, stage, step, title, brief, summary, links, attachments, decision) VALUES (1, 'f8e89d1c7fcf6ee2', '12dd9869aa577e0a', '2026-12-28T17:17:32.922Z', 1, 'Fix', 'Fix the entry', 'Fix the entry: handed over', NULL, '', '[]', '[]', '{"kind":"approved","note":null}');
INSERT INTO handoffs (seq, id, work_id, at, cycle, stage, step, title, brief, summary, links, attachments, decision) VALUES (2, 'f71ecc00377ab597', 'a606b44e5db64adf', '2026-12-28T17:17:32.979Z', 1, 'Close', 'Reconcile', 'Reconcile: handed over', NULL, '', '[]', '[]', NULL);
INSERT INTO attachments (seq, id, work_id, name, media_type, size, added_by, stage, cycle, caption, digest) VALUES (1, '9f36e8c10a738fe7', 'a606b44e5db64adf', 'failure-streak-query.sql', 'application/sql', 101, 'you', 'Close', 1, NULL, 'c2fa8fd74daf0f7e73238d1dd4858571cfc17010a8b30faf8bac1eb082a99f3b');
INSERT INTO trust (git_folder, given_at) VALUES ('{{repository}}/.git', '2026-12-28T17:17:32.825Z');
