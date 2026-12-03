import type { DashboardUser } from '../types/attendance';

export const initialUsers: DashboardUser[] = [
  {
    id: 'usr-1',
    fullName: 'Grace Muthoni',
    email: 'admin@savannacrest.co.ke',
    role: 'ADMIN',
    status: 'ACTIVE',
    lastLogin: '2026-12-03T08:05:00+03:00',
  },
  {
    id: 'usr-2',
    fullName: 'Stephen Macharia',
    email: 'stephen.macharia@savannacrest.co.ke',
    role: 'ADMIN',
    status: 'ACTIVE',
    lastLogin: '2026-12-02T17:40:00+03:00',
  },
  {
    id: 'usr-3',
    fullName: 'Margaret Muthoni',
    email: 'margaret.muthoni@savannacrest.co.ke',
    role: 'ADMIN',
    status: 'INACTIVE',
    lastLogin: '2026-11-18T11:30:00+03:00',
  },
];
