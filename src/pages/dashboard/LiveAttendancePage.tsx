import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  HelpCircle,
  Pause,
  Play,
  Plus,
  Search,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { EmployeeAvatar } from '../../components/ui/EmployeeAvatar';
import { AttendanceStatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAppData } from '../../store/AppDataContext';
import {
  formatEATDate,
  formatEATTime,
  getEATDateAndMinutes,
  MOCK_TODAY_DATE,
} from '../../utils/attendanceCalculations';

type EventFilterType = 'ALL' | 'CLOCK_IN' | 'CLOCK_OUT' | 'EXCEPTIONS';

export const LiveAttendancePage: React.FC = () => {
  const {
    punches,
    employees,
    departments,
    devices,
    sessions,
    liveSimulationEnabled,
    setLiveSimulationEnabled,
    lastLiveUpdateAt,
    triggerSimulatedPunch,
  } = useAppData();

  const [eventFilter, setEventFilter] = useState<EventFilterType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<string>(MOCK_TODAY_DATE);
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [deviceFilter, setDeviceFilter] = useState<string>('ALL');

  // Controlled simulation timer cleaned up on unmount
  useEffect(() => {
    if (!liveSimulationEnabled) return;
    const interval = window.setInterval(() => {
      triggerSimulatedPunch();
    }, 9000);
    return () => window.clearInterval(interval);
  }, [liveSimulationEnabled, triggerSimulatedPunch]);

  const empByPin = useMemo(() => new Map(employees.map((e) => [e.devicePin, e])), [employees]);
  const deptById = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const deviceById = useMemo(() => new Map(devices.map((d) => [d.id, d])), [devices]);

  const enrichedEvents = useMemo(() => {
    return [...punches]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .map((punch) => {
        const emp = empByPin.get(punch.devicePin) ?? null;
        const dept = emp ? deptById.get(emp.departmentId) ?? null : null;
        const device = deviceById.get(punch.deviceId) ?? null;
        const punchEat = getEATDateAndMinutes(punch.timestamp);

        const matchingSession = sessions.find(
          (s) => s.devicePin === punch.devicePin && s.rawPunches.some((rp) => rp.id === punch.id)
        );

        const isClockOut = punch.statusCode === 1;
        const isLate = (matchingSession?.lateMinutes ?? 0) > 0 && !isClockOut;
        const isUnmapped = !emp;

        return {
          punch,
          employee: emp,
          employeeName: emp?.fullName ?? `Unmapped PIN (${punch.devicePin})`,
          departmentId: dept?.id ?? null,
          departmentName: dept?.name ?? 'Unassigned',
          deviceName: device?.name ?? 'Biometric Terminal',
          dateStr: punchEat.dateStr,
          timeStr: punchEat.timeStr,
          isClockOut,
          isLate,
          isUnmapped,
          sessionStatus: matchingSession?.status ?? (isUnmapped ? 'UNMAPPED' : 'ON_DUTY'),
          lateMinutes: matchingSession?.lateMinutes ?? 0,
          interpretation: isUnmapped
            ? 'Unmapped PIN — employee association required'
            : isClockOut
            ? 'Shift clock-out recorded'
            : isLate
            ? `Late arrival (+${matchingSession?.lateMinutes ?? 0}m past grace window)`
            : 'Punctual shift clock-in',
        };
      });
  }, [punches, empByPin, deptById, deviceById, sessions]);

  const summary = useMemo(() => {
    const dayEvents = enrichedEvents.filter((e) => e.dateStr === dateFilter);
    return {
      total: dayEvents.length,
      clockIns: dayEvents.filter((e) => !e.isClockOut).length,
      clockOuts: dayEvents.filter((e) => e.isClockOut).length,
      unmapped: dayEvents.filter((e) => e.isUnmapped).length,
    };
  }, [enrichedEvents, dateFilter]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedEvents
      .filter((e) => {
        if (dateFilter && e.dateStr !== dateFilter) return false;
        if (departmentFilter !== 'ALL' && e.departmentId !== departmentFilter) return false;
        if (deviceFilter !== 'ALL' && e.punch.deviceId !== deviceFilter) return false;
        if (eventFilter === 'CLOCK_IN' && e.isClockOut) return false;
        if (eventFilter === 'CLOCK_OUT' && !e.isClockOut) return false;
        if (eventFilter === 'EXCEPTIONS' && !e.isLate && !e.isUnmapped) return false;
        if (q) {
          return (
            e.employeeName.toLowerCase().includes(q) ||
            e.punch.devicePin.toLowerCase().includes(q) ||
            e.departmentName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .slice(0, 60);
  }, [
    enrichedEvents,
    dateFilter,
    departmentFilter,
    deviceFilter,
    eventFilter,
    searchQuery,
  ]);

  return (
    <div>
      <PageHeader
        title="Live Attendance"
        description="Monitor incoming biometric terminal punches as they arrive (simulated demonstration feed)."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Live Attendance' }]}
        meta={
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0D1117]">
              <span
                className={`h-2 w-2 rounded-full ${
                  liveSimulationEnabled ? 'bg-[#16A34A] animate-pulse' : 'bg-[#9CA3AF]'
                }`}
              />
              <span>
                {liveSimulationEnabled ? 'Simulated Stream Active' : 'Simulated Stream Paused'}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Last event received: {formatEATTime(lastLiveUpdateAt)} EAT
            </span>
          </div>
        }
        secondaryActions={
          <button
            type="button"
            onClick={() => triggerSimulatedPunch()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>Simulate Punch</span>
          </button>
        }
        primaryAction={
          <button
            type="button"
            onClick={() => setLiveSimulationEnabled(!liveSimulationEnabled)}
            className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap ${
              liveSimulationEnabled
                ? 'bg-[#0D1117] hover:bg-slate-800'
                : 'bg-[#2563EB] hover:bg-blue-700'
            }`}
          >
            {liveSimulationEnabled ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause Feed</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Resume Feed</span>
              </>
            )}
          </button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Events on Selected Date"
          value={summary.total}
          subtext={formatEATDate(dateFilter)}
          icon={Activity}
          tone="blue"
        />
        <StatCard
          label="Clock-Ins"
          value={summary.clockIns}
          subtext="Arrival punches recorded"
          icon={ArrowDownLeft}
          tone="success"
        />
        <StatCard
          label="Clock-Outs"
          value={summary.clockOuts}
          subtext="Departure punches recorded"
          icon={ArrowUpRight}
          tone="neutral"
        />
        <StatCard
          label="Unmapped PINs"
          value={summary.unmapped}
          subtext="Requires employee assignment"
          icon={HelpCircle}
          tone="warning"
        />
      </div>

      {/* Filters & Segmented Tabs */}
      <div className="mt-6 rounded-lg border border-[#E5E7EB] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 rounded-md bg-[#F7F8FA] p-1 w-full lg:w-auto">
            {(
              [
                { id: 'ALL', label: 'All Events' },
                { id: 'CLOCK_IN', label: 'Clock In' },
                { id: 'CLOCK_OUT', label: 'Clock Out' },
                { id: 'EXCEPTIONS', label: 'Exceptions' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEventFilter(tab.id)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  eventFilter === tab.id
                    ? 'bg-white text-[#0D1117] shadow-sm'
                    : 'text-[#6B7280] hover:text-[#0D1117]'
                }`}
              >
                {tab.label}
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
                placeholder="Search name or PIN..."
                aria-label="Search live events"
                className="w-full rounded-md border border-[#E5E7EB] bg-white py-2 sm:py-1.5 pl-8 pr-3 text-xs text-[#0D1117] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by date"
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

            <select
              value={deviceFilter}
              onChange={(e) => setDeviceFilter(e.target.value)}
              aria-label="Filter by device"
              className="w-full sm:w-auto rounded-md border border-[#E5E7EB] bg-white px-2.5 py-2 sm:py-1.5 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="ALL">All Terminals</option>
              {devices.map((dev) => (
                <option key={dev.id} value={dev.id}>
                  {dev.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Event Stream List */}
        {filteredEvents.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Activity}
              title="No matching punch events"
              description="Try adjusting your date, event type, department, or search query."
              actionLabel="Reset Filters"
              onAction={() => {
                setEventFilter('ALL');
                setSearchQuery('');
                setDateFilter(MOCK_TODAY_DATE);
                setDepartmentFilter('ALL');
                setDeviceFilter('ALL');
              }}
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            <AnimatePresence initial={false}>
              {filteredEvents.map((ev) => (
                <motion.div
                  key={ev.punch.id}
                  initial={ev.punch.isSimulated ? { opacity: 0, y: -10, backgroundColor: '#EFF6FF' } : false}
                  animate={{ opacity: 1, y: 0, backgroundColor: '#FFFFFF' }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 hover:bg-[#F7F8FA] transition-colors"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <EmployeeAvatar name={ev.employeeName} unmapped={ev.isUnmapped} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {ev.employee ? (
                          <Link
                            to={`/dashboard/employees/${ev.employee.id}`}
                            className="text-sm font-medium text-[#0D1117] hover:text-[#2563EB] transition-colors"
                          >
                            {ev.employeeName}
                          </Link>
                        ) : (
                          <span className="text-sm font-medium text-[#D97706]">
                            {ev.employeeName}
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                          PIN {ev.punch.devicePin}
                        </span>
                        <span className="text-xs text-[#6B7280]">
                          <span aria-hidden="true">·</span> {ev.departmentName}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        {ev.interpretation} <span aria-hidden="true">·</span> {ev.deviceName}{' '}
                        <span aria-hidden="true">·</span> {ev.punch.verificationMethod}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-11 sm:pl-0">
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-xs font-medium text-[#0D1117] tabular-nums">
                        {ev.timeStr} EAT
                      </p>
                      <p className="text-[11px] text-[#6B7280]">{formatEATDate(ev.dateStr)}</p>
                    </div>
                    {ev.isUnmapped ? (
                      <Link
                        to={`/dashboard/employees?tab=unmapped&pin=${ev.punch.devicePin}`}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-[#D97706] hover:bg-amber-100 transition-colors whitespace-nowrap"
                      >
                        <AlertCircle className="h-3.5 w-3.5" />
                        <span>Map PIN</span>
                      </Link>
                    ) : (
                      <AttendanceStatusBadge
                        status={ev.isClockOut ? 'PRESENT' : ev.sessionStatus}
                        lateMinutes={ev.isClockOut ? 0 : ev.lateMinutes}
                      />
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};
