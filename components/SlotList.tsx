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

// Hours available to pick (0–23)
const HOURS = Array.from({ length: 24 }, (_, i) => i);

function hourLabel(h: number): string {
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:00 ${period}`;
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
    if (startHour >= endHour) return; // invalid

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
      {/* Slot list */}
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

      {/* Add button */}
      <TouchableOpacity
        style={styles.addBtn}
        onPress={openAddModal}
        activeOpacity={0.7}
      >
        <Text style={styles.addBtnText}>+ Add time window</Text>
      </TouchableOpacity>

      {/* Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingId ? "Edit Window" : "Add Time Window"}
            </Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Text style={styles.modalClose}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.pickerLabel}>Start time</Text>
          <HourPicker selected={startHour} onSelect={setStartHour} />

          <Text style={styles.pickerLabel}>End time</Text>
          <HourPicker selected={endHour} onSelect={setEndHour} />

          {isInvalid && (
            <Text style={styles.errorText}>End time must be after start time</Text>
          )}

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
      </Modal>
    </View>
  );
}

function HourPicker({
  selected,
  onSelect,
}: {
  selected: number;
  onSelect: (h: number) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.hourScroll}
      contentContainerStyle={styles.hourScrollContent}
    >
      {HOURS.map((h) => (
        <TouchableOpacity
          key={h}
          style={[styles.hourBtn, selected === h && styles.hourBtnActive]}
          onPress={() => onSelect(h)}
          activeOpacity={0.7}
        >
          <Text
            style={[styles.hourText, selected === h && styles.hourTextActive]}
          >
            {hourLabel(h)}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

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
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1A1714",
  },
  modalClose: {
    fontSize: 16,
    color: "#8C7E6E",
    fontWeight: "500",
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#8C7E6E",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  hourScroll: {
    marginBottom: 24,
  },
  hourScrollContent: {
    gap: 8,
    paddingBottom: 4,
  },
  hourBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E2D9",
  },
  hourBtnActive: {
    backgroundColor: "#1A1714",
    borderColor: "#1A1714",
  },
  hourText: {
    fontSize: 14,
    color: "#8C7E6E",
    fontWeight: "500",
  },
  hourTextActive: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  errorText: {
    color: "#C0392B",
    fontSize: 13,
    marginBottom: 16,
  },
  saveBtn: {
    backgroundColor: "#1A1714",
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: "center",
    marginTop: 8,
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