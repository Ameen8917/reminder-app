import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { cancelAllReminders } from "../utils/notifications";
import { saveSettings, loadSettings } from "../utils/storage";
import { TimeSlot } from "../constants/types";
import { formatFirstReminder, formatSlotTime } from "../utils/notifications";

export default function ConfirmationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    message: string;
    intervalMinutes: string;
    slotsJson: string;
    count: string;
    firstFireTime: string;
  }>();

  const slots: TimeSlot[] = JSON.parse(params.slotsJson ?? "[]");
  const intervalMinutes = Number(params.intervalMinutes);
  const count = Number(params.count);
  const firstFireTime = params.firstFireTime ? new Date(params.firstFireTime) : null;

  const handleCancelAll = () => {
    Alert.alert(
      "Cancel All Reminders",
      "This will remove all scheduled reminders. Are you sure?",
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Cancel All",
          style: "destructive",
          onPress: async () => {
            await cancelAllReminders();
            await loadSettings().then((s) =>
              saveSettings({ ...s, isActive: false })
            );
            router.replace("/");
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Check icon */}
      <View style={styles.iconWrap}>
        <Text style={styles.icon}>✓</Text>
      </View>

      <Text style={styles.heading}>Reminders Scheduled</Text>

      {/* Summary card */}
      <View style={styles.card}>
        <Row label="Message" value={`"${params.message}"`} />
        <Divider />
        <Row label="Interval" value={`Every ${intervalMinutes} minutes`} />
        <Divider />

        {/* Slots */}
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Time windows</Text>
          <View style={styles.slotsCol}>
            {slots.map((s) => (
              <Text key={s.id} style={styles.rowValue}>
                {formatSlotTime(s.startTime)} – {formatSlotTime(s.endTime)}
              </Text>
            ))}
          </View>
        </View>

        <Divider />
        <Row
          label="First reminder"
          value={firstFireTime ? formatFirstReminder(firstFireTime) : "—"}
        />
        <Divider />
        <Row
          label="Scheduled"
          value={`${count} notification${count !== 1 ? "s" : ""} (next 5 days)`}
        />
      </View>

      <Text style={styles.note}>
        Reminders repeat every day within your selected windows. Open the app to
        edit or cancel.
      </Text>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => router.replace("/")}
          activeOpacity={0.7}
        >
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={handleCancelAll}
          activeOpacity={0.7}
        >
          <Text style={styles.cancelBtnText}>Cancel All</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F6F1",
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "ios" ? 80 : 60,
    alignItems: "center",
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#1A1714",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  icon: {
    fontSize: 28,
    color: "#FFFFFF",
    fontWeight: "700",
  },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#1A1714",
    marginBottom: 28,
    letterSpacing: -0.3,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    width: "100%",
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#E8E2D9",
    marginBottom: 20,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 14,
    gap: 12,
  },
  rowLabel: {
    fontSize: 14,
    color: "#8C7E6E",
    fontWeight: "500",
    flex: 1,
  },
  rowValue: {
    fontSize: 14,
    color: "#1A1714",
    fontWeight: "600",
    flex: 2,
    textAlign: "right",
  },
  slotsCol: {
    flex: 2,
    alignItems: "flex-end",
    gap: 4,
  },
  divider: {
    height: 1,
    backgroundColor: "#F0EBE3",
  },
  note: {
    fontSize: 13,
    color: "#8C7E6E",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  editBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#1A1714",
    alignItems: "center",
  },
  editBtnText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1A1714",
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: "#F0EBE3",
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#C0392B",
  },
});