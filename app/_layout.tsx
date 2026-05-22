import { useEffect, useRef } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import { AppState, AppStateStatus } from "react-native";
import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { requestNotificationPermission } from "../utils/notifications";
import { loadReminderSettings } from "../db/settingsQueries";
import { registerBackgroundTasks, autoRescheduleIfNeeded } from "../utils/backgroundTask";

// Fix deprecation — remove shouldShowAlert
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const responseListener = useRef<Notifications.EventSubscription>(undefined);
  const receivedListener = useRef<Notifications.EventSubscription>(undefined);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const isNavigatingRef = useRef(false);
  const routerReady = useRef(false);

  // Mark router as ready once segments are available
  useEffect(() => {
    if (segments.length > 0) routerReady.current = true;
  }, [segments]);

  // ─── Auth guard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isLoading) return;
    const inAuth = segments[0] === "(auth)";
    if (!session && !inAuth) router.replace("/(auth)/login");
    if (session && inAuth) router.replace("/(app)");
  }, [session, isLoading, segments]);

  // ─── On session ready ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!session) return;
    requestNotificationPermission();
    registerBackgroundTasks();
    autoRescheduleIfNeeded(session.userId);

    const sub = AppState.addEventListener("change", (nextState: AppStateStatus) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === "active") {
        autoRescheduleIfNeeded(session.userId);
      }
      appStateRef.current = nextState;
    });

    return () => sub.remove();
  }, [session]);

  // ─── Handle app launched from killed state via notification ──────────────────
  useEffect(() => {
    if (!session || isLoading) return;

    Notifications.getLastNotificationResponseAsync().then(async (response) => {
      if (!response) return;

      // Only handle if response is recent (within last 5 seconds)
      const receivedAt = response.notification.date;
      const age = Date.now() - receivedAt * 1000;
      if (age > 5000) return;

      const settings = await loadReminderSettings(session.userId);
      if (!settings?.is_active) return;

      // Wait for full route tree to mount
      await new Promise((r) => setTimeout(r, 800));

      router.push({
        pathname: "/(app)/reminder",
        params: {
          message: settings.message,
          firedAt: new Date(receivedAt * 1000).toISOString(),
        },
      });
    });
  }, [session, isLoading]);

  // ─── Notification listeners (foreground + background) ────────────────────────
  useEffect(() => {
    if (!session) return;

    const navigateToReminder = async () => {
      if (isNavigatingRef.current) return;
      isNavigatingRef.current = true;

      try {
        const settings = await loadReminderSettings(session.userId);
        if (!settings?.is_active) return;

        // Wait for router to be ready
        let waited = 0;
        while (!routerReady.current && waited < 3000) {
          await new Promise((r) => setTimeout(r, 100));
          waited += 100;
        }

        router.push({
          pathname: "/(app)/reminder",
          params: {
            message: settings.message,
            firedAt: new Date().toISOString(),
          },
        });
      } catch (e) {
        console.warn("Reminder navigation failed:", e);
      } finally {
        setTimeout(() => { isNavigatingRef.current = false; }, 2000);
      }
    };

    // Foreground — notification received while app is open
    receivedListener.current =
      Notifications.addNotificationReceivedListener(navigateToReminder);

    // Background — user taps notification
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener(navigateToReminder);

    return () => {
      receivedListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [session]);

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}