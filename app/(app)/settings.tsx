import React, { useState, useEffect } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, StyleSheet, Alert, Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { saveReminderSettings, loadReminderSettings, setReminderActive } from "../../db/settingsQueries";
import { scheduleReminders, cancelAllReminders } from "../../utils/notifications";
import { showPostSchedulePrompts, promptBatteryOptimization, verifyAllPermissions } from "../../utils/permissions";
import { useAuth } from "../../contexts/AuthContext";
import { IntervalMinutes, TimeSlot } from "../../constants/types";
import SlotList from "../../components/SlotList";

export default function SettingsScreen() {
  const router = useRouter();
  const { session } = useAuth();

  const [message, setMessage] = useState("");
  const [interval, setInterval] = useState<IntervalMinutes>(30);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [isActive, setIsActive] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!session) return;
    loadReminderSettings(session.userId).then((s) => {
      if (!s) return;
      setMessage(s.message);
      setInterval(s.interval_minutes);
      setSlots(s.slots);
      setIsActive(s.is_active);
    });
  }, [session]);

  const handleStop = () => {
    Alert.alert("Stop Reminders", "All scheduled reminders will be cancelled.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Stop", style: "destructive",
        onPress: async () => {
          await cancelAllReminders();
          await setReminderActive(session!.userId, false);
          setIsActive(false);
        },
      },
    ]);
  };

  const handleSchedule = async () => {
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
      const { ok, reason } = await verifyAllPermissions();
      if (!ok) {
        Alert.alert("Permission Required", "Please allow notifications in Settings.");
        return;
      }

      await saveReminderSettings(session!.userId, message.trim(), interval, true, slots);
      const { count, firstFireTime } = await scheduleReminders(message.trim(), slots, interval);
      setIsActive(true);

      setTimeout(() => showPostSchedulePrompts("Reminder App"), 1500);

      router.push({
        pathname: "/(app)/confirmation",
        params: {
          message: message.trim(),
          intervalMinutes: String(interval),
          slotsJson: JSON.stringify(slots),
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={styles.title}>Reminder</Text>
        <Text style={styles.subtitle}>Set it once, runs every day.</Text>
      </View>

      {isActive && (
        <TouchableOpacity style={styles.activeBanner} onPress={handleStop} activeOpacity={0.8}>
          <View style={styles.activeBannerLeft}>
            <View style={styles.activeDot} />
            <Text style={styles.activeBannerText}>Reminders active</Text>
          </View>
          <Text style={styles.stopText}>Stop ✕</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.tipBanner} onPress={() => promptBatteryOptimization()} activeOpacity={0.7}>
        <Text style={styles.tipIcon}>⚡</Text>
        <Text style={styles.tipText}>Set battery to <Text style={styles.tipBold}>Unrestricted</Text> for reliable notifications</Text>
        <Text style={styles.tipArrow}>›</Text>
      </TouchableOpacity>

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

      <Section label="How often">
        <View style={styles.intervalRow}>
          {([2, 3, 15, 30] as IntervalMinutes[]).map((val) => (
            <TouchableOpacity
              key={val}
              style={[styles.intervalBtn, interval === val && styles.intervalBtnActive]}
              onPress={() => setInterval(val)}
              activeOpacity={0.7}
            >
              <Text style={[styles.intervalText, interval === val && styles.intervalTextActive]}>
                {val} min
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Section>

      <Section label="Active time windows">
        <SlotList slots={slots} onChange={setSlots} />
      </Section>

      <TouchableOpacity
        style={[styles.scheduleBtn, loading && styles.scheduleBtnDisabled]}
        onPress={handleSchedule}
        disabled={loading}
        activeOpacity={0.85}
      >
        <Text style={styles.scheduleBtnText}>{loading ? "Scheduling…" : "Schedule Reminders"}</Text>
      </TouchableOpacity>
      <View style={{ height: 48 }} />
    </ScrollView>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F6F1" },
  content: { paddingHorizontal: 24, paddingTop: Platform.OS === "ios" ? 64 : 48 },
  header: { marginBottom: 20 },
  title: { fontSize: 34, fontWeight: "700", color: "#1A1714", letterSpacing: -0.5 },
  subtitle: { fontSize: 16, color: "#8C7E6E", marginTop: 4 },
  activeBanner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: "#E8F5E9", borderRadius: 12, paddingHorizontal: 16,
    paddingVertical: 12, marginBottom: 12, borderWidth: 1, borderColor: "#C8E6C9",
  },
  activeBannerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  activeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#2E7D32" },
  activeBannerText: { fontSize: 14, fontWeight: "600", color: "#2E7D32" },
  stopText: { fontSize: 13, fontWeight: "600", color: "#C0392B" },
  tipBanner: {
    flexDirection: "row", alignItems: "center", backgroundColor: "#FFF8E1",
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10,
    marginBottom: 24, borderWidth: 1, borderColor: "#FFE082", gap: 8,
  },
  tipIcon: { fontSize: 14 },
  tipText: { flex: 1, fontSize: 12, color: "#7B6000", lineHeight: 17 },
  tipBold: { fontWeight: "700", color: "#7B6000" },
  tipArrow: { fontSize: 18, color: "#7B6000", fontWeight: "300" },
  section: { marginBottom: 28 },
  sectionLabel: {
    fontSize: 12, fontWeight: "600", color: "#8C7E6E",
    textTransform: "uppercase", letterSpacing: 1, marginBottom: 10,
  },
  input: {
    backgroundColor: "#FFFFFF", borderRadius: 12, paddingHorizontal: 16,
    paddingVertical: 14, fontSize: 16, color: "#1A1714",
    borderWidth: 1, borderColor: "#E8E2D9",
  },
  intervalRow: { flexDirection: "row", gap: 8 },
  intervalBtn: {
    flex: 1, paddingVertical: 14, borderRadius: 12,
    borderWidth: 1.5, borderColor: "#E8E2D9", backgroundColor: "#FFFFFF", alignItems: "center",
  },
  intervalBtnActive: { borderColor: "#1A1714", backgroundColor: "#1A1714" },
  intervalText: { fontSize: 14, fontWeight: "600", color: "#8C7E6E" },
  intervalTextActive: { color: "#FFFFFF" },
  scheduleBtn: {
    backgroundColor: "#1A1714", borderRadius: 14,
    paddingVertical: 18, alignItems: "center", marginTop: 8,
  },
  scheduleBtnDisabled: { opacity: 0.5 },
  scheduleBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700", letterSpacing: 0.2 },
});