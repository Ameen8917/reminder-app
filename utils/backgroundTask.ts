import * as TaskManager from "expo-task-manager";
import { loadSession } from "./session";
import { getScheduledCount, scheduleReminders } from "./notifications";

export const BACKGROUND_RESCHEDULE_TASK = "BACKGROUND_RESCHEDULE_TASK";

// ─── Define task ──────────────────────────────────────────────────────────────

TaskManager.defineTask(BACKGROUND_RESCHEDULE_TASK, async () => {
  try {
    const session = await loadSession();
    if (!session) return;

    const count = await getScheduledCount();
    if (count >= 20) return;

    await new Promise((r) => setTimeout(r, 300));

    const { getDb } = await import("../db/database");
    await getDb();

    const { loadReminderSettings } = await import("../db/settingsQueries");
    const settings = await loadReminderSettings(session.userId);
    if (!settings?.is_active) return;

    await scheduleReminders(settings.message, settings.slots, settings.interval_minutes);
    console.log("Background: notification queue topped up");
  } catch (e) {
    console.warn("Background reschedule skipped:", e);
  }
});

// ─── Register ─────────────────────────────────────────────────────────────────

export async function registerBackgroundTasks(): Promise<void> {
  try {
    // Skip — background task registration requires a rebuild
    // auto reschedule on app open handles this instead
    console.log("Background tasks: using foreground reschedule only");
  } catch (e) {
    console.warn("Background task registration failed:", e);
  }
}

// ─── Auto reschedule on app open ─────────────────────────────────────────────

export async function autoRescheduleIfNeeded(userId: number): Promise<void> {
  try {
    // ⚡ Check queue FIRST — never touch DB if queue is healthy
    const count = await getScheduledCount();
    console.log(`Notification queue count: ${count}`);
    if (count >= 20) return;  // ← returns here, DB never opened

    // Queue is low — wait for DB native module to be ready
    console.log("Queue low — rescheduling...");
    await new Promise((r) => setTimeout(r, 500));

    const { getDb } = await import("../db/database");
    await getDb();

    const { loadReminderSettings } = await import("../db/settingsQueries");
    const settings = await loadReminderSettings(userId);
    if (!settings?.is_active || settings.slots.length === 0) return;

    await scheduleReminders(
      settings.message,
      settings.slots,
      settings.interval_minutes
    );
    console.log("Reschedule complete");
  } catch (e) {
    // Non-fatal — notifications already scheduled, just log
    console.warn("Auto reschedule skipped:", e);
  }
}