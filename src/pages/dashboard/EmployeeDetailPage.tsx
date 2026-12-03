import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Edit3 } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { EmployeeAvatar } from '../../components/ui/EmployeeAvatar';
import {
  ActiveStatusBadge,
  AttendanceStatusBadge,
  OvernightTag,
} from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import {
  formatDurationMinutes,
  formatEATDate,
  formatEATTime,
  formatHoursDecimal,
} from '../../utils/attendanceCalculations';

export const EmployeeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const { employees, departments, shifts, sessions, updateEmployee } = useAppData();

  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'timesheets'>('overview');
  const [editOpen, setEditOpen] = useState(false);

  const employee = employees.find((e) => e.id === id);

  const [editName, setEditName] = useState(employee?.fullName ?? '');
  const [editDept, setEditDept] = useState(employee?.departmentId ?? '');
  const [editShift, setEditShift] = useState(employee?.shiftId ?? '');
  const [editStatus, setEditStatus] = useState<'ACTIVE' | 'INACTIVE'>(
    employee?.status ?? 'ACTIVE'
  );

  const department = employee
    ? departments.find((d) => d.id === employee.departmentId) ?? null
    : null;
  const shift = employee?.shiftId
    ? shifts.find((s) => s.id === employee.shiftId) ?? null
    : null;

  const empSessions = useMemo(
    () => (employee ? sessions.filter((s) => s.employeeId === employee.id) : []),
    [sessions, employee]
  );

  const stats = useMemo(() => {
    const totalMinutes = empSessions.reduce((acc, s) => acc + (s.workedMinutes ?? 0), 0);
    const lateCount = empSessions.filter((s) => s.lateMinutes > 0).length;
    const missingCount = empSessions.filter((s) => s.status === 'MISSING_CLOCK_OUT').length;
    return {
      sessionCount: empSessions.length,
      totalMinutes,
      lateCount,
      missingCount,
    };
  }, [empSessions]);

  if (!employee) {
    return (
      <div className="rounded-lg border border-[#E5E7EB] bg-white p-8 text-center">
        <h1 className="text-lg font-semibold text-[#0D1117]">Employee not found</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          The requested employee profile could not be located.
        </p>
        <Link
          to="/dashboard/employees"
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Employees</span>
        </Link>
      </div>
    );
  }

  const openEdit = () => {
    setEditName(employee.fullName);
    setEditDept(employee.departmentId);
    setEditShift(employee.shiftId ?? '');
    setEditStatus(employee.status);
    setEditOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    updateEmployee(employee.id, {
      fullName: editName.trim(),
      departmentId: editDept,
      shiftId: editShift || null,
      status: editStatus,
    });
    setEditOpen(false);
    showToast('Employee profile updated', {
      description: `Changes to ${editName.trim()} synced across attendance and timesheets.`,
    });
  };

  return (
    <div>
      <PageHeader
        title={employee.fullName}
        description={`${employee.jobTitle} · ${department?.name ?? 'Unassigned'}`}
        breadcrumbs={[
          { label: 'Overview', to: '/dashboard' },
          { label: 'Employees', to: '/dashboard/employees' },
          { label: employee.fullName },
        ]}
        meta={
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#6B7280]">
            <EmployeeAvatar name={employee.fullName} size="sm" />
            <span className="font-mono font-medium text-[#0D1117]">
              PIN {employee.devicePin}
            </span>
            <span aria-hidden="true">·</span>
            <span>{employee.phone}</span>
            <span aria-hidden="true">·</span>
            <ActiveStatusBadge status={employee.status} />
          </div>
        }
        primaryAction={
          <button
            type="button"
            onClick={openEdit}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Profile</span>
          </button>
        }
      />

      {/* Profile Tabs */}
      <div className="mb-6 flex items-center gap-4 sm:gap-6 overflow-x-auto border-b border-[#E5E7EB]">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'history', label: 'Attendance History' },
            { id: 'timesheets', label: 'Timesheets' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 pb-3 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-[#2563EB] text-[#0D1117]'
                : 'border-transparent text-[#6B7280] hover:text-[#0D1117]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-lg border border-[#E5E7EB] bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#0D1117]">Assignment & Profile</h2>
            <dl className="space-y-3 text-xs">
              <div className="flex justify-between border-b border-[#E5E7EB] pb-2.5">
                <dt className="text-[#6B7280]">Department</dt>
                <dd className="font-medium text-[#0D1117]">{department?.name ?? 'Unassigned'}</dd>
              </div>
              <div className="flex justify-between border-b border-[#E5E7EB] pb-2.5">
                <dt className="text-[#6B7280]">Assigned Shift</dt>
                <dd className="flex items-center gap-1.5 font-medium text-[#0D1117]">
                  <span>
                    {shift ? `${shift.name} (${shift.startTime}–${shift.endTime})` : 'Unassigned'}
                  </span>
                  {shift?.isOvernight && <OvernightTag />}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[#E5E7EB] pb-2.5">
                <dt className="text-[#6B7280]">Device PIN</dt>
                <dd className="font-mono font-medium text-[#0D1117]">{employee.devicePin}</dd>
              </div>
              <div className="flex justify-between border-b border-[#E5E7EB] pb-2.5">
                <dt className="text-[#6B7280]">Total Sessions (14d)</dt>
                <dd className="font-mono font-medium text-[#0D1117] tabular-nums">
                  {stats.sessionCount}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6B7280]">Total Hours Worked (14d)</dt>
                <dd className="font-mono font-semibold text-[#2563EB] tabular-nums">
                  {formatDurationMinutes(stats.totalMinutes)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7 rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
            <div className="border-b border-[#E5E7EB] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#0D1117]">Recent Attendance Activity</h2>
            </div>
            <div className="divide-y divide-[#E5E7EB]">
              {empSessions.slice(0, 6).map((sess) => (
                <div
                  key={sess.id}
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 text-xs"
                >
                  <div>
                    <p className="font-medium text-[#0D1117]">{formatEATDate(sess.date)}</p>
                    <p className="font-mono text-[#6B7280] tabular-nums">
                      In {formatEATTime(sess.clockIn)} · Out {formatEATTime(sess.clockOut)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="font-mono font-medium text-[#0D1117] tabular-nums">
                      {formatDurationMinutes(sess.workedMinutes)}
                    </span>
                    <AttendanceStatusBadge status={sess.status} lateMinutes={sess.lateMinutes} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium text-right">Clock In</th>
                  <th className="px-4 py-3 font-medium text-right">Clock Out</th>
                  <th className="px-4 py-3 font-medium text-right">Hours</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {empSessions.map((sess) => (
                  <tr key={sess.id} className="hover:bg-[#F7F8FA]">
                    <td className="px-4 py-3 font-mono text-[#0D1117] tabular-nums">
                      {formatEATDate(sess.date)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#0D1117] tabular-nums">
                      {formatEATTime(sess.clockIn)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#0D1117] tabular-nums">
                      {formatEATTime(sess.clockOut)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-[#0D1117] tabular-nums">
                      {formatDurationMinutes(sess.workedMinutes)}
                    </td>
                    <td className="px-4 py-3">
                      <AttendanceStatusBadge status={sess.status} lateMinutes={sess.lateMinutes} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'timesheets' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center gap-2 text-xs text-[#6B7280]">
              <Clock className="h-4 w-4 text-[#2563EB]" />
              <span>Total Hours Worked (14d)</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#0D1117] tabular-nums">
              {formatHoursDecimal(stats.totalMinutes)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center gap-2 text-xs text-[#6B7280]">
              <Calendar className="h-4 w-4 text-[#D97706]" />
              <span>Late Arrivals</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#D97706] tabular-nums">
              {stats.lateCount}
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center gap-2 text-xs text-[#6B7280]">
              <Calendar className="h-4 w-4 text-[#DC2626]" />
              <span>Missing Clock-Out Exceptions</span>
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-[#DC2626] tabular-nums">
              {stats.missingCount}
            </p>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit ${employee.fullName}`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="detail-edit-name" className="block text-xs font-medium text-[#0D1117]">
              Full Name
            </label>
            <input
              id="detail-edit-name"
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="detail-edit-dept" className="block text-xs font-medium text-[#0D1117]">
              Department
            </label>
            <select
              id="detail-edit-dept"
              value={editDept}
              onChange={(e) => setEditDept(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="detail-edit-shift" className="block text-xs font-medium text-[#0D1117]">
              Assigned Shift
            </label>
            <select
              id="detail-edit-shift"
              value={editShift}
              onChange={(e) => setEditShift(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
            >
              <option value="">Unassigned</option>
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.startTime}–{s.endTime})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="detail-edit-status" className="block text-xs font-medium text-[#0D1117]">
              Status
            </label>
            <select
              id="detail-edit-status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-md border border-[#E5E7EB] px-4 py-2 text-xs font-medium text-[#374151]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
