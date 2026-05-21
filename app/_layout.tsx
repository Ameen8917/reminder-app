import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { requestNotificationPermission } from "../utils/notifications";

export default function RootLayout() {
  useEffect(() => {
    // Request permission as soon as the app opens
    requestNotificationPermission().then((granted) => {
      if (!granted) {
        console.warn("Notification permission denied");
      }
    });
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          contentStyle: { backgroundColor: "#F8F6F1" },
        }}
      />
    </>
  );
}