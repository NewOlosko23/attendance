import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Moon,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type { AttendanceSessionStatus } from '../../types/attendance';

export const AttendanceStatusBadge: React.FC<{
  status: AttendanceSessionStatus;
  lateMinutes?: number;
}> = ({ status, lateMinutes }) => {
  const config: Record<
    AttendanceSessionStatus,
    { label: string; classes: string; Icon: React.FC<{ className?: string }> }
  > = {
    PRESENT: {
      label: 'Present',
      classes: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      Icon: CheckCircle2,
    },
    ON_DUTY: {
      label: 'On Duty',
      classes: 'bg-blue-50 text-[#2563EB] border-blue-200',
      Icon: Clock,
    },
    LATE: {
      label: lateMinutes && lateMinutes > 0 ? `Late (${lateMinutes}m)` : 'Late',
      classes: 'bg-amber-50 text-[#D97706] border-amber-200',
      Icon: AlertCircle,
    },
    MISSING_CLOCK_OUT: {
      label: 'Missing Out',
      classes: 'bg-red-50 text-[#DC2626] border-red-200',
      Icon: AlertCircle,
    },
    ABSENT: {
      label: 'Absent',
      classes: 'bg-gray-100 text-[#6B7280] border-[#E5E7EB]',
      Icon: XCircle,
    },
    UNMAPPED: {
      label: 'Unmapped PIN',
      classes: 'bg-amber-50 text-[#D97706] border-amber-200',
      Icon: HelpCircle,
    },
  };

  const { label, classes, Icon } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

export const DeviceStatusBadge: React.FC<{ status: 'ONLINE' | 'OFFLINE' }> = ({ status }) => {
  const isOnline = status === 'ONLINE';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
        isOnline
          ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
          : 'bg-red-50 text-[#DC2626] border-red-200'
      }`}
    >
      {isOnline ? (
        <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{isOnline ? 'Online' : 'Offline'}</span>
    </span>
  );
};

export const ActiveStatusBadge: React.FC<{ status: 'ACTIVE' | 'INACTIVE' }> = ({ status }) => {
  const isActive = status === 'ACTIVE';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
        isActive
          ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
          : 'bg-gray-100 text-[#6B7280] border-[#E5E7EB]'
      }`}
    >
      <span>{isActive ? 'Active' : 'Inactive'}</span>
    </span>
  );
};

export const OvernightTag: React.FC = () => (
  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-[#0D1117] whitespace-nowrap">
    <Moon className="h-3 w-3 text-[#2563EB]" aria-hidden="true" />
    <span>Overnight</span>
  </span>
);
