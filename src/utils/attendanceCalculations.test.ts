import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLatenessMinutes,
  calculateShiftDurationMinutes,
  computeShiftOverlapWindows,
  deriveAttendanceSessions,
  generateCSV,
  isOvernightShift,
  resolveLogicalAttendanceDate,
} from './attendanceCalculations';
import type { Department, Device, Employee, Punch, PunchAdjustment, Shift } from '../types/attendance';

const sampleDept: Department = {
  id: 'dept-sec',
  name: 'Security',
  code: 'SEC',
  description: 'Hotel perimeter and lobby security',
  managerName: 'Peter Mwangi',
  status: 'ACTIVE',
  createdAt: '2026-01-10T09:00:00+03:00',
};

const dayShift: Shift = {
  id: 'shift-day',
  name: 'Day Shift',
  startTime: '07:00',
  endTime: '21:00',
  graceMinutes: 15,
  isOvernight: false,
  description: '24h hotel daytime shift',
};

const nightShift: Shift = {
  id: 'shift-night',
  name: 'Night Shift',
  startTime: '18:30',
  endTime: '07:30',
  graceMinutes: 15,
  isOvernight: true,
  description: '24h hotel overnight shift',
};

const sampleDevice: Device = {
  id: 'dev-k40-main',
  name: 'Main Hotel Terminal',
  model: 'Biometric K40',
  serialNumber: 'BIO-TERM-DEMO-88412',
  location: 'Main Hotel',
  status: 'ONLINE',
  active: true,
  lastSeen: '2026-12-03T11:44:00+03:00',
  lastPunchAt: '2026-12-03T11:39:00+03:00',
  lastKnownIp: '192.168.10.42',
  timezone: 'Africa/Nairobi',
  firmwareVersion: 'Ver 6.60',
  communicationLogs: [],
};

test('day (07:00-21:00) and night (18:30-07:30) shift detection and durations', () => {
  assert.equal(isOvernightShift('07:00', '21:00'), false);
  assert.equal(isOvernightShift('18:30', '07:30'), true);
  assert.equal(calculateShiftDurationMinutes('07:00', '21:00'), 840); // 14h 00m
  assert.equal(calculateShiftDurationMinutes('18:30', '07:30'), 780); // 13h 00m
});

test('24-hour overlap calculation detects morning and evening handover windows', () => {
  const coverage = computeShiftOverlapWindows([dayShift, nightShift]);
  assert.equal(coverage.is24HourCovered, true);
  assert.equal(coverage.coveragePercentage, 100);
  assert.equal(coverage.totalOverlapMinutes, 180); // 30m morning + 150m evening
  assert.equal(coverage.overlapWindows.length, 2);
  assert.equal(coverage.overlapWindows[0].startTime, '07:00');
  assert.equal(coverage.overlapWindows[0].endTime, '07:30');
  assert.equal(coverage.overlapWindows[0].durationMinutes, 30);
  assert.equal(coverage.overlapWindows[1].startTime, '18:30');
  assert.equal(coverage.overlapWindows[1].endTime, '21:00');
  assert.equal(coverage.overlapWindows[1].durationMinutes, 150);
  assert.equal(coverage.gapWindows.length, 0);

  // When admin adjusts times leaving a gap, coverage calculation reflects it
  const adjustedCoverage = computeShiftOverlapWindows([
    { ...dayShift, startTime: '08:00', endTime: '20:00' },
    { ...nightShift, startTime: '20:30', endTime: '07:30' },
  ]);
  assert.equal(adjustedCoverage.is24HourCovered, false);
  assert.equal(adjustedCoverage.gapWindows.length, 2);
});

test('grace period lateness calculation for 07:00 Day Shift and 18:30 Night Shift', () => {
  assert.equal(
    calculateLatenessMinutes('2026-12-03T07:14:00+03:00', '2026-12-03', dayShift),
    0
  );
  assert.equal(
    calculateLatenessMinutes('2026-12-03T07:15:00+03:00', '2026-12-03', dayShift),
    0
  );
  assert.equal(
    calculateLatenessMinutes('2026-12-03T07:28:00+03:00', '2026-12-03', dayShift),
    28
  );
  assert.equal(
    calculateLatenessMinutes('2026-12-02T18:52:00+03:00', '2026-12-02', nightShift),
    22
  );
});

test('overnight session pairing treats 18:25 -> 07:35 next day as one continuous session', () => {
  const nightEmp: Employee = {
    id: 'emp-night-1',
    fullName: 'Daniel Kiprop',
    devicePin: '1030',
    departmentId: 'dept-sec',
    shiftId: 'shift-night',
    jobTitle: 'Night Guard',
    phone: '+254 712 334 556',
    status: 'ACTIVE',
    hiredAt: '2025-05-01',
  };

  const punches: Punch[] = [
    {
      id: 'p-1',
      deviceId: 'dev-k40-main',
      devicePin: '1030',
      timestamp: '2026-12-02T18:25:00+03:00',
      statusCode: 0,
      verificationMethod: 'Fingerprint',
    },
    {
      id: 'p-2',
      deviceId: 'dev-k40-main',
      devicePin: '1030',
      timestamp: '2026-12-03T07:35:00+03:00',
      statusCode: 1,
      verificationMethod: 'Fingerprint',
    },
  ];

  assert.equal(
    resolveLogicalAttendanceDate('2026-12-03T07:35:00+03:00', nightShift),
    '2026-12-02'
  );
  assert.equal(
    resolveLogicalAttendanceDate('2026-12-02T18:25:00+03:00', nightShift),
    '2026-12-02'
  );

  // Adjustable Night Shift bounds (e.g. 15:00 -> 10:00) still keep 14:55 on same day
  const wideNightShift: Shift = {
    ...nightShift,
    startTime: '15:00',
    endTime: '10:00',
  };
  assert.equal(
    resolveLogicalAttendanceDate('2026-12-03T10:05:00+03:00', wideNightShift),
    '2026-12-02'
  );
  assert.equal(
    resolveLogicalAttendanceDate('2026-12-03T14:55:00+03:00', wideNightShift),
    '2026-12-03'
  );

  const sessions = deriveAttendanceSessions({
    punches,
    adjustments: [],
    employees: [nightEmp],
    departments: [sampleDept],
    shifts: [dayShift, nightShift],
    devices: [sampleDevice],
    referenceNowIso: '2026-12-03T11:45:00+03:00',
  });

  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].date, '2026-12-02');
  assert.equal(sessions[0].workedMinutes, 790); // 13h 10m
  assert.equal(sessions[0].status, 'PRESENT');
  assert.equal(sessions[0].isOvernightShift, true);
});

test('overlapping Day and Night shift employees during evening handover are both ON_DUTY concurrently', () => {
  const dayEmp: Employee = {
    id: 'emp-day-1',
    fullName: 'James Otieno',
    devicePin: '1001',
    departmentId: 'dept-sec',
    shiftId: 'shift-day',
    jobTitle: 'Day Supervisor',
    phone: '+254 712 104 201',
    status: 'ACTIVE',
    hiredAt: '2023-03-14',
  };
  const nightEmp: Employee = {
    id: 'emp-night-1',
    fullName: 'Daniel Kiprop',
    devicePin: '1030',
    departmentId: 'dept-sec',
    shiftId: 'shift-night',
    jobTitle: 'Night Guard',
    phone: '+254 712 334 556',
    status: 'ACTIVE',
    hiredAt: '2025-05-01',
  };

  const punches: Punch[] = [
    {
      id: 'p-day-in',
      deviceId: 'dev-k40-main',
      devicePin: '1001',
      timestamp: '2026-12-03T06:55:00+03:00',
      statusCode: 0,
      verificationMethod: 'Fingerprint',
    },
    {
      id: 'p-night-in',
      deviceId: 'dev-k40-main',
      devicePin: '1030',
      timestamp: '2026-12-03T18:24:00+03:00',
      statusCode: 0,
      verificationMethod: 'Fingerprint',
    },
  ];

  // At 19:30 EAT (inside 18:30-21:00 overlap), both Day and Night workers are ON_DUTY
  const overlapSessions = deriveAttendanceSessions({
    punches,
    adjustments: [],
    employees: [dayEmp, nightEmp],
    departments: [sampleDept],
    shifts: [dayShift, nightShift],
    devices: [sampleDevice],
    referenceNowIso: '2026-12-03T19:30:00+03:00',
  });

  assert.equal(overlapSessions.length, 2);
  assert.equal(overlapSessions.every((s) => s.status === 'ON_DUTY'), true);
});

test('manual adjustment adds missing clock-out without mutating raw punches', () => {
  const emp: Employee = {
    id: 'emp-1',
    fullName: 'Mary Wanjiku',
    devicePin: '1002',
    departmentId: 'dept-sec',
    shiftId: 'shift-day',
    jobTitle: 'Supervisor',
    phone: '+254 711 222 333',
    status: 'ACTIVE',
    hiredAt: '2025-02-01',
  };

  const rawPunch: Punch = {
    id: 'p-raw-1',
    deviceId: 'dev-k40-main',
    devicePin: '1002',
    timestamp: '2026-12-01T07:02:00+03:00',
    statusCode: 0,
    verificationMethod: 'Fingerprint',
  };

  // Without adjustment: flagged MISSING_CLOCK_OUT
  const beforeAdj = deriveAttendanceSessions({
    punches: [rawPunch],
    adjustments: [],
    employees: [emp],
    departments: [sampleDept],
    shifts: [dayShift],
    devices: [sampleDevice],
    referenceNowIso: '2026-12-03T11:45:00+03:00',
  });
  assert.equal(beforeAdj[0].status, 'MISSING_CLOCK_OUT');
  assert.equal(beforeAdj[0].workedMinutes, null);

  const adj: PunchAdjustment = {
    id: 'adj-1',
    employeeId: 'emp-1',
    sessionDate: '2026-12-01',
    correctionType: 'ADD_PUNCH',
    punchType: 'CLOCK_OUT',
    adjustedTimestamp: '2026-12-01T21:02:00+03:00',
    reason: 'Employee forgot to punch out at shift handover',
    createdByUserId: 'usr-admin',
    createdByName: 'Grace Muthoni',
    createdAt: '2026-12-02T09:00:00+03:00',
  };

  const afterAdj = deriveAttendanceSessions({
    punches: [rawPunch],
    adjustments: [adj],
    employees: [emp],
    departments: [sampleDept],
    shifts: [dayShift],
    devices: [sampleDevice],
    referenceNowIso: '2026-12-03T11:45:00+03:00',
  });
  assert.equal(afterAdj[0].status, 'PRESENT');
  assert.equal(afterAdj[0].workedMinutes, 840); // 14h 00m
  // Raw punch remains preserved and untouched
  assert.equal(afterAdj[0].rawPunches.length, 1);
  assert.equal(afterAdj[0].adjustments.length, 1);
});

test('CSV generator escapes commas and quotes properly', () => {
  const csv = generateCSV(
    ['Employee', 'Department', 'Hours'],
    [['Otieno, James', 'Food & Beverage', '14h 00m']]
  );
  assert.equal(csv, 'Employee,Department,Hours\r\n"Otieno, James",Food & Beverage,14h 00m');
});
