import { Platform, Linking, Alert } from "react-native";
import * as Notifications from "expo-notifications";

// ─── Notification Permission ──────────────────────────────────────────────────

export async function verifyAllPermissions(): Promise<{
  ok: boolean;
  reason?: string;
}> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") {
    const { status: newStatus } = await Notifications.requestPermissionsAsync();
    if (newStatus !== "granted") {
      return { ok: false, reason: "notification_permission" };
    }
  }
  return { ok: true };
}

// ─── Battery Optimization ─────────────────────────────────────────────────────

export function promptBatteryOptimization(appName: string = "Reminder App") {
  Alert.alert(
    "Improve Notification Reliability",
    `Android may delay or block notifications to save battery.\n\nTo fix:\n\n1. Settings → Apps → ${appName}\n2. Battery\n3. Select "Unrestricted"`,
    [
      { text: "Open Settings", onPress: () => Linking.openSettings() },
      { text: "Later", style: "cancel" },
    ]
  );
}

// ─── Full Screen Intent Permission (Android 14+) ──────────────────────────────

/**
 * Android 14+ requires explicit user grant for full screen intents.
 * Without this, the notification won't take over the screen automatically.
 * Guide the user to the special app access settings page.
 */
export function promptFullScreenPermission(appName: string = "Reminder App") {
  Alert.alert(
    "Enable Full Screen Reminders",
    `To show reminders directly on your screen (even when locked), allow full screen notifications:\n\n1. Settings → Apps → ${appName}\n2. Additional permissions (or Special app access)\n3. Allow displaying over other apps\n\nWithout this, you'll need to tap the notification to see the reminder screen.`,
    [
      {
        text: "Open Settings",
        onPress: () => Linking.openSettings(),
      },
      {
        text: "Skip",
        style: "cancel",
      },
    ]
  );
}

// ─── Show both prompts in sequence ───────────────────────────────────────────

export async function showPostSchedulePrompts(appName: string = "Reminder App") {
  // First prompt: battery optimization
  await new Promise<void>((resolve) => {
    Alert.alert(
      "⚡ Step 1 of 2 — Battery",
      `Set battery to "Unrestricted" so reminders never get blocked:\n\nSettings → Apps → ${appName} → Battery → Unrestricted`,
      [
        {
          text: "Open Settings",
          onPress: () => {
            Linking.openSettings();
            resolve();
          },
        },
        { text: "Skip", style: "cancel", onPress: () => resolve() },
      ]
    );
  });

  // Small pause before second prompt
  await new Promise((r) => setTimeout(r, 500));

  // Second prompt: full screen intent
  Alert.alert(
    "🔔 Step 2 of 2 — Full Screen",
    `To show reminders directly on your screen without tapping:\n\nSettings → Apps → ${appName} → Additional permissions → Allow displaying over other apps`,
    [
      {
        text: "Open Settings",
        onPress: () => Linking.openSettings(),
      },
      { text: "Done", style: "cancel" },
    ]
  );
}