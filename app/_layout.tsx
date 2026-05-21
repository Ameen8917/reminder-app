import { useEffect, useRef } from "react";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import { requestNotificationPermission } from "../utils/notifications";
import { loadSettings } from "../utils/storage";

export default function RootLayout() {
  const router = useRouter();
  const responseListener = useRef<Notifications.EventSubscription>(undefined);

  useEffect(() => {
    requestNotificationPermission().then((granted) => {
      if (!granted) console.warn("Notification permission denied");
    });

    // When user taps the notification → show the reminder screen
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener(async (response) => {
        const settings = await loadSettings();
        router.push({
          pathname: "/reminder",
          params: { message: settings.message },
        });
      });

    return () => {
      responseListener.current?.remove();
    };
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "fade",
          contentStyle: { backgroundColor: "#F8F6F1" },
        }}
      />
    </>
  );
}