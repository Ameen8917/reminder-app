import { getDb } from "./database";
import { TimeSlot, IntervalMinutes } from "../constants/types";

export interface ReminderSettingsRow {
  id: number;
  user_id: number;
  message: string;
  interval_minutes: IntervalMinutes;
  is_active: boolean;
  slots: TimeSlot[];
}

// ─── Load ─────────────────────────────────────────────────────────────────────

export async function loadReminderSettings(
  userId: number
): Promise<ReminderSettingsRow | null> {
  const db = await getDb();

  const setting = await db.getFirstAsync<{
    id: number;
    user_id: number;
    message: string;
    interval_minutes: number;
    is_active: number;
  }>(
    `SELECT * FROM reminder_settings WHERE user_id = ? LIMIT 1`,
    [userId]
  );

  if (!setting) return null;

  const slots = await db.getAllAsync<{
    id: number;
    setting_id: number;
    start_time: string;
    end_time: string;
  }>(
    `SELECT * FROM slots WHERE setting_id = ?`,
    [setting.id]
  );

  return {
    id: setting.id,
    user_id: setting.user_id,
    message: setting.message,
    interval_minutes: setting.interval_minutes as IntervalMinutes,
    is_active: Boolean(setting.is_active),
    slots: slots.map((s) => ({
      id: String(s.id),
      startTime: s.start_time,
      endTime: s.end_time,
    })),
  };
}

// ─── Save ─────────────────────────────────────────────────────────────────────

export async function saveReminderSettings(
  userId: number,
  message: string,
  intervalMinutes: IntervalMinutes,
  isActive: boolean,
  slots: TimeSlot[]
): Promise<void> {
  const db = await getDb();

  // Get or create settings row
  let setting = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM reminder_settings WHERE user_id = ? LIMIT 1`,
    [userId]
  );

  if (!setting) {
    const result = await db.runAsync(
      `INSERT INTO reminder_settings (user_id, message, interval_minutes, is_active, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))`,
      [userId, message, intervalMinutes, isActive ? 1 : 0]
    );
    setting = { id: result.lastInsertRowId };
  } else {
    await db.runAsync(
      `UPDATE reminder_settings
       SET message = ?, interval_minutes = ?, is_active = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [message, intervalMinutes, isActive ? 1 : 0, setting.id]
    );
  }

  // Replace slots
  await db.runAsync(`DELETE FROM slots WHERE setting_id = ?`, [setting.id]);

  for (const slot of slots) {
    await db.runAsync(
      `INSERT INTO slots (setting_id, start_time, end_time) VALUES (?, ?, ?)`,
      [setting.id, slot.startTime, slot.endTime]
    );
  }
}

// ─── Set Active Flag ──────────────────────────────────────────────────────────

export async function setReminderActive(
  userId: number,
  isActive: boolean
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE reminder_settings SET is_active = ?, updated_at = datetime('now')
     WHERE user_id = ?`,
    [isActive ? 1 : 0, userId]
  );
}