import type {
  AttendanceSession,
  Department,
  Device,
  Employee,
  Punch,
  PunchAdjustment,
  Shift,
} from '../types/attendance';
import {
  deriveAttendanceSessions,
  MOCK_NOW_ISO,
  MOCK_TODAY_DATE,
  summarizeByDepartment,
  summarizeByEmployee,
} from '../utils/attendanceCalculations';

/**
 * Isolated attendance service boundary.
 * Ready to be swapped for REST API calls without altering UI components.
 */
export const mockAttendanceService = {
  deriveSessions(params: {
    punches: Punch[];
    adjustments: PunchAdjustment[];
    employees: Employee[];
    departments: Department[];
    shifts: Shift[];
    devices: Device[];
  }): AttendanceSession[] {
    return deriveAttendanceSessions({
      ...params,
      referenceNowIso: MOCK_NOW_ISO,
    });
  },

  getOverviewMetrics(
    sessions: AttendanceSession[],
    employees: Employee[],
    departments: Department[]
  ) {
    const todaySessions = sessions.filter(
      (s) => s.date === MOCK_TODAY_DATE && !s.hasUnmappedPin
    );

    const onDutyNow = sessions.filter(
      (s) => !s.hasUnmappedPin && s.clockIn && !s.clockOut && s.status !== 'MISSING_CLOCK_OUT'
    ).length;

    const clockedInToday = todaySessions.filter((s) => Boolean(s.clockIn)).length;
    const lateArrivalsToday = todaySessions.filter((s) => s.lateMinutes > 0).length;
    const missingClockOutCount = sessions.filter(
      (s) => s.status === 'MISSING_CLOCK_OUT'
    ).length;

    const activeEmployeeCount = employees.filter((e) => e.status === 'ACTIVE').length;
    const presentToday = todaySessions.filter(
      (s) => s.status === 'PRESENT' || s.status === 'ON_DUTY'
    ).length;
    const absentToday = Math.max(0, activeEmployeeCount - clockedInToday);

    const departmentSummaries = summarizeByDepartment(
      departments,
      employees,
      sessions,
      MOCK_TODAY_DATE
    );

    const unmappedPins = Array.from(
      new Set(sessions.filter((s) => s.hasUnmappedPin).map((s) => s.devicePin))
    );

    return {
      onDutyNow,
      clockedInToday,
      lateArrivalsToday,
      missingClockOutCount,
      activeEmployeeCount,
      presentToday,
      absentToday,
      departmentSummaries,
      unmappedPins,
    };
  },

  getTimesheets(
    employees: Employee[],
    sessions: AttendanceSession[],
    departments: Department[],
    shifts: Shift[],
    periodDates: string[]
  ) {
    return summarizeByEmployee(employees, sessions, departments, shifts, periodDates);
  },
};
