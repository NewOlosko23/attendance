import type { Shift } from '../types/attendance';

export const initialShifts: Shift[] = [
  {
    id: 'shift-day',
    name: 'Day Shift',
    startTime: '07:00',
    endTime: '21:00',
    graceMinutes: 15,
    isOvernight: false,
    description:
      'Daytime 24-hour hotel operations covering morning handover (07:00–07:30), reception, housekeeping, kitchen, dining, and evening handover (18:30–21:00).',
  },
  {
    id: 'shift-night',
    name: 'Night Shift',
    startTime: '18:30',
    endTime: '07:30',
    graceMinutes: 15,
    isOvernight: true,
    description:
      'Overnight shift crossing midnight for evening handover (18:30–21:00), night audit, late kitchen & room service, overnight security, and morning handover (07:00–07:30).',
  },
];
