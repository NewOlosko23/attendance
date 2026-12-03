import type { Punch, PunchAdjustment } from '../types/attendance';
import { initialEmployees } from './mockEmployees';
import { initialShifts } from './mockShifts';
import { addDaysToDateStr } from '../utils/attendanceCalculations';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function addMinutesToTimeStr(hhmm: string, deltaMins: number): { hhmm: string; dayOffset: number } {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h * 60 + m + deltaMins;
  const dayOffset = Math.floor(total / 1440);
  const wrapped = ((total % 1440) + 1440) % 1440;
  return {
    hhmm: `${pad2(Math.floor(wrapped / 60))}:${pad2(wrapped % 60)}`,
    dayOffset,
  };
}

/**
 * Generates deterministic multi-week raw punch dataset (2026-11-20 to 2026-12-03 EAT)
 * for a 24-hour hotel running two overlapping shifts:
 * - Day Shift:   07:00 – 21:00 (15m grace)
 * - Night Shift: 18:30 – 07:30 (15m grace, overnight)
 * Today's reference time is 2026-12-03T11:45:00+03:00.
 */
function buildInitialPunches(): Punch[] {
  const punches: Punch[] = [];
  const shiftMap = new Map(initialShifts.map((s) => [s.id, s]));
  let seq = 1;

  const historyDates: string[] = [];
  for (let d = -13; d <= -1; d++) {
    historyDates.push(addDaysToDateStr('2026-12-03', d));
  }

  // Historical shift dates: 2026-11-20 .. 2026-12-02
  // Note: Night Shift sessions starting 2026-12-02 at 18:30 naturally produce
  // morning handover clock-out punches on 2026-12-03 between 07:32 and 07:43 EAT.
  for (let dayIdx = 0; dayIdx < historyDates.length; dayIdx++) {
    const dateStr = historyDates[dayIdx];

    for (let empIdx = 0; empIdx < initialEmployees.length; empIdx++) {
      const emp = initialEmployees[empIdx];
      if (emp.status !== 'ACTIVE') continue;

      const shift = emp.shiftId ? shiftMap.get(emp.shiftId) : null;
      if (!shift) continue;

      // Deterministic weekly rest day / absence pattern (~10% off)
      if ((empIdx + dayIdx) % 9 === 0) continue;

      // Kitchen staff frequently use Service Wing Annex device
      const deviceId =
        emp.departmentId === 'dept-kt' && empIdx % 2 === 0 ? 'dev-k40-service' : 'dev-k40-main';

      // Determine arrival offset (-10 to +29 minutes relative to shift.startTime)
      const isLatePattern = (empIdx * 3 + dayIdx * 5) % 17 === 0;
      const inOffset = isLatePattern ? 18 + ((empIdx + dayIdx) % 12) : -10 + ((empIdx + dayIdx) % 18);
      const inTime = addMinutesToTimeStr(shift.startTime, inOffset);
      const inDate = addDaysToDateStr(dateStr, inTime.dayOffset);

      punches.push({
        id: `punch-hist-${seq++}`,
        deviceId,
        devicePin: emp.devicePin,
        timestamp: `${inDate}T${inTime.hhmm}:00+03:00`,
        statusCode: 0,
        verificationMethod: empIdx % 11 === 0 ? 'PIN' : 'Fingerprint',
      });

      // Specific deterministic missing clock-outs:
      // 1) emp-12 (Dorcas Mutheu, Night Shift) on 2026-12-02 -> missed 07:30 Dec 3 handover clock-out
      // 2) emp-25 (Collins Kiprono, Night Shift) on 2026-12-01 -> missed 07:30 Dec 2 handover clock-out
      // 3) emp-04 (Lydia Wangari, Day Shift) on 2026-11-28 (resolved via initial adjustment at 21:05)
      const skipOut =
        (emp.id === 'emp-12' && dateStr === '2026-12-02') ||
        (emp.id === 'emp-25' && dateStr === '2026-12-01') ||
        (emp.id === 'emp-04' && dateStr === '2026-11-28');

      if (!skipOut) {
        const outOffset = 2 + ((empIdx * 2 + dayIdx) % 12);
        const baseOutDayOffset = shift.isOvernight ? 1 : 0;
        const outTime = addMinutesToTimeStr(shift.endTime, outOffset);
        const outDate = addDaysToDateStr(dateStr, baseOutDayOffset + outTime.dayOffset);

        punches.push({
          id: `punch-hist-${seq++}`,
          deviceId,
          devicePin: emp.devicePin,
          timestamp: `${outDate}T${outTime.hhmm}:00+03:00`,
          statusCode: 1,
          verificationMethod: 'Fingerprint',
        });
      }
    }
  }

  // Today: 2026-12-03 (current reference time 11:45 EAT)
  // Day Shift (07:00–21:00, grace 15m) check-ins overlapping with 2026-12-02 Night Shift handover clock-outs (07:32–07:43)
  const todayPunches: Array<{
    pin: string;
    time: string;
    deviceId?: string;
    statusCode?: 0 | 1;
    method?: 'Fingerprint' | 'PIN';
  }> = [
    // Day Shift (07:00–21:00) check-ins
    { pin: '1001', time: '06:50' }, // James Otieno - Front Office
    { pin: '1002', time: '07:22' }, // Sarah Achieng - Reception (Late 22m)
    { pin: '1004', time: '06:57' }, // Lydia Wangari - Front Office
    { pin: '1006', time: '07:03' }, // Esther Nyambura - Front Office
    { pin: '1007', time: '06:52' }, // Mary Wanjiku - Housekeeping
    { pin: '1008', time: '06:58' }, // Mercy Chepkoech - Housekeeping
    { pin: '1009', time: '07:04' }, // Christine Akinyi - Housekeeping
    { pin: '1010', time: '07:06' }, // Jane Wambui - Housekeeping
    { pin: '1011', time: '07:28' }, // Pauline Moraa - Housekeeping (Late 28m)
    { pin: '1013', time: '06:55' }, // Lucy Wairimu - Housekeeping (early exit at 11:05)
    { pin: '1013', time: '11:05', statusCode: 1 },
    { pin: '1015', time: '06:49', deviceId: 'dev-k40-service' }, // David Kamau - Kitchen
    { pin: '1016', time: '06:56', deviceId: 'dev-k40-service' }, // Johnstone Onyango - Kitchen
    { pin: '1017', time: '07:02', deviceId: 'dev-k40-service' }, // Rosemary Wanza - Kitchen
    { pin: '1019', time: '07:08', deviceId: 'dev-k40-service' }, // Annastacia Mwende - Kitchen
    { pin: '1021', time: '06:57' }, // Victor Mutua - Kitchen
    { pin: '1022', time: '06:53' }, // Faith Chebet - Food & Beverage
    { pin: '1023', time: '07:05' }, // Dennis Karanja - Food & Beverage
    { pin: '1024', time: '07:01' }, // Sharon Adhiambo - Food & Beverage
    { pin: '1027', time: '07:09' }, // Kennedy Wafula - Food & Beverage
    { pin: '1029', time: '06:48' }, // Peter Mwangi - Security
    { pin: '1032', time: '06:54' }, // Simon Ndungu - Security
    { pin: '1034', time: '06:55' }, // Samuel Odhiambo - Maintenance
    { pin: '1035', time: '07:25' }, // Patrick Maina - Maintenance (Late 25m)
    { pin: '1037', time: '06:59', method: 'PIN' }, // George Gacheru - Relief Electrician
    { pin: '1038', time: '06:51' }, // Grace Muthoni - Administration
    { pin: '1039', time: '07:00' }, // Beatrice Njeri - Administration
    { pin: '1040', time: '07:31' }, // Stephen Macharia - Administration (Late 31m)
  ];

  for (const item of todayPunches) {
    punches.push({
      id: `punch-today-${seq++}`,
      deviceId: item.deviceId ?? 'dev-k40-main',
      devicePin: item.pin,
      timestamp: `2026-12-03T${item.time}:00+03:00`,
      statusCode: item.statusCode ?? 0,
      verificationMethod: item.method ?? 'Fingerprint',
    });
  }

  // Unmapped PIN punches (device PINs not yet mapped to an employee)
  punches.push(
    {
      id: `punch-unmapped-1`,
      deviceId: 'dev-k40-main',
      devicePin: '1048',
      timestamp: '2026-12-03T11:32:00+03:00',
      statusCode: 0,
      verificationMethod: 'Fingerprint',
    },
    {
      id: `punch-unmapped-2`,
      deviceId: 'dev-k40-main',
      devicePin: '1052',
      timestamp: '2026-12-02T18:48:00+03:00',
      statusCode: 0,
      verificationMethod: 'PIN',
    }
  );

  return punches;
}

export const initialPunches: Punch[] = buildInitialPunches();

export const initialAdjustments: PunchAdjustment[] = [
  {
    id: 'adj-init-1',
    employeeId: 'emp-04',
    sessionDate: '2026-11-28',
    correctionType: 'ADD_PUNCH',
    punchType: 'CLOCK_OUT',
    adjustedTimestamp: '2026-11-28T21:05:00+03:00',
    reason: 'Concierge escorted VIP guests to evening airport transfer and missed 21:00 terminal clock-out.',
    createdByUserId: 'usr-1',
    createdByName: 'Grace Muthoni',
    createdAt: '2026-11-29T09:15:00+03:00',
  },
];
