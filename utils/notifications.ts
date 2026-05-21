import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { TimeSlot, IntervalMinutes } from "../constants/types";

// How notifications appear when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// ─── Permission ───────────────────────────────────────────────────────────────

export async function requestNotificationPermission(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();

  if (existingStatus === "granted") return true;

  const { status } = await Notifications.requestPermissionsAsync();

  if (status !== "granted") return false;

  // Android: create a notification channel
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", {
      name: "Reminders",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      sound: "default",
    });
  }

  return true;
}

// ─── Schedule Helpers ─────────────────────────────────────────────────────────

/**
 * Given a slot and interval, returns all Date objects when a notification
 * should fire — for the next `daysAhead` days.
 */
function generateFireTimes(
  slots: TimeSlot[],
  intervalMinutes: IntervalMinutes,
  daysAhead: number = 5
): Date[] {
  const fireTimes: Date[] = [];
  const now = new Date();

  for (let dayOffset = 0; dayOffset < daysAhead; dayOffset++) {
    const baseDate = new Date(now);
    baseDate.setDate(baseDate.getDate() + dayOffset);

    for (const slot of slots) {
      const [startHour, startMin] = slot.startTime.split(":").map(Number);
      const [endHour, endMin] = slot.endTime.split(":").map(Number);

      // Build start/end as Date objects for this day
      const slotStart = new Date(baseDate);
      slotStart.setHours(startHour, startMin, 0, 0);

      const slotEnd = new Date(baseDate);
      slotEnd.setHours(endHour, endMin, 0, 0);

      // Walk through interval steps inside this slot
      let cursor = new Date(slotStart);
      while (cursor <= slotEnd) {
        // Only schedule future times (skip past ones for today)
        if (cursor > now) {
          fireTimes.push(new Date(cursor));
        }
        cursor = new Date(cursor.getTime() + intervalMinutes * 60 * 1000);
      }
    }
  }

  return fireTimes;
}

// ─── Schedule All Notifications ───────────────────────────────────────────────

/**
 * Cancel all existing reminders and schedule a fresh batch.
 * Returns the number of notifications scheduled and the first fire time.
 */
export async function scheduleReminders(
  message: string,
  slots: TimeSlot[],
  intervalMinutes: IntervalMinutes
): Promise<{ count: number; firstFireTime: Date | null }> {
  // Cancel everything first
  await Notifications.cancelAllScheduledNotificationsAsync();

  const fireTimes = generateFireTimes(slots, intervalMinutes, 5);

  // Expo allows max 64 scheduled notifications
  const capped = fireTimes.slice(0, 64);

  for (const fireTime of capped) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Reminder",
        body: message,
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireTime,
      },
    });
  }

  return {
    count: capped.length,
    firstFireTime: capped[0] ?? null,
  };
}

// ─── Cancel All ───────────────────────────────────────────────────────────────

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// ─── Utility ──────────────────────────────────────────────────────────────────

/** Format a Date to a readable time string e.g. "7:00 AM" */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

/** Format a Date to a readable date+time string e.g. "Tomorrow at 7:00 AM" */
export function formatFirstReminder(date: Date): string {
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const isTomorrow = date.toDateString() === tomorrow.toDateString();

  const timeStr = formatTime(date);

  if (isToday) return `Today at ${timeStr}`;
  if (isTomorrow) return `Tomorrow at ${timeStr}`;
  return `${date.toLocaleDateString([], { weekday: "long" })} at ${timeStr}`;
}

/** Convert "07:00" (24h) to "7:00 AM" display string */
export function formatSlotTime(time24: string): string {
  const [h, m] = time24.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${m.toString().padStart(2, "0")} ${period}`;
}