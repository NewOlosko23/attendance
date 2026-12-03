export type UserRole = 'ADMIN';

export type VerificationMethod = 'Fingerprint' | 'PIN' | 'Card' | 'Manual Adjustment';

export type DeviceStatusCode = 0 | 1 | 2 | 3 | 4 | 5;
// 0 = Check-In hint, 1 = Check-Out hint, 2 = Break-Out, 3 = Break-In, 4 = OT-In, 5 = OT-Out

export type AttendanceSessionStatus =
  | 'PRESENT'
  | 'LATE'
  | 'ON_DUTY'
  | 'MISSING_CLOCK_OUT'
  | 'ABSENT'
  | 'UNMAPPED';

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  managerName: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface Shift {
  id: string;
  name: string;
  startTime: string; // HH:mm in EAT (24h)
  endTime: string; // HH:mm in EAT (24h)
  graceMinutes: number;
  isOvernight: boolean;
  description: string;
}

export interface Employee {
  id: string;
  fullName: string;
  devicePin: string;
  departmentId: string;
  shiftId: string | null;
  jobTitle: string;
  phone: string;
  status: 'ACTIVE' | 'INACTIVE';
  hiredAt: string;
}

export interface DeviceCommunicationEvent {
  id: string;
  timestamp: string; // ISO EAT (+03:00)
  type: 'HEARTBEAT' | 'PUNCH_BATCH' | 'CONNECTION_LOST' | 'RECONNECTED';
  message: string;
  recordCount?: number;
}

export interface Device {
  id: string;
  name: string;
  model: string;
  serialNumber: string;
  location: string;
  status: 'ONLINE' | 'OFFLINE';
  active: boolean;
  lastSeen: string; // ISO EAT
  lastPunchAt: string; // ISO EAT
  lastKnownIp: string;
  timezone: string;
  firmwareVersion: string;
  communicationLogs: DeviceCommunicationEvent[];
}

/** Immutable raw punch ingested from biometric terminal */
export interface Punch {
  id: string;
  deviceId: string;
  devicePin: string;
  timestamp: string; // ISO with +03:00 e.g. '2026-12-03T06:04:00+03:00'
  statusCode: DeviceStatusCode; // Hint only
  verificationMethod: VerificationMethod;
  isSimulated?: boolean;
}

/** Separate audited adjustment record; never overwrites raw Punch rows */
export interface PunchAdjustment {
  id: string;
  employeeId: string;
  sessionDate: string; // YYYY-MM-DD (shift anchor date)
  correctionType: 'ADD_PUNCH' | 'VOID_PUNCH';
  punchType?: 'CLOCK_IN' | 'CLOCK_OUT';
  adjustedTimestamp?: string; // ISO +03:00 for ADD_PUNCH
  targetPunchId?: string; // for VOID_PUNCH
  reason: string;
  createdByUserId: string;
  createdByName: string;
  createdAt: string;
}

export interface AttendanceSession {
  id: string;
  date: string; // YYYY-MM-DD (logical attendance date in EAT)
  employeeId: string | null;
  employeeName: string;
  devicePin: string;
  departmentId: string | null;
  departmentName: string;
  shiftId: string | null;
  shiftName: string;
  isOvernightShift: boolean;
  clockIn: string | null; // ISO EAT
  clockOut: string | null; // ISO EAT
  workedMinutes: number | null;
  lateMinutes: number;
  status: AttendanceSessionStatus;
  deviceId: string;
  deviceName: string;
  rawPunches: Punch[];
  adjustments: PunchAdjustment[];
  hasUnmappedPin: boolean;
  notes: string[];
}

export interface EmployeeTimesheetRow {
  employee: Employee;
  departmentName: string;
  shiftName: string;
  daysAttended: number;
  totalMinutes: number;
  lateArrivals: number;
  absences: number;
  exceptionsCount: number;
  sessions: AttendanceSession[];
}

export interface DashboardUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: 'ACTIVE' | 'INACTIVE';
  lastLogin: string;
}

export type AuditActionType =
  | 'EMPLOYEE_CREATED'
  | 'EMPLOYEE_UPDATED'
  | 'PIN_MAPPED'
  | 'DEPARTMENT_CREATED'
  | 'DEPARTMENT_UPDATED'
  | 'SHIFT_CREATED'
  | 'SHIFT_UPDATED'
  | 'SHIFT_ASSIGNED'
  | 'ADJUSTMENT_ADDED'
  | 'ADJUSTMENT_VOIDED'
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'DEVICE_REGISTERED'
  | 'DEVICE_UPDATED';

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO EAT
  userId: string;
  userName: string;
  userRole: UserRole;
  action: AuditActionType;
  affectedEntity: string;
  description: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'EXCEPTION' | 'DEVICE' | 'UNMAPPED_PIN' | 'ADMIN';
  severity: 'info' | 'warning' | 'error';
  timestamp: string;
  read: boolean;
  linkTo: string;
}

export interface AppSettings {
  productName: string;
  organisationName: string;
  defaultTimezone: string;
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'MMM D, YYYY';
  timeFormat: '24h' | '12h';
  punchPairingMethod: 'FIRST_IN_LAST_OUT' | 'SHIFT_WINDOW_PAIRING';
  defaultGraceMinutes: number;
  missingClockOutThresholdHours: number;
  overnightShiftCutoffHour: number;
  deviceOfflineThresholdMinutes: number;
  attendanceRetentionDays: number;
  rawLogRetentionDays: number;
}
