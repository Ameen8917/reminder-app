import * as SQLite from "expo-sqlite";

let db: SQLite.SQLiteDatabase;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;
  db = await SQLite.openDatabaseAsync("reminder_app.db");
  await initSchema(db);
  return db;
}

async function initSchema(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      email       TEXT    NOT NULL UNIQUE COLLATE NOCASE,
      password    TEXT    NOT NULL,
      avatar_color TEXT   NOT NULL DEFAULT '#1A1714',
      created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reminder_settings (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      message          TEXT    NOT NULL DEFAULT '',
      interval_minutes INTEGER NOT NULL DEFAULT 30,
      is_active        INTEGER NOT NULL DEFAULT 0,
      updated_at       TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS slots (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      setting_id INTEGER NOT NULL REFERENCES reminder_settings(id) ON DELETE CASCADE,
      start_time TEXT    NOT NULL,
      end_time   TEXT    NOT NULL
    );

    CREATE TABLE IF NOT EXISTS interaction_log (
      id                   INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      notification_fired_at TEXT   NOT NULL,
      action               TEXT    NOT NULL CHECK(action IN ('done','ignored','dismissed')),
      responded_at         TEXT    NOT NULL DEFAULT (datetime('now'))
    );
  `);
}