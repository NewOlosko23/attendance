import type {
  AttendanceSession,
  AttendanceSessionStatus,
  Department,
  Device,
  Employee,
  EmployeeTimesheetRow,
  Punch,
  PunchAdjustment,
  Shift,
} from '../types/attendance';

/**
 * Current reference date/time in East Africa Time (Africa/Nairobi, UTC+3)
 * consistent across the entire mock dataset.
 */
export const MOCK_NOW_ISO = '2026-12-03T11:45:00+03:00';
export const MOCK_TODAY_DATE = '2026-12-03';
export const EAT_TIMEZONE = 'Africa/Nairobi';

/** Parses 'HH:mm' into minutes from midnight [0..1439] */
export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/** Determines whether a shift crosses midnight (endTime <= startTime) */
export function isOvernightShift(startTime: string, endTime: string): boolean {
  return parseTimeToMinutes(endTime) <= parseTimeToMinutes(startTime);
}

/** Calculates total shift duration in minutes, handling midnight crossover */
export function calculateShiftDurationMinutes(startTime: string, endTime: string): number {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (end > start) {
    return end - start;
  }
  return 24 * 60 - start + end;
}

/** Formats minutes into human-readable duration, e.g. '8h 10m' */
export function formatDurationMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || minutes < 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h 00m`;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

/** Formats minutes into decimal hours, e.g. '8.17h' */
export function formatHoursDecimal(minutes: number): string {
  return `${(minutes / 60).toFixed(1)}h`;
}

/**
 * Extracts EAT (UTC+3) calendar date 'YYYY-MM-DD' and minutes since midnight
 * directly from an ISO string with +03:00 or any valid timestamp.
 */
export function getEATDateAndMinutes(isoString: string): {
  dateStr: string;
  timeStr: string;
  minutesOfDay: number;
  epochMs: number;
} {
  const dateObj = new Date(isoString);
  const epochMs = dateObj.getTime();
  // Convert to UTC+3 explicitly so calculations are timezone-deterministic regardless of host OS TZ
  const eatMs = epochMs + 3 * 60 * 60 * 1000;
  const eat = new Date(eatMs);
  const year = eat.getUTCFullYear();
  const month = String(eat.getUTCMonth() + 1).padStart(2, '0');
  const day = String(eat.getUTCDate()).padStart(2, '0');
  const hours = eat.getUTCHours();
  const mins = eat.getUTCMinutes();
  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`,
    minutesOfDay: hours * 60 + mins,
    epochMs,
  };
}

export function addDaysToDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

export function buildEATIso(dateStr: string, timeHHmm: string): string {
  return `${dateStr}T${timeHHmm}:00+03:00`;
}

export function formatEATDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function formatEATTime(isoString: string | null, timeFormat: '24h' | '12h' = '24h'): string {
  if (!isoString) return '—';
  const { minutesOfDay } = getEATDateAndMinutes(isoString);
  const hrs = Math.floor(minutesOfDay / 60);
  const mins = minutesOfDay % 60;
  if (timeFormat === '24h') {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }
  const period = hrs >= 12 ? 'PM' : 'AM';
  const h12 = hrs % 12 === 0 ? 12 : hrs % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function formatEATDateTime(isoString: string | null): string {
  if (!isoString) return '—';
  const { dateStr, timeStr } = getEATDateAndMinutes(isoString);
  return `${formatEATDate(dateStr)} · ${timeStr} EAT`;
}

/**
 * Calculates lateness in minutes given a clock-in ISO timestamp, the logical shift date,
 * and the assigned shift configuration.
 */
export function calculateLatenessMinutes(
  clockInIso: string,
  logicalDate: string,
  shift: Shift | null | undefined
): number {
  if (!shift) return 0;
  const shiftStartIso = buildEATIso(logicalDate, shift.startTime);
  const shiftStartMs = new Date(shiftStartIso).getTime();
  const clockInMs = new Date(clockInIso).getTime();
  const diffMinutes = Math.floor((clockInMs - shiftStartMs) / 60000);
  if (diffMinutes > shift.graceMinutes) {
    return diffMinutes;
  }
  return 0;
}

/** Formats minutes from midnight [0..1439] into 'HH:mm' */
export function formatMinutesAsHHmm(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hrs = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export interface ShiftOverlapWindow {
  startMinutes: number;
  endMinutes: number;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  shiftNames: string[];
}

export interface ShiftCoverageSummary {
  coveredMinutes: number;
  coveragePercentage: number;
  is24HourCovered: boolean;
  totalOverlapMinutes: number;
  overlapWindows: ShiftOverlapWindow[];
  gapWindows: Array<{ startTime: string; endTime: string; durationMinutes: number }>;
}

/**
 * Computes 24-hour operational coverage, handover overlap windows, and any coverage gaps
 * across all configured shifts. Used so admins can freely adjust Day/Night shift times
 * while verifying continuous 24-hour hotel staffing and handover overlaps.
 */
export function computeShiftOverlapWindows(shifts: Shift[]): ShiftCoverageSummary {
  const minuteHolders: Shift[][] = Array.from({ length: 1440 }, () => []);

  for (const shift of shifts) {
    const start = parseTimeToMinutes(shift.startTime);
    const end = parseTimeToMinutes(shift.endTime);

    if (start === end) {
      for (let m = 0; m < 1440; m++) {
        minuteHolders[m].push(shift);
      }
    } else if (end > start) {
      for (let m = start; m < end; m++) {
        minuteHolders[m].push(shift);
      }
    } else {
      for (let m = start; m < 1440; m++) {
        minuteHolders[m].push(shift);
      }
      for (let m = 0; m < end; m++) {
        minuteHolders[m].push(shift);
      }
    }
  }

  let coveredMinutes = 0;
  let totalOverlapMinutes = 0;

  for (let m = 0; m < 1440; m++) {
    if (minuteHolders[m].length >= 1) coveredMinutes++;
    if (minuteHolders[m].length >= 2) totalOverlapMinutes++;
  }

  // Extract contiguous overlap segments on [0..1440)
  const rawOverlaps: Array<{ start: number; end: number; names: string[] }> = [];
  let curStart: number | null = null;
  let curKey = '';
  let curNames: string[] = [];

  for (let m = 0; m < 1440; m++) {
    const holders = minuteHolders[m];
    if (holders.length >= 2) {
      const key = holders.map((s) => s.id).sort().join('|');
      if (curStart === null) {
        curStart = m;
        curKey = key;
        curNames = holders.map((s) => s.name);
      } else if (key !== curKey) {
        rawOverlaps.push({ start: curStart, end: m, names: curNames });
        curStart = m;
        curKey = key;
        curNames = holders.map((s) => s.name);
      }
    } else if (curStart !== null) {
      rawOverlaps.push({ start: curStart, end: m, names: curNames });
      curStart = null;
      curKey = '';
      curNames = [];
    }
  }
  if (curStart !== null) {
    rawOverlaps.push({ start: curStart, end: 1440, names: curNames });
  }

  // Merge wrap-around overlap if an overlap spans midnight with identical shift set
  if (rawOverlaps.length >= 2) {
    const first = rawOverlaps[0];
    const last = rawOverlaps[rawOverlaps.length - 1];
    if (
      first.start === 0 &&
      last.end === 1440 &&
      first.names.slice().sort().join('|') === last.names.slice().sort().join('|')
    ) {
      rawOverlaps[0] = {
        start: last.start,
        end: first.end,
        names: first.names,
      };
      rawOverlaps.pop();
    }
  }

  const overlapWindows: ShiftOverlapWindow[] = rawOverlaps.map((seg) => {
    const duration = seg.end >= seg.start ? seg.end - seg.start : 1440 - seg.start + seg.end;
    return {
      startMinutes: seg.start,
      endMinutes: seg.end,
      startTime: formatMinutesAsHHmm(seg.start),
      endTime: formatMinutesAsHHmm(seg.end),
      durationMinutes: duration,
      shiftNames: seg.names,
    };
  });

  // Extract contiguous uncovered gap segments on [0..1440)
  const gapWindows: Array<{ startTime: string; endTime: string; durationMinutes: number }> = [];
  let gapStart: number | null = null;
  for (let m = 0; m < 1440; m++) {
    if (minuteHolders[m].length === 0) {
      if (gapStart === null) gapStart = m;
    } else if (gapStart !== null) {
      gapWindows.push({
        startTime: formatMinutesAsHHmm(gapStart),
        endTime: formatMinutesAsHHmm(m),
        durationMinutes: m - gapStart,
      });
      gapStart = null;
    }
  }
  if (gapStart !== null) {
    gapWindows.push({
      startTime: formatMinutesAsHHmm(gapStart),
      endTime: formatMinutesAsHHmm(1440),
      durationMinutes: 1440 - gapStart,
    });
  }

  return {
    coveredMinutes,
    coveragePercentage: Math.round((coveredMinutes / 1440) * 100),
    is24HourCovered: coveredMinutes === 1440,
    totalOverlapMinutes,
    overlapWindows,
    gapWindows,
  };
}

/**
 * Derives logical attendance date for a punch, accounting for overnight shifts.
 * Example: Night Shift starts 18:30 and ends 07:30 next day.
 * - A punch at 07:35 on 2026-12-03 belongs to the 2026-12-02 night shift session.
 * - A punch at 18:22 on 2026-12-02 belongs to the 2026-12-02 night shift session.
 * Bounds the morning cutoff safely below the midpoint before the next shift start
 * so adjusting Night Shift start/end times cannot misattribute evening arrivals.
 */
export function resolveLogicalAttendanceDate(
  punchIso: string,
  shift: Shift | null | undefined
): string {
  const { dateStr, minutesOfDay } = getEATDateAndMinutes(punchIso);
  if (!shift || !shift.isOvernight) {
    return dateStr;
  }
  const startMins = parseTimeToMinutes(shift.startTime);
  const endMins = parseTimeToMinutes(shift.endTime);
  const midpoint = Math.floor((endMins + startMins) / 2);
  const morningCutoff = endMins < startMins ? Math.min(endMins + 240, midpoint) : endMins + 240;
  if (minutesOfDay <= morningCutoff) {
    return addDaysToDateStr(dateStr, -1);
  }
  return dateStr;
}

export interface DeriveSessionsInput {
  punches: Punch[];
  adjustments: PunchAdjustment[];
  employees: Employee[];
  departments: Department[];
  shifts: Shift[];
  devices: Device[];
  referenceNowIso?: string;
}

interface EffectivePunch {
  id: string;
  timestamp: string;
  epochMs: number;
  deviceId: string;
  isAdjustment: boolean;
  adjustmentPunchType?: 'CLOCK_IN' | 'CLOCK_OUT';
  rawPunch?: Punch;
}

/**
 * Derives clean AttendanceSession records from immutable raw punches + audited adjustments.
 * Raw punches are never modified. Voided punches are excluded from active pairing while
 * remaining visible in the session's rawPunches audit trail.
 */
export function deriveAttendanceSessions({
  punches,
  adjustments,
  employees,
  departments,
  shifts,
  devices,
  referenceNowIso = MOCK_NOW_ISO,
}: DeriveSessionsInput): AttendanceSession[] {
  const empByPin = new Map<string, Employee>();
  const empById = new Map<string, Employee>();
  for (const emp of employees) {
    empByPin.set(emp.devicePin, emp);
    empById.set(emp.id, emp);
  }

  const deptById = new Map(departments.map((d) => [d.id, d]));
  const shiftById = new Map(shifts.map((s) => [s.id, s]));
  const deviceById = new Map(devices.map((d) => [d.id, d]));

  const voidedPunchIds = new Set(
    adjustments
      .filter((a) => a.correctionType === 'VOID_PUNCH' && a.targetPunchId)
      .map((a) => a.targetPunchId as string)
  );

  // Group by key: `${pinOrEmpKey}::${logicalDate}`
  interface Bucket {
    employee: Employee | null;
    devicePin: string;
    logicalDate: string;
    rawPunches: Punch[];
    effectivePunches: EffectivePunch[];
    adjustments: PunchAdjustment[];
  }

  const buckets = new Map<string, Bucket>();

  const ensureBucket = (
    employee: Employee | null,
    devicePin: string,
    logicalDate: string
  ): Bucket => {
    const entityKey = employee ? `EMP:${employee.id}` : `PIN:${devicePin}`;
    const key = `${entityKey}::${logicalDate}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        employee,
        devicePin,
        logicalDate,
        rawPunches: [],
        effectivePunches: [],
        adjustments: [],
      };
      buckets.set(key, bucket);
    }
    return bucket;
  };

  for (const punch of punches) {
    const employee = empByPin.get(punch.devicePin) ?? null;
    const shift = employee?.shiftId ? shiftById.get(employee.shiftId) ?? null : null;
    const logicalDate = resolveLogicalAttendanceDate(punch.timestamp, shift);
    const bucket = ensureBucket(employee, punch.devicePin, logicalDate);
    bucket.rawPunches.push(punch);

    if (!voidedPunchIds.has(punch.id)) {
      bucket.effectivePunches.push({
        id: punch.id,
        timestamp: punch.timestamp,
        epochMs: new Date(punch.timestamp).getTime(),
        deviceId: punch.deviceId,
        isAdjustment: false,
        rawPunch: punch,
      });
    }
  }

  for (const adj of adjustments) {
    const employee = empById.get(adj.employeeId) ?? null;
    if (!employee) continue;
    const bucket = ensureBucket(employee, employee.devicePin, adj.sessionDate);
    bucket.adjustments.push(adj);

    if (adj.correctionType === 'ADD_PUNCH' && adj.adjustedTimestamp) {
      bucket.effectivePunches.push({
        id: adj.id,
        timestamp: adj.adjustedTimestamp,
        epochMs: new Date(adj.adjustedTimestamp).getTime(),
        deviceId: bucket.rawPunches[0]?.deviceId ?? devices[0]?.id ?? 'dev-k40-main',
        isAdjustment: true,
        adjustmentPunchType: adj.punchType,
      });
    }
  }

  const refNowMs = new Date(referenceNowIso).getTime();
  const refTodayDate = getEATDateAndMinutes(referenceNowIso).dateStr;

  const sessions: AttendanceSession[] = [];

  for (const [key, bucket] of buckets.entries()) {
    const sortedEffective = [...bucket.effectivePunches].sort((a, b) => a.epochMs - b.epochMs);
    const sortedRaw = [...bucket.rawPunches].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const emp = bucket.employee;
    const dept = emp ? deptById.get(emp.departmentId) ?? null : null;
    const shift = emp?.shiftId ? shiftById.get(emp.shiftId) ?? null : null;

    const primaryDeviceId =
      sortedEffective[0]?.deviceId ?? sortedRaw[0]?.deviceId ?? devices[0]?.id ?? 'dev-k40-main';
    const device = deviceById.get(primaryDeviceId);

    const clockInPunch = sortedEffective[0] ?? null;
    const clockOutPunch = sortedEffective.length >= 2 ? sortedEffective[sortedEffective.length - 1] : null;

    const clockIn = clockInPunch?.timestamp ?? null;
    const clockOut = clockOutPunch?.timestamp ?? null;

    let workedMinutes: number | null = null;
    if (clockIn && clockOut) {
      workedMinutes = Math.max(
        0,
        Math.round((new Date(clockOut).getTime() - new Date(clockIn).getTime()) / 60000)
      );
    }

    const lateMinutes = clockIn ? calculateLatenessMinutes(clockIn, bucket.logicalDate, shift) : 0;

    let status: AttendanceSessionStatus = 'ABSENT';
    const notes: string[] = [];

    if (!emp) {
      status = 'UNMAPPED';
      notes.push(`Unmapped device PIN ${bucket.devicePin} requires employee assignment.`);
    } else if (!clockIn) {
      status = 'ABSENT';
      if (bucket.adjustments.some((a) => a.correctionType === 'VOID_PUNCH')) {
        notes.push('All punches in this session were voided by manual adjustment.');
      }
    } else if (!clockOut) {
      // Determine whether shift is still ongoing or past end time (missing clock-out)
      const isOngoingToday = (() => {
        if (bucket.logicalDate === refTodayDate) {
          if (!shift) return true;
          const shiftStartMs = new Date(buildEATIso(bucket.logicalDate, shift.startTime)).getTime();
          const shiftDurationMs =
            calculateShiftDurationMinutes(shift.startTime, shift.endTime) * 60000;
          // Allow 90 minutes post-shift window before flagging missing clock out
          return refNowMs < shiftStartMs + shiftDurationMs + 90 * 60000;
        }
        // Check if yesterday's night shift is still within morning window
        if (shift?.isOvernight) {
          const shiftStartMs = new Date(buildEATIso(bucket.logicalDate, shift.startTime)).getTime();
          const shiftDurationMs =
            calculateShiftDurationMinutes(shift.startTime, shift.endTime) * 60000;
          return refNowMs < shiftStartMs + shiftDurationMs + 90 * 60000;
        }
        return false;
      })();

      if (isOngoingToday) {
        status = lateMinutes > 0 ? 'LATE' : 'ON_DUTY';
        if (lateMinutes > 0) {
          notes.push(`Currently on duty · Arrived ${lateMinutes}m after shift start.`);
        }
      } else {
        status = 'MISSING_CLOCK_OUT';
        notes.push('No clock-out punch recorded after shift completion.');
      }
    } else {
      status = lateMinutes > 0 ? 'LATE' : 'PRESENT';
      if (lateMinutes > 0) {
        notes.push(`Arrived ${lateMinutes}m late (grace: ${shift?.graceMinutes ?? 0}m).`);
      }
    }

    if (bucket.adjustments.length > 0) {
      notes.push(`${bucket.adjustments.length} audited adjustment(s) applied.`);
    }

    sessions.push({
      id: `sess-${key}`,
      date: bucket.logicalDate,
      employeeId: emp?.id ?? null,
      employeeName: emp?.fullName ?? `Unmapped PIN (${bucket.devicePin})`,
      devicePin: bucket.devicePin,
      departmentId: dept?.id ?? null,
      departmentName: dept?.name ?? 'Unassigned',
      shiftId: shift?.id ?? null,
      shiftName: shift?.name ?? 'Unassigned',
      isOvernightShift: shift?.isOvernight ?? false,
      clockIn,
      clockOut,
      workedMinutes,
      lateMinutes,
      status,
      deviceId: primaryDeviceId,
      deviceName: device?.name ?? 'Biometric Terminal',
      rawPunches: sortedRaw,
      adjustments: bucket.adjustments,
      hasUnmappedPin: !emp,
      notes,
    });
  }

  return sessions.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    const aTime = a.clockIn ? new Date(a.clockIn).getTime() : 0;
    const bTime = b.clockIn ? new Date(b.clockIn).getTime() : 0;
    return bTime - aTime;
  });
}

/** Summarizes attendance sessions per employee over a target list of working dates */
export function summarizeByEmployee(
  employees: Employee[],
  sessions: AttendanceSession[],
  departments: Department[],
  shifts: Shift[],
  periodDates: string[]
): EmployeeTimesheetRow[] {
  const deptById = new Map(departments.map((d) => [d.id, d]));
  const shiftById = new Map(shifts.map((s) => [s.id, s]));
  const periodSet = new Set(periodDates);

  return employees
    .filter((e) => e.status === 'ACTIVE')
    .map((employee) => {
      const empSessions = sessions.filter(
        (s) => s.employeeId === employee.id && periodSet.has(s.date)
      );
      const attendedDates = new Set(empSessions.filter((s) => s.clockIn).map((s) => s.date));
      const totalMinutes = empSessions.reduce((acc, s) => acc + (s.workedMinutes ?? 0), 0);
      const lateArrivals = empSessions.filter((s) => s.lateMinutes > 0).length;
      const missingOuts = empSessions.filter((s) => s.status === 'MISSING_CLOCK_OUT').length;
      const absences = Math.max(0, periodDates.length - attendedDates.size);

      return {
        employee,
        departmentName: deptById.get(employee.departmentId)?.name ?? 'Unassigned',
        shiftName: employee.shiftId
          ? shiftById.get(employee.shiftId)?.name ?? 'Unassigned'
          : 'Unassigned',
        daysAttended: attendedDates.size,
        totalMinutes,
        lateArrivals,
        absences,
        exceptionsCount: lateArrivals + missingOuts,
        sessions: empSessions,
      };
    });
}

/** Summarizes today's / period attendance by department */
export function summarizeByDepartment(
  departments: Department[],
  employees: Employee[],
  sessions: AttendanceSession[],
  targetDate: string
) {
  const dateSessions = sessions.filter((s) => s.date === targetDate && !s.hasUnmappedPin);

  return departments.map((dept) => {
    const deptEmployees = employees.filter(
      (e) => e.departmentId === dept.id && e.status === 'ACTIVE'
    );
    const deptSessions = dateSessions.filter((s) => s.departmentId === dept.id);

    const onDuty = deptSessions.filter((s) => s.clockIn && !s.clockOut && s.status !== 'MISSING_CLOCK_OUT').length;
    const present = deptSessions.filter((s) => s.status === 'PRESENT' || s.status === 'ON_DUTY').length;
    const late = deptSessions.filter((s) => s.lateMinutes > 0).length;
    const missingClockOut = deptSessions.filter((s) => s.status === 'MISSING_CLOCK_OUT').length;
    const clockedInCount = new Set(deptSessions.filter((s) => s.clockIn).map((s) => s.employeeId)).size;
    const absent = Math.max(0, deptEmployees.length - clockedInCount);

    return {
      department: dept,
      totalActiveEmployees: deptEmployees.length,
      clockedIn: clockedInCount,
      onDuty,
      present,
      late,
      missingClockOut,
      absent,
      attendanceRate:
        deptEmployees.length > 0 ? Math.round((clockedInCount / deptEmployees.length) * 100) : 0,
    };
  });
}

/** Generates RFC 4180 compliant CSV string */
export function generateCSV(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const escapeCell = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const headerLine = headers.map(escapeCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCell).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

export function downloadCSV(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
