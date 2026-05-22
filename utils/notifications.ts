import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { TimeSlot, IntervalMinutes } from "../constants/types";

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

  await setupNotificationChannel();
  return true;
}

export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync("reminders", {
    name: "Reminders",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 400, 200, 400],
    sound: true,
    lockscreenVisibility:
      Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: false,
    enableLights: true,       // flash LED if available
    lightColor: "#FFFFFF",
    enableVibrate: true,
    showBadge: true,
  });
}

// ─── Schedule Helpers ─────────────────────────────────────────────────────────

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

      const slotStart = new Date(baseDate);
      slotStart.setHours(startHour, startMin, 0, 0);

      const slotEnd = new Date(baseDate);
      slotEnd.setHours(endHour, endMin, 0, 0);

      let cursor = new Date(slotStart);
      while (cursor <= slotEnd) {
        if (cursor > now) fireTimes.push(new Date(cursor));
        cursor = new Date(cursor.getTime() + intervalMinutes * 60 * 1000);
      }
    }
  }

  return fireTimes;
}

// ─── Schedule All Notifications ───────────────────────────────────────────────

export async function scheduleReminders(
  message: string,
  slots: TimeSlot[],
  intervalMinutes: IntervalMinutes
): Promise<{ count: number; firstFireTime: Date | null }> {
  // Cancel any remaining scheduled notifications
  await Notifications.cancelAllScheduledNotificationsAsync();

  // Ensure channel is set up before scheduling
  await setupNotificationChannel();

  const fireTimes = generateFireTimes(slots, intervalMinutes, 5);
  const capped = fireTimes.slice(0, 64);

  for (const fireTime of capped) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "🔔 Reminder",
        body: message,
        sound: "default",
        priority: "max",
        vibrate: [0, 400, 200, 400],
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireTime,
        channelId: "reminders",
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

export function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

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

export function formatSlotTime(time24: string): string {
  const [h, m] = time24.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${m.toString().padStart(2, "0")} ${period}`;
}

export async function getScheduledCount(): Promise<number> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.length;
}