import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Vibration,
  Animated,
  Easing,
  Platform,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

export default function ReminderScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ message: string }>();

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  useEffect(() => {
    // Fade in the screen
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Pulse the bell icon
    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.15,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Vibrate pattern like an alarm
    const pattern = [0, 400, 200, 400];
    Vibration.vibrate(pattern, true);

    return () => {
      Vibration.cancel();
    };
  }, []);

  const handleDone = () => {
    Vibration.cancel();
    router.back();
  };

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* Time */}
      <Text style={styles.time}>{timeStr}</Text>
      <Text style={styles.timeLabel}>Reminder</Text>

      {/* Bell */}
      <Animated.Text
        style={[styles.bell, { transform: [{ scale: scaleAnim }] }]}
      >
        🔔
      </Animated.Text>

      {/* Message */}
      <View style={styles.messageBox}>
        <Text style={styles.message}>"{params.message}"</Text>
      </View>

      {/* Done button */}
      <TouchableOpacity
        style={styles.doneBtn}
        onPress={handleDone}
        activeOpacity={0.85}
      >
        <Text style={styles.doneBtnText}>✓  Done</Text>
      </TouchableOpacity>

      {/* Dismiss small link */}
      <TouchableOpacity onPress={handleDone} style={styles.dismissLink}>
        <Text style={styles.dismissText}>Dismiss</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1A1714",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
  },
  time: {
    fontSize: 72,
    fontWeight: "200",
    color: "#FFFFFF",
    letterSpacing: -2,
    lineHeight: 80,
  },
  timeLabel: {
    fontSize: 14,
    color: "#8C7E6E",
    fontWeight: "500",
    letterSpacing: 3,
    textTransform: "uppercase",
    marginTop: 4,
    marginBottom: 48,
  },
  bell: {
    fontSize: 80,
    marginBottom: 40,
  },
  messageBox: {
    backgroundColor: "#2A2724",
    borderRadius: 20,
    paddingHorizontal: 28,
    paddingVertical: 20,
    marginBottom: 60,
    width: "100%",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3A3734",
  },
  message: {
    fontSize: 22,
    color: "#FFFFFF",
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 30,
  },
  doneBtn: {
    backgroundColor: "#FFFFFF",
    borderRadius: 100,
    paddingVertical: 20,
    paddingHorizontal: 60,
    width: "100%",
    alignItems: "center",
    marginBottom: 20,
  },
  doneBtnText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1A1714",
    letterSpacing: 0.5,
  },
  dismissLink: {
    paddingVertical: 12,
  },
  dismissText: {
    fontSize: 15,
    color: "#8C7E6E",
    fontWeight: "500",
  },
});