import { getDb } from "./database";

export type InteractionAction = "done" | "ignored" | "dismissed";

export interface DailySummary {
  date: string;
  fired: number;
  done: number;
  ignored: number;
  dismissed: number;
  rate: number; // 0–100
}

export interface LogEntry {
  id: number;
  notification_fired_at: string;
  action: InteractionAction;
  responded_at: string;
}

// ─── Log an interaction ───────────────────────────────────────────────────────

export async function logInteraction(
  userId: number,
  action: InteractionAction,
  firedAt: Date = new Date()
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO interaction_log (user_id, notification_fired_at, action, responded_at)
     VALUES (?, ?, ?, datetime('now'))`,
    [userId, firedAt.toISOString(), action]
  );
}

// ─── Today's summary ──────────────────────────────────────────────────────────

export async function getTodaySummary(
  userId: number
): Promise<{ fired: number; done: number; ignored: number; dismissed: number; rate: number }> {
  const db = await getDb();

  const rows = await db.getAllAsync<{ action: string; count: number }>(
    `SELECT action, COUNT(*) as count
     FROM interaction_log
     WHERE user_id = ?
       AND date(responded_at) = date('now')
     GROUP BY action`,
    [userId]
  );

  const counts = { done: 0, ignored: 0, dismissed: 0 };
  for (const row of rows) {
    if (row.action in counts) counts[row.action as InteractionAction] = row.count;
  }

  const fired = counts.done + counts.ignored + counts.dismissed;
  const rate = fired > 0 ? Math.round((counts.done / fired) * 100) : 0;

  return { fired, ...counts, rate };
}

// ─── Weekly summary ───────────────────────────────────────────────────────────

export async function getWeeklySummary(
  userId: number
): Promise<DailySummary[]> {
  const db = await getDb();

  const rows = await db.getAllAsync<{
    date: string;
    action: string;
    count: number;
  }>(
    `SELECT date(responded_at) as date, action, COUNT(*) as count
     FROM interaction_log
     WHERE user_id = ?
       AND responded_at >= datetime('now', '-6 days')
     GROUP BY date, action
     ORDER BY date ASC`,
    [userId]
  );

  // Build a map of date → counts
  const map: Record<string, DailySummary> = {};

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    map[key] = { date: key, fired: 0, done: 0, ignored: 0, dismissed: 0, rate: 0 };
  }

  for (const row of rows) {
    if (!map[row.date]) continue;
    const action = row.action as InteractionAction;
    map[row.date][action] = row.count;
  }

  // Compute totals and rates
  return Object.values(map).map((d) => {
    const fired = d.done + d.ignored + d.dismissed;
    return { ...d, fired, rate: fired > 0 ? Math.round((d.done / fired) * 100) : 0 };
  });
}

// ─── Recent log entries ───────────────────────────────────────────────────────

export async function getRecentLog(
  userId: number,
  limit: number = 20
): Promise<LogEntry[]> {
  const db = await getDb();
  return await db.getAllAsync<LogEntry>(
    `SELECT id, notification_fired_at, action, responded_at
     FROM interaction_log
     WHERE user_id = ?
     ORDER BY responded_at DESC
     LIMIT ?`,
    [userId, limit]
  );
}

// ─── All-time totals ──────────────────────────────────────────────────────────

export async function getAllTimeSummary(
  userId: number
): Promise<{ fired: number; done: number; rate: number }> {
  const db = await getDb();

  const rows = await db.getAllAsync<{ action: string; count: number }>(
    `SELECT action, COUNT(*) as count
     FROM interaction_log
     WHERE user_id = ?
     GROUP BY action`,
    [userId]
  );

  const counts = { done: 0, ignored: 0, dismissed: 0 };
  for (const row of rows) {
    if (row.action in counts) counts[row.action as InteractionAction] = row.count;
  }

  const fired = counts.done + counts.ignored + counts.dismissed;
  return {
    fired,
    done: counts.done,
    rate: fired > 0 ? Math.round((counts.done / fired) * 100) : 0,
  };
}