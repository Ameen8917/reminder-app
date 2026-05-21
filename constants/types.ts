export type IntervalMinutes = 1 | 3 | 15 | 30;

export interface TimeSlot {
  id: string;           // unique id e.g. "slot_1"
  startTime: string;    // "07:00" (24h format)
  endTime: string;      // "13:00" (24h format)
}

export interface ReminderSettings {
  message: string;
  intervalMinutes: IntervalMinutes;
  slots: TimeSlot[];
  isActive: boolean;
}

export const DEFAULT_SETTINGS: ReminderSettings = {
  message: "",
  intervalMinutes: 30,
  slots: [],
  isActive: false,
};