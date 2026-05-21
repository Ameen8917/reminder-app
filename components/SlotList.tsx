import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Platform,
  ScrollView,
} from "react-native";
import { TimeSlot } from "../constants/types";
import { formatSlotTime } from "../utils/notifications";

interface Props {
  slots: TimeSlot[];
  onChange: (slots: TimeSlot[]) => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function hourLabel(h: number): string {
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour} ${period}`;
}

function toTime24(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export default function SlotList({ slots, onChange }: Props) {
  const [modalVisible, setModalVisible] = useState(false);
  const [startHour, setStartHour] = useState(7);
  const [endHour, setEndHour] = useState(13);
  const [editingId, setEditingId] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingId(null);
    setStartHour(7);
    setEndHour(13);
    setModalVisible(true);
  };

  const openEditModal = (slot: TimeSlot) => {
    setEditingId(slot.id);
    setStartHour(parseInt(slot.startTime.split(":")[0]));
    setEndHour(parseInt(slot.endTime.split(":")[0]));
    setModalVisible(true);
  };

  const handleSave = () => {
    if (startHour >= endHour) return;

    if (editingId) {
      onChange(
        slots.map((s) =>
          s.id === editingId
            ? { ...s, startTime: toTime24(startHour), endTime: toTime24(endHour) }
            : s
        )
      );
    } else {
      const newSlot: TimeSlot = {
        id: `slot_${Date.now()}`,
        startTime: toTime24(startHour),
        endTime: toTime24(endHour),
      };
      onChange([...slots, newSlot]);
    }
    setModalVisible(false);
  };

  const handleDelete = (id: string) => {
    onChange(slots.filter((s) => s.id !== id));
  };

  const isInvalid = startHour >= endHour;

  return (
    <View>
      {slots.map((slot) => (
        <View key={slot.id} style={styles.slotRow}>
          <TouchableOpacity
            style={styles.slotPill}
            onPress={() => openEditModal(slot)}
            activeOpacity={0.7}
          >
            <Text style={styles.slotText}>
              {formatSlotTime(slot.startTime)} – {formatSlotTime(slot.endTime)}
            </Text>
            <Text style={styles.slotEdit}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => handleDelete(slot.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.deleteBtnText}>✕</Text>
          </TouchableOpacity>
        </View>
      ))}

      <TouchableOpacity
        style={styles.addBtn}
        onPress={openAddModal}
        activeOpacity={0.7}
      >
        <Text style={styles.addBtnText}>+ Add time window</Text>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modal}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingId ? "Edit Window" : "Add Time Window"}
            </Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Text style={styles.modalClose}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Preview */}
            <View style={styles.previewBox}>
              <Text style={styles.previewText}>
                {hourLabel(startHour)} → {hourLabel(endHour)}
              </Text>
              {isInvalid && (
                <Text style={styles.errorText}>End must be after start</Text>
              )}
            </View>

            {/* Start time grid */}
            <Text style={styles.pickerLabel}>Start time</Text>
            <View style={styles.grid}>
              {HOURS.map((h) => (
                <TouchableOpacity
                  key={h}
                  style={[
                    styles.chip,
                    startHour === h && styles.chipActive,
                    h >= endHour && styles.chipDisabled,
                  ]}
                  onPress={() => setStartHour(h)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.chipText,
                      startHour === h && styles.chipTextActive,
                      h >= endHour && styles.chipTextDisabled,
                    ]}
                  >
                    {hourLabel(h)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* End time grid */}
            <Text style={styles.pickerLabel}>End time</Text>
            <View style={styles.grid}>
              {HOURS.map((h) => (
                <TouchableOpacity
                  key={h}
                  style={[
                    styles.chip,
                    endHour === h && styles.chipActive,
                    h <= startHour && styles.chipDisabled,
                  ]}
                  onPress={() => {
                    if (h > startHour) setEndHour(h);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.chipText,
                      endHour === h && styles.chipTextActive,
                      h <= startHour && styles.chipTextDisabled,
                    ]}
                  >
                    {hourLabel(h)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Extra padding so button is never hidden */}
            <View style={{ height: 100 }} />
          </ScrollView>

          {/* Save button pinned to bottom */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.saveBtn, isInvalid && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={isInvalid}
              activeOpacity={0.85}
            >
              <Text style={styles.saveBtnText}>
                {editingId ? "Update" : "Add Window"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const CHIP_SIZE = 72;

const styles = StyleSheet.create({
  slotRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 10,
  },
  slotPill: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8E2D9",
  },
  slotText: {
    fontSize: 15,
    color: "#1A1714",
    fontWeight: "500",
  },
  slotEdit: {
    fontSize: 13,
    color: "#8C7E6E",
    fontWeight: "500",
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F0EBE3",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtnText: {
    fontSize: 14,
    color: "#8C7E6E",
    fontWeight: "600",
  },
  addBtn: {
    borderWidth: 1.5,
    borderColor: "#E8E2D9",
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  addBtnText: {
    fontSize: 15,
    color: "#8C7E6E",
    fontWeight: "600",
  },

  // Modal
  modal: {
    flex: 1,
    backgroundColor: "#F8F6F1",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "ios" ? 20 : 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E8E2D9",
    backgroundColor: "#F8F6F1",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1A1714",
  },
  modalClose: {
    fontSize: 16,
    color: "#8C7E6E",
    fontWeight: "500",
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },

  // Preview
  previewBox: {
    backgroundColor: "#1A1714",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 24,
  },
  previewText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  errorText: {
    fontSize: 12,
    color: "#FF6B6B",
    marginTop: 4,
    fontWeight: "500",
  },

  // Grid
  pickerLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#8C7E6E",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 24,
  },
  chip: {
    width: CHIP_SIZE,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E2D9",
    alignItems: "center",
  },
  chipActive: {
    backgroundColor: "#1A1714",
    borderColor: "#1A1714",
  },
  chipDisabled: {
    backgroundColor: "#F5F5F5",
    borderColor: "#EEEEEE",
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1A1714",
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  chipTextDisabled: {
    color: "#CCCCCC",
  },

  // Footer
  footer: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
    paddingTop: 12,
    backgroundColor: "#F8F6F1",
    borderTopWidth: 1,
    borderTopColor: "#E8E2D9",
  },
  saveBtn: {
    backgroundColor: "#1A1714",
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: "center",
  },
  saveBtnDisabled: {
    opacity: 0.4,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
  },
});