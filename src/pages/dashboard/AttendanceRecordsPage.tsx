import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpDown,
  ClipboardList,
  Download,
  Eye,
  FilePenLine,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { EmployeeAvatar } from '../../components/ui/EmployeeAvatar';
import { AttendanceStatusBadge, OvernightTag } from '../../components/ui/StatusBadge';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/EmptyState';
import { Drawer } from '../../components/ui/Drawer';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import type { AttendanceSession, AttendanceSessionStatus } from '../../types/attendance';
import {
  addDaysToDateStr,
  buildEATIso,
  downloadCSV,
  formatDurationMinutes,
  formatEATDate,
  formatEATTime,
  generateCSV,
  MOCK_TODAY_DATE,
} from '../../utils/attendanceCalculations';

type SortField = 'date' | 'employee' | 'workedMinutes';

export const AttendanceRecordsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const {
    sessions,
    employees,
    departments,
    shifts,
    devices,
    addPunchAdjustment,
  } = useAppData();

  const initialStatus = searchParams.get('status') ?? 'ALL';
  const initialDate = searchParams.get('date') ?? '';

  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState(
    initialDate ? initialDate : addDaysToDateStr(MOCK_TODAY_DATE, -7)
  );
  const [dateTo, setDateTo] = useState(initialDate ? initialDate : MOCK_TODAY_DATE);
  const [employeeFilter, setEmployeeFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [deviceFilter, setDeviceFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);

  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [correctionOpen, setCorrectionOpen] = useState(false);

  // Correction modal state
  const [corrEmployeeId, setCorrEmployeeId] = useState<string>(employees[0]?.id ?? '');
  const [corrDate, setCorrDate] = useState<string>(MOCK_TODAY_DATE);
  const [corrTime, setCorrTime] = useState<string>('21:00');
  const [corrType, setCorrType] = useState<'ADD_PUNCH' | 'VOID_PUNCH'>('ADD_PUNCH');
  const [corrPunchType, setCorrPunchType] = useState<'CLOCK_IN' | 'CLOCK_OUT'>('CLOCK_OUT');
  const [corrTargetPunchId, setCorrTargetPunchId] = useState<string>('');
  const [corrReason, setCorrReason] = useState<string>('');
  const [corrStepConfirm, setCorrStepConfirm] = useState<boolean>(false);
  const [corrError, setCorrError] = useState<string | null>(null);

  useEffect(() => {
    const s = searchParams.get('status');
    const d = searchParams.get('date');
    if (s) setStatusFilter(s);
    if (d) {
      setDateFrom(d);
      setDateTo(d);
    }
  }, [searchParams]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions
      .filter((s) => {
        if (dateFrom && s.date < dateFrom) return false;
        if (dateTo && s.date > dateTo) return false;
        if (employeeFilter !== 'ALL' && s.employeeId !== employeeFilter) return false;
        if (departmentFilter !== 'ALL' && s.departmentId !== departmentFilter) return false;
        if (deviceFilter !== 'ALL' && s.deviceId !== deviceFilter) return false;
        if (statusFilter !== 'ALL' && s.status !== (statusFilter as AttendanceSessionStatus)) {
          return false;
        }
        if (q) {
          return (
            s.employeeName.toLowerCase().includes(q) ||
            s.devicePin.toLowerCase().includes(q) ||
            s.departmentName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortField === 'employee') {
          return a.employeeName.localeCompare(b.employeeName) * dir;
        }
        if (sortField === 'workedMinutes') {
          return ((a.workedMinutes ?? -1) - (b.workedMinutes ?? -1)) * dir;
        }
        if (a.date !== b.date) return a.date.localeCompare(b.date) * dir;
        return a.employeeName.localeCompare(b.employeeName);
      });
  }, [
    sessions,
    dateFrom,
    dateTo,
    employeeFilter,
    departmentFilter,
    deviceFilter,
    statusFilter,
    searchQuery,
    sortField,
    sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedSessions = filteredSessions.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const selectedSession: AttendanceSession | null = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) ?? null,
    [sessions, selectedSessionId]
  );

  const openCorrectionForSession = (sess?: AttendanceSession) => {
    setCorrError(null);
    setCorrStepConfirm(false);
    setCorrReason('');
    if (sess && sess.employeeId) {
      const emp = employees.find((e) => e.id === sess.employeeId);
      const empShift = emp?.shiftId ? shifts.find((s) => s.id === emp.shiftId) : null;
      const defaultOut = empShift?.endTime ?? '21:00';
      const defaultIn = empShift?.startTime ?? '07:00';
      setCorrEmployeeId(sess.employeeId);
      setCorrDate(sess.date);
      setCorrType('ADD_PUNCH');
      setCorrPunchType(sess.clockIn && !sess.clockOut ? 'CLOCK_OUT' : 'CLOCK_IN');
      setCorrTime(sess.clockIn && !sess.clockOut ? defaultOut : defaultIn);
      setCorrTargetPunchId(sess.rawPunches[0]?.id ?? '');
    } else {
      const firstEmp = employees.find((e) => e.status === 'ACTIVE');
      const empShift = firstEmp?.shiftId ? shifts.find((s) => s.id === firstEmp.shiftId) : null;
      setCorrEmployeeId(firstEmp?.id ?? '');
      setCorrDate(MOCK_TODAY_DATE);
      setCorrType('ADD_PUNCH');
      setCorrPunchType('CLOCK_OUT');
      setCorrTime(empShift?.endTime ?? '21:00');
      setCorrTargetPunchId('');
    }
    setCorrectionOpen(true);
  };

  const targetSessionRawPunches = useMemo(() => {
    const sess = sessions.find(
      (s) => s.employeeId === corrEmployeeId && s.date === corrDate
    );
    return sess?.rawPunches ?? [];
  }, [sessions, corrEmployeeId, corrDate]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom(addDaysToDateStr(MOCK_TODAY_DATE, -7));
    setDateTo(MOCK_TODAY_DATE);
    setEmployeeFilter('ALL');
    setDepartmentFilter('ALL');
    setDeviceFilter('ALL');
    setStatusFilter('ALL');
    setSearchParams({});
    setPage(1);
  };

  const handleExportCSV = () => {
    const headers = [
      'Date (EAT)',
      'Employee',
      'Device PIN',
      'Department',
      'Shift',
      'Overnight',
      'Clock In',
      'Clock Out',
      'Hours Worked',
      'Late Minutes',
      'Status',
      'Device',
    ];
    const rows = filteredSessions.map((s) => [
      s.date,
      s.employeeName,
      s.devicePin,
      s.departmentName,
      s.shiftName,
      s.isOvernightShift ? 'Yes' : 'No',
      formatEATTime(s.clockIn),
      formatEATTime(s.clockOut),
      formatDurationMinutes(s.workedMinutes),
      s.lateMinutes,
      s.status,
      s.deviceName,
    ]);
    const csv = generateCSV(headers, rows);
    downloadCSV(`employee-attendance-records-${dateFrom}-to-${dateTo}.csv`, csv);
    showToast('Attendance CSV exported', {
      description: `Exported ${filteredSessions.length} session records.`,
    });
  };

  const handleValidateAndProceed = (e: React.FormEvent) => {
    e.preventDefault();
    setCorrError(null);
    if (!corrEmployeeId) {
      setCorrError('Please select an employee.');
      return;
    }
    if (!corrDate) {
      setCorrError('Please select a session date.');
      return;
    }
    if (corrType === 'ADD_PUNCH' && !corrTime) {
      setCorrError('Please provide a valid punch time.');
      return;
    }
    if (corrType === 'VOID_PUNCH' && !corrTargetPunchId) {
      setCorrError('Select a raw punch record to void.');
      return;
    }
    if (corrReason.trim().length < 8) {
      setCorrError('A mandatory audit reason (at least 8 characters) is required.');
      return;
    }
    setCorrStepConfirm(true);
  };

  const handleConfirmAdjustment = () => {
    const adjustedIso =
      corrType === 'ADD_PUNCH' ? buildEATIso(corrDate, corrTime) : undefined;
    addPunchAdjustment({
      employeeId: corrEmployeeId,
      sessionDate: corrDate,
      correctionType: corrType,
      punchType: corrType === 'ADD_PUNCH' ? corrPunchType : undefined,
      adjustedTimestamp: adjustedIso,
      targetPunchId: corrType === 'VOID_PUNCH' ? corrTargetPunchId : undefined,
      reason: corrReason.trim(),
    });
    setCorrectionOpen(false);
    setCorrStepConfirm(false);
    showToast('Audited adjustment recorded', {
      description: 'Derived attendance session updated without modifying raw terminal punches.',
    });
  };

  return (
    <div>
      <PageHeader
        title="Attendance Records"
        description="Review employee punches, derived attendance sessions, and audited manual adjustments."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Attendance Records' }]}
        secondaryActions={
          <button
            type="button"
            onClick={() => openCorrectionForSession()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap"
          >
            <FilePenLine className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>Manual Adjustment</span>
          </button>
        }
        primaryAction={
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        }
      />

      {/* Filter Toolbar */}
      <div className="mb-4 rounded-lg border border-[#E5E7EB] bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search employee name or PIN..."
              aria-label="Search attendance records"
              className="w-full rounded-md border border-[#E5E7EB] bg-white py-2 pl-8 pr-3 text-xs text-[#0D1117] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="From date"
              className="min-w-0 flex-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-2 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
            />
            <span className="shrink-0 text-xs text-[#6B7280]">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              className="min-w-0 flex-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-2 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by attendance status"
              className="w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 py-2 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="ON_DUTY">On Duty</option>
              <option value="PRESENT">Present</option>
              <option value="LATE">Late Arrival</option>
              <option value="MISSING_CLOCK_OUT">Missing Clock Out</option>
              <option value="UNMAPPED">Unmapped PIN</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-3 border-t border-[#E5E7EB] pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center w-full lg:w-auto">
            <select
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by department"
              className="w-full sm:w-auto rounded-md border border-[#E5E7EB] bg-white px-2.5 py-2 sm:py-1.5 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={employeeFilter}
              onChange={(e) => {
                setEmployeeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by employee"
              className="w-full sm:w-auto rounded-md border border-[#E5E7EB] bg-white px-2.5 py-2 sm:py-1.5 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="ALL">All Employees</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName} ({e.devicePin})
                </option>
              ))}
            </select>

            <select
              value={deviceFilter}
              onChange={(e) => {
                setDeviceFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by terminal"
              className="w-full sm:w-auto rounded-md border border-[#E5E7EB] bg-white px-2.5 py-2 sm:py-1.5 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="ALL">All Terminals</option>
              {devices.map((dev) => (
                <option key={dev.id} value={dev.id}>
                  {dev.name}
                </option>
              ))}
            </select>

            <span className="text-xs text-[#6B7280] tabular-nums">
              {filteredSessions.length} session(s) matched
            </span>
          </div>
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center gap-1 self-start lg:self-auto text-xs font-medium text-[#6B7280] hover:text-[#0D1117] transition-colors"
          >
            <X className="h-3.5 w-3.5" />
            <span>Clear filters</span>
          </button>
        </div>
      </div>

      {/* Attendance Sessions Table */}
      <div className="rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
        {paginatedSessions.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={ClipboardList}
              title="No attendance sessions found"
              description="No sessions match the selected filters or date range."
              actionLabel="Clear Filters"
              onAction={handleClearFilters}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[#6B7280]">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort('employee')}
                        className="inline-flex items-center gap-1 hover:text-[#0D1117]"
                      >
                        <span>Employee</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3 py-3 font-medium">Department</th>
                    <th className="px-3 py-3 font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort('date')}
                        className="inline-flex items-center gap-1 hover:text-[#0D1117]"
                      >
                        <span>Date</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3 py-3 font-medium">Shift</th>
                    <th className="px-3 py-3 font-medium text-right">Clock In</th>
                    <th className="px-3 py-3 font-medium text-right">Clock Out</th>
                    <th className="px-3 py-3 font-medium text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('workedMinutes')}
                        className="inline-flex items-center gap-1 hover:text-[#0D1117]"
                      >
                        <span>Hours</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {paginatedSessions.map((sess) => (
                    <tr
                      key={sess.id}
                      onClick={() => setSelectedSessionId(sess.id)}
                      className="cursor-pointer hover:bg-[#F7F8FA] transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <EmployeeAvatar
                            name={sess.employeeName}
                            unmapped={sess.hasUnmappedPin}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#0D1117]">
                              {sess.employeeName}
                            </p>
                            <p className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                              PIN {sess.devicePin}
                              {sess.adjustments.length > 0 && (
                                <span className="ml-2 font-sans font-medium text-[#2563EB]">
                                  · {sess.adjustments.length} adjusted
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[#374151] whitespace-nowrap">
                        {sess.departmentName}
                      </td>
                      <td className="px-3 py-3 font-mono text-[#0D1117] tabular-nums whitespace-nowrap">
                        {formatEATDate(sess.date)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#374151]">{sess.shiftName}</span>
                          {sess.isOvernightShift && <OvernightTag />}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-[#0D1117] tabular-nums whitespace-nowrap">
                        {formatEATTime(sess.clockIn)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-[#0D1117] tabular-nums whitespace-nowrap">
                        {formatEATTime(sess.clockOut)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-medium text-[#0D1117] tabular-nums whitespace-nowrap">
                        {formatDurationMinutes(sess.workedMinutes)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <AttendanceStatusBadge
                          status={sess.status}
                          lateMinutes={sess.lateMinutes}
                        />
                      </td>
                      <td
                        className="px-4 py-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedSessionId(sess.id)}
                          aria-label={`Inspect attendance record for ${sess.employeeName}`}
                          className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA]"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#6B7280]" />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={safePage}
              pageSize={pageSize}
              totalItems={filteredSessions.length}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Session Detail Drawer */}
      <Drawer
        open={Boolean(selectedSession)}
        onClose={() => setSelectedSessionId(null)}
        title={selectedSession?.employeeName ?? 'Attendance Session'}
        subtitle={
          selectedSession
            ? `${formatEATDate(selectedSession.date)} · PIN ${selectedSession.devicePin} · ${
                selectedSession.departmentName
              }`
            : undefined
        }
      >
        {selectedSession && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-4">
              <div>
                <p className="text-xs text-[#6B7280]">Derived Session Status</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <AttendanceStatusBadge
                    status={selectedSession.status}
                    lateMinutes={selectedSession.lateMinutes}
                  />
                  {selectedSession.isOvernightShift && <OvernightTag />}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#6B7280]">Total Worked</p>
                <p className="mt-0.5 font-mono text-lg font-semibold text-[#0D1117] tabular-nums">
                  {formatDurationMinutes(selectedSession.workedMinutes)}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-[#6B7280]">Assigned Shift</dt>
                <dd className="mt-0.5 font-medium text-[#0D1117]">{selectedSession.shiftName}</dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Primary Terminal</dt>
                <dd className="mt-0.5 font-medium text-[#0D1117]">{selectedSession.deviceName}</dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Effective Clock In</dt>
                <dd className="mt-0.5 font-mono font-medium text-[#0D1117] tabular-nums">
                  {formatEATTime(selectedSession.clockIn)} EAT
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Effective Clock Out</dt>
                <dd className="mt-0.5 font-mono font-medium text-[#0D1117] tabular-nums">
                  {formatEATTime(selectedSession.clockOut)} EAT
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Lateness</dt>
                <dd className="mt-0.5 font-mono text-[#0D1117] tabular-nums">
                  {selectedSession.lateMinutes > 0
                    ? `${selectedSession.lateMinutes} minutes`
                    : 'On time'}
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Employee Profile</dt>
                <dd className="mt-0.5">
                  {selectedSession.employeeId ? (
                    <Link
                      to={`/dashboard/employees/${selectedSession.employeeId}`}
                      className="font-medium text-[#2563EB] hover:underline"
                    >
                      View Employee Profile
                    </Link>
                  ) : (
                    <Link
                      to={`/dashboard/employees?tab=unmapped&pin=${selectedSession.devicePin}`}
                      className="font-medium text-[#D97706] hover:underline"
                    >
                      Map Unmapped PIN
                    </Link>
                  )}
                </dd>
              </div>
            </dl>

            {/* Immutable Raw Punches */}
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Immutable Raw Terminal Punches
                </h3>
                <span className="text-[11px] text-[#6B7280]">Read-only source log</span>
              </div>
              <div className="mt-2 divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB]">
                {selectedSession.rawPunches.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-[#6B7280]">
                    No raw terminal punches captured for this date.
                  </p>
                ) : (
                  selectedSession.rawPunches.map((rp) => {
                    const isVoided = selectedSession.adjustments.some(
                      (a) => a.correctionType === 'VOID_PUNCH' && a.targetPunchId === rp.id
                    );
                    return (
                      <div
                        key={rp.id}
                        className={`flex items-center justify-between px-4 py-2.5 text-xs ${
                          isVoided ? 'bg-gray-50 opacity-60 line-through' : ''
                        }`}
                      >
                        <div>
                          <p className="font-mono font-medium text-[#0D1117] tabular-nums">
                            {formatEATTime(rp.timestamp)} EAT
                          </p>
                          <p className="text-[11px] text-[#6B7280]">
                            {rp.verificationMethod} · Status hint code: {rp.statusCode}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-[#6B7280]">
                          {isVoided ? 'VOIDED BY ADJUSTMENT' : rp.id}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Audited Adjustments */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Audited Manual Adjustments
              </h3>
              <div className="mt-2 space-y-2">
                {selectedSession.adjustments.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#E5E7EB] px-4 py-3 text-xs text-[#6B7280]">
                    No manual adjustments applied to this attendance session.
                  </p>
                ) : (
                  selectedSession.adjustments.map((adj) => (
                    <div
                      key={adj.id}
                      className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-medium text-[#0D1117]">
                        <span>
                          {adj.correctionType === 'ADD_PUNCH'
                            ? `Added ${adj.punchType === 'CLOCK_OUT' ? 'Clock Out' : 'Clock In'} (${formatEATTime(
                                adj.adjustedTimestamp ?? null
                              )} EAT)`
                            : `Voided Raw Punch (${adj.targetPunchId})`}
                        </span>
                        <span className="font-mono text-[11px] text-[#6B7280]">
                          by {adj.createdByName}
                        </span>
                      </div>
                      <p className="mt-1 text-[#374151]">{adj.reason}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {selectedSession.employeeId && (
              <div className="border-t border-[#E5E7EB] pt-4">
                <button
                  type="button"
                  onClick={() => openCorrectionForSession(selectedSession)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#2563EB] px-4 py-2.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
                >
                  <FilePenLine className="h-3.5 w-3.5" />
                  <span>Add Audited Correction</span>
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Manual Correction Modal (Admin Only) */}
      <Modal
        open={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
        title="Manual Attendance Adjustment"
        description="Create a separate audited correction record without modifying immutable raw terminal punches."
      >
        {!corrStepConfirm ? (
          <form onSubmit={handleValidateAndProceed} className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-md border border-blue-200 bg-blue-50/60 p-3 text-xs text-[#1E3A8A]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
              <span>
                Raw biometric terminal punches remain immutable. Adjustments are logged separately with your user ID and mandatory reason.
              </span>
            </div>

            {corrError && (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
                {corrError}
              </p>
            )}

            <div>
              <label htmlFor="corr-emp" className="block text-xs font-medium text-[#0D1117]">
                Employee
              </label>
              <select
                id="corr-emp"
                value={corrEmployeeId}
                onChange={(e) => setCorrEmployeeId(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
              >
                {employees
                  .filter((e) => e.status === 'ACTIVE')
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.fullName} (PIN {e.devicePin})
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="corr-date" className="block text-xs font-medium text-[#0D1117]">
                  Session Date (EAT)
                </label>
                <input
                  id="corr-date"
                  type="date"
                  value={corrDate}
                  onChange={(e) => setCorrDate(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="corr-type" className="block text-xs font-medium text-[#0D1117]">
                  Correction Type
                </label>
                <select
                  id="corr-type"
                  value={corrType}
                  onChange={(e) => setCorrType(e.target.value as 'ADD_PUNCH' | 'VOID_PUNCH')}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="ADD_PUNCH">Add Missing Punch</option>
                  <option value="VOID_PUNCH">Void Incorrect Raw Punch</option>
                </select>
              </div>
            </div>

            {corrType === 'ADD_PUNCH' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="corr-ptype" className="block text-xs font-medium text-[#0D1117]">
                    Punch Type
                  </label>
                  <select
                    id="corr-ptype"
                    value={corrPunchType}
                    onChange={(e) => setCorrPunchType(e.target.value as 'CLOCK_IN' | 'CLOCK_OUT')}
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="CLOCK_IN">Clock In</option>
                    <option value="CLOCK_OUT">Clock Out</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="corr-time" className="block text-xs font-medium text-[#0D1117]">
                    Punch Time (EAT)
                  </label>
                  <input
                    id="corr-time"
                    type="time"
                    value={corrTime}
                    onChange={(e) => setCorrTime(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label htmlFor="corr-raw" className="block text-xs font-medium text-[#0D1117]">
                  Select Raw Punch to Void
                </label>
                <select
                  id="corr-raw"
                  value={corrTargetPunchId}
                  onChange={(e) => setCorrTargetPunchId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="">Select punch...</option>
                  {targetSessionRawPunches.map((rp) => (
                    <option key={rp.id} value={rp.id}>
                      {formatEATTime(rp.timestamp)} EAT · {rp.verificationMethod} ({rp.id})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="corr-reason" className="block text-xs font-medium text-[#0D1117]">
                Mandatory Audit Reason
              </label>
              <textarea
                id="corr-reason"
                rows={3}
                value={corrReason}
                onChange={(e) => setCorrReason(e.target.value)}
                placeholder="Explain why this attendance adjustment is required..."
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCorrectionOpen(false)}
                className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-[#374151] hover:bg-[#F7F8FA]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Review Adjustment
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-3.5 text-xs text-[#92400E]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <div>
                <p className="font-semibold text-[#0D1117]">Confirm Audited Adjustment</p>
                <p className="mt-1">
                  This action creates a permanent entry in the Audit Log and recalculates the derived attendance session. Original biometric terminal punches will remain untouched.
                </p>
              </div>
            </div>

            <dl className="space-y-2 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-3.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#6B7280]">Employee</dt>
                <dd className="font-medium text-[#0D1117]">
                  {employees.find((e) => e.id === corrEmployeeId)?.fullName}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6B7280]">Session Date</dt>
                <dd className="font-mono text-[#0D1117]">{formatEATDate(corrDate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6B7280]">Action</dt>
                <dd className="font-medium text-[#0D1117]">
                  {corrType === 'ADD_PUNCH'
                    ? `Add ${corrPunchType === 'CLOCK_OUT' ? 'Clock Out' : 'Clock In'} at ${corrTime} EAT`
                    : `Void Raw Punch (${corrTargetPunchId})`}
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Audit Reason</dt>
                <dd className="mt-1 text-[#0D1117]">{corrReason}</dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCorrStepConfirm(false)}
                className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-[#374151] hover:bg-[#F7F8FA]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirmAdjustment}
                className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Confirm & Apply
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
