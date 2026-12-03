import type { NotificationItem } from '../types/attendance';

export const initialNotifications: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Unmapped Device PIN Detected',
    message: 'PIN 1048 punched at Main Hotel Terminal (11:32 EAT) without an employee profile.',
    category: 'UNMAPPED_PIN',
    severity: 'warning',
    timestamp: '2026-12-03T11:32:00+03:00',
    read: false,
    linkTo: '/dashboard/employees?tab=unmapped',
  },
  {
    id: 'notif-2',
    title: 'Terminal Offline Warning',
    message: 'Service Wing Annex (BIO-TERM-DEMO-88419) missed heartbeat since 07:18 EAT during morning handover.',
    category: 'DEVICE',
    severity: 'error',
    timestamp: '2026-12-03T07:25:00+03:00',
    read: false,
    linkTo: '/dashboard/devices/dev-k40-service',
  },
  {
    id: 'notif-3',
    title: '4 Late Arrivals Recorded Today',
    message: 'Sarah Achieng, Patrick Maina, Pauline Moraa, and Stephen Macharia clocked in past Day Shift grace (07:15 EAT).',
    category: 'EXCEPTION',
    severity: 'warning',
    timestamp: '2026-12-03T07:35:00+03:00',
    read: false,
    linkTo: '/dashboard/attendance?status=LATE',
  },
  {
    id: 'notif-4',
    title: 'Missing Night Shift Clock-Outs',
    message: '2 unresolved overnight sessions from 01–02 Dec missed 07:30 morning handover clock-out.',
    category: 'EXCEPTION',
    severity: 'info',
    timestamp: '2026-12-03T09:05:00+03:00',
    read: true,
    linkTo: '/dashboard/attendance?status=MISSING_CLOCK_OUT',
  },
];
