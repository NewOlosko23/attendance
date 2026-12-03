import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FileSpreadsheet,
  Search,
  Users,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { EmployeeAvatar } from '../../components/ui/EmployeeAvatar';
import { AttendanceStatusBadge, OvernightTag } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import { mockAttendanceService } from '../../services/mockAttendanceService';
import {
  addDaysToDateStr,
  downloadCSV,
  formatDurationMinutes,
  formatEATDate,
  formatEATTime,
  formatHoursDecimal,
  generateCSV,
  getEATDateAndMinutes,
  MOCK_TODAY_DATE,
} from '../../utils/attendanceCalculations';

type PeriodView = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export const TimesheetsPage: React.FC = () => {
  const { showToast } = useToast();
  const {
    employees,
    sessions,
    departments,
    shifts,
  } = useAppData();

  const [periodView, setPeriodView] = useState<PeriodView>('WEEKLY');
  const [anchorDate, setAnchorDate] = useState<string>(MOCK_TODAY_DATE);
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedEmployeeIds, setExpandedEmployeeIds] = useState<Set<string>>(
    () => new Set(['emp-30']) // Pre-expand Night Shift employee Daniel Kiprop to highlight overnight handling
  );

  const periodDates = useMemo(() => {
    const count = periodView === 'DAILY' ? 1 : periodView === 'WEEKLY' ? 7 : 14;
    const dates: string[] = [];
    for (let i = count - 1; i >= 0; i--) {
      dates.push(addDaysToDateStr(anchorDate, -i));
    }
    return dates;
  }, [periodView, anchorDate]);

  const timesheetRows = useMemo(() => {
    const raw = mockAttendanceService.getTimesheets(
      employees,
      sessions,
      departments,
      shifts,
      periodDates
    );

    const q = searchQuery.trim().toLowerCase();
    return raw.filter((row) => {
      if (departmentFilter !== 'ALL' && row.employee.departmentId !== departmentFilter) {
        return false;
      }
      if (q) {
        return (
          row.employee.fullName.toLowerCase().includes(q) ||
          row.employee.devicePin.includes(q) ||
          row.departmentName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [
    employees,
    sessions,
    departments,
    shifts,
    periodDates,
    departmentFilter,
    searchQuery,
  ]);

  const summary = useMemo(() => {
    const totalMinutes = timesheetRows.reduce((acc, r) => acc + r.totalMinutes, 0);
    const withRecords = timesheetRows.filter((r) => r.daysAttended > 0).length;
    const avgMinutes = withRecords > 0 ? Math.round(totalMinutes / withRecords) : 0;
    const exceptions = timesheetRows.reduce((acc, r) => acc + r.exceptionsCount, 0);
    return {
      totalHours: formatHoursDecimal(totalMinutes),
      withRecords,
      avgHours: formatHoursDecimal(avgMinutes),
      exceptions,
    };
  }, [timesheetRows]);

  const toggleExpand = (employeeId: string) => {
    setExpandedEmployeeIds((prev) => {
      const next = new Set(prev);
      if (next.has(employeeId)) next.delete(employeeId);
      else next.add(employeeId);
      return next;
    });
  };

  const handleExportCSV = () => {
    const headers = [
      'Employee',
      'PIN',
      'Department',
      'Assigned Shift',
      'Days Attended',
      'Total Hours',
      'Late Arrivals',
      'Absences',
      'Exceptions',
    ];
    const rows = timesheetRows.map((r) => [
      r.employee.fullName,
      r.employee.devicePin,
      r.departmentName,
      r.shiftName,
      r.daysAttended,
      formatDurationMinutes(r.totalMinutes),
      r.lateArrivals,
      r.absences,
      r.exceptionsCount,
    ]);
    const csv = generateCSV(headers, rows);
    downloadCSV(
      `employee-timesheets-${periodView.toLowerCase()}-${periodDates[0]}-to-${
        periodDates[periodDates.length - 1]
      }.csv`,
      csv
    );
    showToast('Timesheets CSV exported', {
      description: `Downloaded ${timesheetRows.length} employee summary rows.`,
    });
  };

  return (
    <div>
      <PageHeader
        title="Timesheets"
        description="Review employee working hours, overnight continuous sessions, and period attendance summaries."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Timesheets' }]}
        meta={
          <p className="text-xs text-[#6B7280] tabular-nums">
            Period: {formatEATDate(periodDates[0])} –{' '}
            {formatEATDate(periodDates[periodDates.length - 1])} ({periodDates.length} day
            {periodDates.length === 1 ? '' : 's'})
          </p>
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

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Total Hours Worked"
          value={summary.totalHours}
          subtext="Across filtered period sessions"
          icon={Clock}
          tone="blue"
        />
        <StatCard
          label="Employees with Records"
          value={summary.withRecords}
          subtext={`Out of ${timesheetRows.length} active staff`}
          icon={Users}
          tone="success"
        />
        <StatCard
          label="Average Working Hours"
          value={summary.avgHours}
          subtext="Per attended employee in period"
          icon={FileSpreadsheet}
          tone="neutral"
        />
        <StatCard
          label="Attendance Exceptions"
          value={summary.exceptions}
          subtext="Late arrivals & missing clock-outs"
          icon={AlertCircle}
          tone="warning"
        />
      </div>

      {/* Controls & Timesheet Table */}
      <div className="mt-6 rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-full sm:w-auto flex-wrap items-center gap-1 rounded-md bg-[#F7F8FA] p-1 self-start">
            {(['DAILY', 'WEEKLY', 'MONTHLY'] as const).map((view) => (
              <button
                key={view}
                type="button"
                onClick={() => setPeriodView(view)}
                className={`flex-1 sm:flex-none rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  periodView === view
                    ? 'bg-white text-[#0D1117] shadow-sm'
                    : 'text-[#6B7280] hover:text-[#0D1117]'
                }`}
              >
                {view === 'DAILY' ? 'Daily' : view === 'WEEKLY' ? 'Weekly (7d)' : 'Bi-Weekly / Monthly'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center w-full lg:w-auto">
            <div className="relative w-full sm:w-52">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search employee..."
                aria-label="Search timesheets"
                className="w-full rounded-md border border-[#E5E7EB] bg-white py-2 sm:py-1.5 pl-8 pr-3 text-xs text-[#0D1117] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <input
              type="date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
              aria-label="Period end date"
              className="w-full sm:w-auto rounded-md border border-[#E5E7EB] bg-white px-2.5 py-2 sm:py-1.5 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
            />

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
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
          </div>
        </div>

        {timesheetRows.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={FileSpreadsheet}
              title="No timesheet data available"
              description="Adjust your department filter or search query to inspect employee hours."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[#6B7280]">
                <tr>
                  <th className="w-8 px-3 py-3" aria-label="Expand row" />
                  <th className="px-3 py-3 font-medium">Employee</th>
                  <th className="px-3 py-3 font-medium">Department</th>
                  <th className="px-3 py-3 font-medium">Assigned Shift</th>
                  <th className="px-3 py-3 font-medium text-right">Days Attended</th>
                  <th className="px-3 py-3 font-medium text-right">Total Hours</th>
                  <th className="px-3 py-3 font-medium text-right">Late Arrivals</th>
                  <th className="px-3 py-3 font-medium text-right">Absences</th>
                  <th className="px-4 py-3 font-medium text-right">Exceptions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {timesheetRows.map((row) => {
                  const isExpanded = expandedEmployeeIds.has(row.employee.id);
                  const isNight = row.shiftName.toLowerCase().includes('night');
                  return (
                    <React.Fragment key={row.employee.id}>
                      <tr
                        onClick={() => toggleExpand(row.employee.id)}
                        className="cursor-pointer hover:bg-[#F7F8FA] transition-colors"
                      >
                        <td className="px-3 py-3 text-[#6B7280]">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`Toggle daily breakdown for ${row.employee.fullName}`}
                            className="rounded p-0.5 hover:bg-gray-200/60"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4 text-[#0D1117]" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <EmployeeAvatar name={row.employee.fullName} size="sm" />
                            <div>
                              <p className="font-medium text-[#0D1117]">
                                {row.employee.fullName}
                              </p>
                              <p className="font-mono text-[11px] text-[#6B7280]">
                                PIN {row.employee.devicePin}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-[#374151] whitespace-nowrap">
                          {row.departmentName}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[#374151]">{row.shiftName}</span>
                            {isNight && <OvernightTag />}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[#0D1117]">
                          {row.daysAttended}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-[#0D1117]">
                          {formatDurationMinutes(row.totalMinutes)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[#D97706]">
                          {row.lateArrivals}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[#6B7280]">
                          {row.absences}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#DC2626]">
                          {row.exceptionsCount}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#F7F8FA]">
                          <td colSpan={9} className="px-3 py-3 sm:px-6 sm:py-4">
                            <div className="rounded-md border border-[#E5E7EB] bg-white overflow-hidden">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-2.5 bg-[#F7F8FA]">
                                <span className="text-xs font-semibold text-[#0D1117]">
                                  Daily Sessions · {row.employee.fullName}
                                </span>
                                {isNight && (
                                  <span className="text-[11px] text-[#2563EB] font-medium">
                                    Overnight sessions paired continuously across midnight
                                  </span>
                                )}
                              </div>
                              {row.sessions.length === 0 ? (
                                <p className="px-4 py-4 text-xs text-[#6B7280]">
                                  No attendance sessions recorded in this date window.
                                </p>
                              ) : (
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-xs">
                                  <thead className="border-b border-[#E5E7EB] text-[#6B7280]">
                                    <tr>
                                      <th className="px-4 py-2 font-medium">Shift Date</th>
                                      <th className="px-4 py-2 font-medium">Clock In</th>
                                      <th className="px-4 py-2 font-medium">Clock Out</th>
                                      <th className="px-4 py-2 font-medium text-right">Duration</th>
                                      <th className="px-4 py-2 font-medium">Exceptions / Notes</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#E5E7EB]">
                                    {row.sessions.map((sess) => {
                                      const outCrossesDay =
                                        sess.clockOut &&
                                        getEATDateAndMinutes(sess.clockOut).dateStr !== sess.date;
                                      return (
                                        <tr key={sess.id}>
                                          <td className="px-4 py-2 font-mono text-[#0D1117] tabular-nums">
                                            {formatEATDate(sess.date)}
                                          </td>
                                          <td className="px-4 py-2 font-mono text-[#0D1117] tabular-nums">
                                            {formatEATTime(sess.clockIn)} EAT
                                          </td>
                                          <td className="px-4 py-2 font-mono text-[#0D1117] tabular-nums">
                                            {sess.clockOut ? (
                                              <>
                                                {formatEATTime(sess.clockOut)} EAT
                                                {outCrossesDay && (
                                                  <span className="ml-1.5 text-[10px] font-medium text-[#2563EB]">
                                                    (+1d)
                                                  </span>
                                                )}
                                              </>
                                            ) : (
                                              '—'
                                            )}
                                          </td>
                                          <td className="px-4 py-2 text-right font-mono font-medium text-[#0D1117] tabular-nums">
                                            {formatDurationMinutes(sess.workedMinutes)}
                                          </td>
                                          <td className="px-4 py-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                              <AttendanceStatusBadge
                                                status={sess.status}
                                                lateMinutes={sess.lateMinutes}
                                              />
                                              {sess.notes[0] && (
                                                <span className="text-[11px] text-[#6B7280]">
                                                  {sess.notes[0]}
                                                </span>
                                              )}
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
