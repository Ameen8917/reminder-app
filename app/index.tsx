import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { loadSettings, saveSettings } from "../utils/storage";
import { scheduleReminders } from "../utils/notifications";
import { ReminderSettings, TimeSlot, IntervalMinutes } from "../constants/types";
import SlotList from "../components/SlotList";

export default function SettingsScreen() {
  const router = useRouter();

  const [message, setMessage] = useState("");
  const [interval, setInterval] = useState<IntervalMinutes>(30);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(false);

  // Load saved settings on mount
  useEffect(() => {
    loadSettings().then((s) => {
      setMessage(s.message);
      setInterval(s.intervalMinutes);
      setSlots(s.slots);
    });
  }, []);

  const handleSchedule = async () => {
    // Validation
    if (!message.trim()) {
      Alert.alert("Missing Message", "Please enter what you want to be reminded about.");
      return;
    }
    if (slots.length === 0) {
      Alert.alert("No Time Slots", "Please add at least one time slot.");
      return;
    }

    setLoading(true);
    try {
      const settings: ReminderSettings = {
        message: message.trim(),
        intervalMinutes: interval,
        slots,
        isActive: true,
      };

      // Save to storage
      await saveSettings(settings);

      // Schedule notifications and get back summary
      const { count, firstFireTime } = await scheduleReminders(
        settings.message,
        settings.slots,
        settings.intervalMinutes
      );

      // Navigate to confirmation
      router.push({
        pathname: "/confirmation",
        params: {
          message: settings.message,
          intervalMinutes: String(settings.intervalMinutes),
          slotsJson: JSON.stringify(settings.slots),
          count: String(count),
          firstFireTime: firstFireTime ? firstFireTime.toISOString() : "",
        },
      });
    } catch (e) {
      Alert.alert("Error", "Something went wrong. Please try again.");
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Reminder</Text>
        <Text style={styles.subtitle}>Set it once, runs every day.</Text>
      </View>

      {/* Message Input */}
      <Section label="What to remind you">
        <TextInput
          style={styles.input}
          placeholder="e.g. Say Alhamdulillah"
          placeholderTextColor="#B0A898"
          value={message}
          onChangeText={setMessage}
          maxLength={100}
          returnKeyType="done"
        />
      </Section>

      {/* Interval Picker */}
      <Section label="How often">
        <View style={styles.intervalRow}>
          {([3, 15, 30] as IntervalMinutes[]).map((val) => (
            <TouchableOpacity
              key={val}
              style={[styles.intervalBtn, interval === val && styles.intervalBtnActive]}
              onPress={() => setInterval(val)}
              activeOpacity={0.7}
            >
              <Text
                style={[styles.intervalText, interval === val && styles.intervalTextActive]}
              >
                Every {val} min
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Section>

      {/* Slot Manager */}
      <Section label="Active time windows">
        <SlotList slots={slots} onChange={setSlots} />
      </Section>

      {/* Schedule Button */}
      <TouchableOpacity
        style={[styles.scheduleBtn, loading && styles.scheduleBtnDisabled]}
        onPress={handleSchedule}
        disabled={loading}
        activeOpacity={0.85}
      >
        <Text style={styles.scheduleBtnText}>
          {loading ? "Scheduling…" : "Schedule Reminders"}
        </Text>
      </TouchableOpacity>

      <View style={styles.bottomPad} />
    </ScrollView>
  );
}

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F6F1",
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "ios" ? 64 : 48,
  },
  header: {
    marginBottom: 36,
  },
  title: {
    fontSize: 34,
    fontWeight: "700",
    color: "#1A1714",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: "#8C7E6E",
    marginTop: 4,
  },
  section: {
    marginBottom: 28,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#8C7E6E",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: "#1A1714",
    borderWidth: 1,
    borderColor: "#E8E2D9",
  },
  intervalRow: {
    flexDirection: "row",
    gap: 12,
  },
  intervalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#E8E2D9",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
  },
  intervalBtnActive: {
    borderColor: "#1A1714",
    backgroundColor: "#1A1714",
  },
  intervalText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#8C7E6E",
  },
  intervalTextActive: {
    color: "#FFFFFF",
  },
  scheduleBtn: {
    backgroundColor: "#1A1714",
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: "center",
    marginTop: 8,
  },
  scheduleBtnDisabled: {
    opacity: 0.5,
  },
  scheduleBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  bottomPad: {
    height: 48,
  },
});