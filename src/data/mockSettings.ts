import type { AppSettings } from '../types/attendance';

export const initialSettings: AppSettings = {
  productName: 'Employee Attendance',
  organisationName: 'Savanna Crest Hotel — Nairobi',
  defaultTimezone: 'Africa/Nairobi',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '24h',
  punchPairingMethod: 'SHIFT_WINDOW_PAIRING',
  defaultGraceMinutes: 10,
  missingClockOutThresholdHours: 14,
  overnightShiftCutoffHour: 10,
  deviceOfflineThresholdMinutes: 5,
  attendanceRetentionDays: 1095,
  rawLogRetentionDays: 1825,
};
