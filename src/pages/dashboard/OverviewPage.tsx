import React, { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Clock,
  Cpu,
  HelpCircle,
  LogIn,
  Moon,
  Radio,
  Sun,
  UserCheck,
  UserX,
  WifiOff,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatePresence, motion } from 'motion/react';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { EmployeeAvatar } from '../../components/ui/EmployeeAvatar';
import { AttendanceStatusBadge, DeviceStatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAppData } from '../../store/AppDataContext';
import {
  calculateShiftDurationMinutes,
  computeShiftOverlapWindows,
  formatDurationMinutes,
  formatEATDate,
  formatEATTime,
  MOCK_TODAY_DATE,
} from '../../utils/attendanceCalculations';

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    employees,
    devices,
    punches,
    sessions,
    shifts,
    settings,
    unmappedPins,
    overviewMetrics,
    liveSimulationEnabled,
    lastLiveUpdateAt,
    triggerSimulatedPunch,
  } = useAppData();

  // Gentle simulated incoming punch every 18s while on Overview if enabled
  useEffect(() => {
    if (!liveSimulationEnabled) return;
    const timer = window.setInterval(() => {
      triggerSimulatedPunch();
    }, 18000);
    return () => window.clearInterval(timer);
  }, [liveSimulationEnabled, triggerSimulatedPunch]);

  const empByPin = useMemo(
    () => new Map(employees.map((e) => [e.devicePin, e])),
    [employees]
  );
  const shiftById = useMemo(
    () => new Map(shifts.map((s) => [s.id, s])),
    [shifts]
  );
  const deptNameById = useMemo(
    () =>
      new Map(
        overviewMetrics.departmentSummaries.map((d) => [d.department.id, d.department.name])
      ),
    [overviewMetrics.departmentSummaries]
  );

  const shiftCoverage = useMemo(() => computeShiftOverlapWindows(shifts), [shifts]);

  const shiftCards = useMemo(() => {
    const activeEmployees = employees.filter((e) => e.status === 'ACTIVE');
    return shifts.map((shift) => {
      const assigned = activeEmployees.filter((e) => e.shiftId === shift.id).length;
      const onDuty = sessions.filter(
        (s) =>
          !s.hasUnmappedPin &&
          s.shiftId === shift.id &&
          s.clockIn &&
          !s.clockOut &&
          s.status !== 'MISSING_CLOCK_OUT'
      ).length;
      return {
        shift,
        assigned,
        onDuty,
        duration: calculateShiftDurationMinutes(shift.startTime, shift.endTime),
      };
    });
  }, [shifts, employees, sessions]);

  // Recent live punch events for today (descending)
  const recentFeedEvents = useMemo(() => {
    const todayPunches = punches
      .filter((p) => p.timestamp.startsWith(MOCK_TODAY_DATE))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return todayPunches
      .slice(0, 7)
      .map((punch) => {
        const emp = empByPin.get(punch.devicePin);
        const shift = emp?.shiftId ? shiftById.get(emp.shiftId) : null;
        const session = sessions.find(
          (s) => s.devicePin === punch.devicePin && s.rawPunches.some((rp) => rp.id === punch.id)
        );
        const isClockOut = punch.statusCode === 1;
        return {
          punch,
          employeeName: emp?.fullName ?? `Unmapped PIN (${punch.devicePin})`,
          departmentName: emp
            ? deptNameById.get(emp.departmentId) ?? session?.departmentName ?? 'Department'
            : 'Unassigned',
          eventType: isClockOut ? 'Clock Out' : 'Clock In',
          status: session?.status ?? (emp ? 'ON_DUTY' : 'UNMAPPED'),
          lateMinutes: isClockOut ? 0 : session?.lateMinutes ?? 0,
          shiftName: shift?.name ?? 'Unassigned',
          unmapped: !emp,
        };
      });
  }, [punches, empByPin, shiftById, sessions, deptNameById]);

  // Attendance breakdown chart data
  const breakdownData = useMemo(
    () => [
      {
        name: 'Present / On Duty',
        value: Math.max(0, overviewMetrics.clockedInToday - overviewMetrics.lateArrivalsToday),
        color: '#16A34A',
      },
      { name: 'Late', value: overviewMetrics.lateArrivalsToday, color: '#D97706' },
      { name: 'Absent', value: overviewMetrics.absentToday, color: '#9CA3AF' },
      { name: 'Missing Clock Out', value: overviewMetrics.missingClockOutCount, color: '#DC2626' },
    ],
    [overviewMetrics]
  );

  const deptChartData = useMemo(
    () =>
      overviewMetrics.departmentSummaries.map((item) => ({
        name: item.department.code,
        fullName: item.department.name,
        OnTime: Math.max(0, item.clockedIn - item.late),
        Late: item.late,
        Absent: item.absent,
      })),
    [overviewMetrics.departmentSummaries]
  );

  // Actionable exceptions list
  const exceptionsList = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      severity: 'warning' | 'error';
      actionLabel: string;
      to: string;
    }> = [];

    for (const pin of unmappedPins.slice(0, 2)) {
      items.push({
        id: `ex-pin-${pin.devicePin}`,
        title: `Unmapped PIN ${pin.devicePin}`,
        subtitle: `${pin.punchCount} punch(es) recorded · Last at ${formatEATTime(pin.lastPunchAt)} EAT`,
        severity: 'warning',
        actionLabel: 'Map Employee',
        to: `/dashboard/employees?tab=unmapped&pin=${pin.devicePin}`,
      });
    }

    const missingSessions = sessions
      .filter((s) => s.status === 'MISSING_CLOCK_OUT')
      .slice(0, 2);

    for (const s of missingSessions) {
      items.push({
        id: `ex-miss-${s.id}`,
        title: `${s.employeeName} · Missing Clock Out`,
        subtitle: `${formatEATDate(s.date)} · ${s.departmentName} (${s.shiftName})`,
        severity: 'error',
        actionLabel: 'Review',
        to: `/dashboard/attendance?status=MISSING_CLOCK_OUT`,
      });
    }

    const lateToday = sessions
      .filter((s) => s.date === MOCK_TODAY_DATE && s.lateMinutes > 0)
      .slice(0, 2);

    for (const s of lateToday) {
      items.push({
        id: `ex-late-${s.id}`,
        title: `${s.employeeName} · Late (+${s.lateMinutes}m)`,
        subtitle: `${s.departmentName} · Punched in at ${formatEATTime(s.clockIn)} EAT`,
        severity: 'warning',
        actionLabel: 'Inspect',
        to: `/dashboard/attendance?status=LATE`,
      });
    }

    return items.slice(0, 5);
  }, [unmappedPins, sessions]);

  const primaryDevice = devices[0];
  const offlineDevice = devices.find((d) => d.status === 'OFFLINE');

  return (
    <div>
      <PageHeader
        title="Good morning, Administrator"
        description={`Workforce attendance summary for ${settings.organisationName}.`}
        meta={
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6B7280]">
            <span className="font-medium text-[#0D1117]">Thursday, 03 December 2026</span>
            <span aria-hidden="true">·</span>
            <span>East Africa Time (UTC+3)</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Last update: {formatEATTime(lastLiveUpdateAt)} EAT
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#16A34A] font-medium">
              <Radio className="h-3 w-3" aria-hidden="true" />
              <span>Demo Feed {liveSimulationEnabled ? 'Active' : 'Paused'}</span>
            </span>
          </div>
        }
        primaryAction={
          <Link
            to="/dashboard/live"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <span>Open Live Feed</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
        secondaryActions={
          <Link
            to="/dashboard/attendance"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap"
          >
            <span>Attendance Records</span>
          </Link>
        }
      />

      {/* 4 KPI Cards */}
      <section aria-label="Attendance key metrics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="On Duty Now"
          value={overviewMetrics.onDutyNow}
          subtext="Currently clocked in without shift exit"
          icon={UserCheck}
          tone="blue"
          onClick={() => navigate('/dashboard/attendance?status=ON_DUTY')}
        />
        <StatCard
          label="Clocked In Today"
          value={overviewMetrics.clockedInToday}
          subtext={`Of ${overviewMetrics.activeEmployeeCount} active scheduled staff`}
          icon={LogIn}
          tone="success"
          onClick={() => navigate(`/dashboard/attendance?date=${MOCK_TODAY_DATE}`)}
        />
        <StatCard
          label="Late Arrivals"
          value={overviewMetrics.lateArrivalsToday}
          subtext="Exceeded assigned shift grace window"
          icon={Clock}
          tone="warning"
          onClick={() => navigate('/dashboard/attendance?status=LATE')}
        />
        <StatCard
          label="Missing Clock Out"
          value={overviewMetrics.missingClockOutCount}
          subtext="Incomplete sessions awaiting review"
          icon={UserX}
          tone="danger"
          onClick={() => navigate('/dashboard/attendance?status=MISSING_CLOCK_OUT')}
        />
      </section>

      {/* 24-Hour Hotel Shift Coverage Strip */}
      <section className="mt-6 rounded-lg border border-[#E5E7EB] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#0D1117]">
              24-Hour Hotel Shift Operations
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              {shiftCoverage.is24HourCovered
                ? 'Continuous 24-hour coverage active with overlapping shift handovers.'
                : `${shiftCoverage.coveragePercentage}% daily coverage across active shift templates.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {shiftCoverage.overlapWindows.map((ov, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-medium text-[#92400E]"
              >
                <ArrowLeftRight className="h-3 w-3 text-[#D97706]" />
                <span>
                  Overlap {ov.startTime}–{ov.endTime}
                </span>
              </span>
            ))}
            <Link
              to="/dashboard/shifts"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-blue-700 whitespace-nowrap"
            >
              <span>Adjust shift times</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {shiftCards.map(({ shift, assigned, onDuty, duration }) => (
            <div
              key={shift.id}
              className="flex items-center justify-between gap-3 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-4 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E5E7EB] bg-white">
                  {shift.isOvernight ? (
                    <Moon className="h-4 w-4 text-[#2563EB]" />
                  ) : (
                    <Sun className="h-4 w-4 text-[#D97706]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs font-semibold text-[#0D1117]">{shift.name}</p>
                    <span className="font-mono text-[11px] text-[#374151] tabular-nums">
                      {shift.startTime}–{shift.endTime} EAT
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#6B7280] tabular-nums">
                    {formatDurationMinutes(duration)} · Grace {shift.graceMinutes}m · {assigned} assigned
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono text-sm font-semibold text-[#2563EB] tabular-nums">
                  {onDuty}
                </p>
                <p className="text-[11px] text-[#6B7280]">On Duty</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main Operational Workspace Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live Attendance Feed (7 cols) */}
        <section className="lg:col-span-7 flex flex-col rounded-lg border border-[#E5E7EB] bg-white">
          <div className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] px-5 py-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[#0D1117]">Live Attendance</h2>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#16A34A]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full bg-[#16A34A] ${
                      liveSimulationEnabled ? 'animate-pulse' : ''
                    }`}
                  />
                  <span>Simulated</span>
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                Recent biometric terminal punches (demo stream)
              </p>
            </div>
            <Link
              to="/dashboard/live"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-blue-700 whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-[#E5E7EB]">
            {recentFeedEvents.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Clock}
                  title="No punches recorded yet today"
                  description="Incoming biometric punches will appear here automatically."
                />
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {recentFeedEvents.map((ev) => (
                  <motion.div
                    key={ev.punch.id}
                    initial={ev.punch.isSimulated ? { opacity: 0, y: -8, backgroundColor: '#EFF6FF' } : false}
                    animate={{ opacity: 1, y: 0, backgroundColor: '#FFFFFF' }}
                    transition={{ duration: 0.35 }}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 hover:bg-[#F7F8FA] transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <EmployeeAvatar name={ev.employeeName} unmapped={ev.unmapped} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#0D1117]">
                          {ev.employeeName}
                        </p>
                        <p className="truncate text-xs text-[#6B7280]">
                          {ev.departmentName} <span aria-hidden="true">·</span> {ev.eventType}{' '}
                          <span aria-hidden="true">·</span> {ev.punch.verificationMethod}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pl-11 sm:justify-end sm:pl-0 gap-3 shrink-0">
                      <span className="font-mono text-xs text-[#0D1117] tabular-nums">
                        {formatEATTime(ev.punch.timestamp)}
                      </span>
                      <AttendanceStatusBadge status={ev.status} lateMinutes={ev.lateMinutes} />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </section>

        {/* Right Column: Terminal Health + Exceptions (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Device Health Card */}
          <section className="rounded-lg border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#F7F8FA] text-[#0D1117]">
                  <Cpu className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#0D1117]">
                    {primaryDevice?.name ?? 'Main Hotel Terminal'}
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    {primaryDevice?.model} · {primaryDevice?.location}
                  </p>
                </div>
              </div>
              {primaryDevice && <DeviceStatusBadge status={primaryDevice.status} />}
            </div>

            {primaryDevice && (
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[#E5E7EB] pt-4 text-xs">
                <div>
                  <dt className="text-[#6B7280]">Serial Number</dt>
                  <dd className="mt-0.5 font-mono font-medium text-[#0D1117] tabular-nums">
                    {primaryDevice.serialNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6B7280]">Last Seen</dt>
                  <dd className="mt-0.5 font-mono text-[#0D1117] tabular-nums">
                    {formatEATTime(primaryDevice.lastSeen)} EAT
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6B7280]">Last Punch Received</dt>
                  <dd className="mt-0.5 font-mono text-[#0D1117] tabular-nums">
                    {formatEATTime(primaryDevice.lastPunchAt)} EAT
                  </dd>
                </div>
                <div className="flex items-end justify-start">
                  <Link
                    to={`/dashboard/devices/${primaryDevice.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-blue-700"
                  >
                    <span>View Device</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </dl>
            )}

            {offlineDevice && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50/70 px-3 py-2 text-xs">
                <div className="flex items-center gap-2 min-w-0 text-[#DC2626]">
                  <WifiOff className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate font-medium">
                    {offlineDevice.name} offline since {formatEATTime(offlineDevice.lastSeen)} EAT
                  </span>
                </div>
                <Link
                  to={`/dashboard/devices/${offlineDevice.id}`}
                  className="shrink-0 font-medium text-[#DC2626] underline underline-offset-2"
                >
                  Inspect
                </Link>
              </div>
            )}
          </section>

          {/* Exceptions Panel */}
          <section className="flex-1 rounded-lg border border-[#E5E7EB] bg-white">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-[#0D1117]">Attendance Exceptions</h2>
                <p className="text-xs text-[#6B7280]">Items requiring supervisor attention</p>
              </div>
              <span className="font-mono text-xs font-medium text-[#6B7280] tabular-nums">
                {exceptionsList.length} active
              </span>
            </div>
            <div className="divide-y divide-[#E5E7EB]">
              {exceptionsList.length === 0 ? (
                <div className="px-5 py-8 text-center text-xs text-[#6B7280]">
                  No active attendance exceptions or unmapped PINs.
                </div>
              ) : (
                exceptionsList.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      {ex.severity === 'error' ? (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                      ) : (
                        <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#0D1117]">{ex.title}</p>
                        <p className="text-[11px] text-[#6B7280]">{ex.subtitle}</p>
                      </div>
                    </div>
                    <Link
                      to={ex.to}
                      className="self-start sm:self-auto ml-6 sm:ml-0 shrink-0 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap"
                    >
                      {ex.actionLabel}
                    </Link>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Charts Row: Attendance Breakdown + Department Comparison */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-5 rounded-lg border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#0D1117]">Attendance Breakdown</h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Distribution across active scheduled employees & exceptions
          </p>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdownData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={2}
                  >
                    {breakdownData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E7EB',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2.5">
              {breakdownData.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-[#374151]">{item.name}</span>
                  </div>
                  <span className="font-mono font-semibold text-[#0D1117] tabular-nums">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 rounded-lg border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#0D1117]">Department Attendance Comparison</h2>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                Today&apos;s punctual, late, and unrecorded staff by hotel department
              </p>
            </div>
          </div>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#6B7280', fontSize: 11 }}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#6B7280', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="OnTime" name="On Time" stackId="a" fill="#2563EB" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Late" name="Late" stackId="a" fill="#D97706" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Absent" name="Not Clocked In" stackId="a" fill="#E5E7EB" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Compact Department Summary */}
      <section className="mt-6 rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#0D1117]">Department Summary</h2>
          <Link
            to="/dashboard/departments"
            className="text-xs font-medium text-[#2563EB] hover:text-blue-700"
          >
            Manage Departments
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[#6B7280]">
              <tr>
                <th className="px-5 py-2.5 font-medium">Department</th>
                <th className="px-4 py-2.5 font-medium text-right">Active Staff</th>
                <th className="px-4 py-2.5 font-medium text-right">Clocked In</th>
                <th className="px-4 py-2.5 font-medium text-right">On Duty</th>
                <th className="px-4 py-2.5 font-medium text-right">Late</th>
                <th className="px-5 py-2.5 font-medium text-right">Attendance Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {overviewMetrics.departmentSummaries.map((row) => (
                <tr key={row.department.id} className="hover:bg-[#F7F8FA] transition-colors">
                  <td className="px-5 py-3 font-medium text-[#0D1117]">
                    {row.department.name}
                    <span className="ml-2 font-mono text-[11px] text-[#6B7280]">
                      {row.department.code}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#374151]">
                    {row.totalActiveEmployees}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0D1117] font-medium">
                    {row.clockedIn}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#2563EB]">
                    {row.onDuty}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#D97706]">
                    {row.late}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-[#0D1117]">
                    {row.attendanceRate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
