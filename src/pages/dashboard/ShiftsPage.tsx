import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  Moon,
  Plus,
  Sun,
  UserCheck,
  Users,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { OvernightTag } from '../../components/ui/StatusBadge';
import { Drawer } from '../../components/ui/Drawer';
import { Modal } from '../../components/ui/Modal';
import { EmployeeAvatar } from '../../components/ui/EmployeeAvatar';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import type { Shift } from '../../types/attendance';
import {
  calculateShiftDurationMinutes,
  computeShiftOverlapWindows,
  formatDurationMinutes,
  isOvernightShift,
  MOCK_TODAY_DATE,
  parseTimeToMinutes,
} from '../../utils/attendanceCalculations';

function getShiftSegmentsPercent(shift: Shift): Array<{ leftPct: number; widthPct: number }> {
  const start = parseTimeToMinutes(shift.startTime);
  const end = parseTimeToMinutes(shift.endTime);
  if (start === end) {
    return [{ leftPct: 0, widthPct: 100 }];
  }
  if (end > start) {
    return [{ leftPct: (start / 1440) * 100, widthPct: ((end - start) / 1440) * 100 }];
  }
  return [
    { leftPct: 0, widthPct: (end / 1440) * 100 },
    { leftPct: (start / 1440) * 100, widthPct: ((1440 - start) / 1440) * 100 },
  ];
}

export const ShiftsPage: React.FC = () => {
  const { showToast } = useToast();
  const {
    shifts,
    employees,
    departments,
    sessions,
    addShift,
    updateShift,
    assignEmployeesToShift,
  } = useAppData();

  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);

  const [formName, setFormName] = useState('');
  const [formStart, setFormStart] = useState('07:00');
  const [formEnd, setFormEnd] = useState('21:00');
  const [formGrace, setFormGrace] = useState(15);
  const [formDesc, setFormDesc] = useState('');
  const [formStepConfirm, setFormStepConfirm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [assignmentDraftIds, setAssignmentDraftIds] = useState<Set<string>>(new Set());

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status === 'ACTIVE'),
    [employees]
  );

  const coverage = useMemo(() => computeShiftOverlapWindows(shifts), [shifts]);

  const summary = useMemo(() => {
    const assigned = activeEmployees.filter((e) => Boolean(e.shiftId)).length;
    const unassigned = activeEmployees.filter((e) => !e.shiftId).length;
    return {
      totalShifts: shifts.length,
      assigned,
      unassigned,
    };
  }, [activeEmployees, shifts]);

  const selectedShift = shifts.find((s) => s.id === selectedShiftId) ?? null;

  const openShiftDetail = (shift: Shift) => {
    setSelectedShiftId(shift.id);
    const assigned = new Set(
      employees.filter((e) => e.shiftId === shift.id).map((e) => e.id)
    );
    setAssignmentDraftIds(assigned);
  };

  const openCreateModal = () => {
    setEditingShift(null);
    setFormName('');
    setFormStart('07:00');
    setFormEnd('21:00');
    setFormGrace(15);
    setFormDesc('');
    setFormStepConfirm(false);
    setFormError(null);
    setShiftModalOpen(true);
  };

  const openEditModal = (shift: Shift) => {
    setEditingShift(shift);
    setFormName(shift.name);
    setFormStart(shift.startTime);
    setFormEnd(shift.endTime);
    setFormGrace(shift.graceMinutes);
    setFormDesc(shift.description);
    setFormStepConfirm(false);
    setFormError(null);
    setShiftModalOpen(true);
  };

  const previewOvernight = isOvernightShift(formStart, formEnd);
  const previewDuration = calculateShiftDurationMinutes(formStart, formEnd);

  const handleValidateShift = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formName.trim()) {
      setFormError('Shift name is required.');
      return;
    }
    if (!formStart || !formEnd) {
      setFormError('Start and end times are required.');
      return;
    }
    if (formGrace < 0 || formGrace > 120) {
      setFormError('Grace period must be between 0 and 120 minutes.');
      return;
    }
    setFormStepConfirm(true);
  };

  const handleSaveShift = () => {
    if (editingShift) {
      updateShift(editingShift.id, {
        name: formName.trim(),
        startTime: formStart,
        endTime: formEnd,
        graceMinutes: Number(formGrace),
        description: formDesc.trim() || '24-hour hotel shift configuration.',
      });
      showToast('Shift schedule updated', {
        description: `${formName.trim()} (${formStart}–${formEnd}) updated across sessions.`,
      });
    } else {
      addShift({
        name: formName.trim(),
        startTime: formStart,
        endTime: formEnd,
        graceMinutes: Number(formGrace),
        description: formDesc.trim() || '24-hour hotel shift configuration.',
      });
      showToast('Shift created', {
        description: `${formName.trim()} (${formStart}–${formEnd}) added.`,
      });
    }
    setShiftModalOpen(false);
  };

  const toggleEmployeeAssignment = (empId: string) => {
    setAssignmentDraftIds((prev) => {
      const next = new Set(prev);
      if (next.has(empId)) next.delete(empId);
      else next.add(empId);
      return next;
    });
  };

  const handleSaveAssignments = () => {
    if (!selectedShift) return;
    assignEmployeesToShift(selectedShift.id, Array.from(assignmentDraftIds));
    showToast('Shift assignments saved', {
      description: `${assignmentDraftIds.size} employee(s) assigned to ${selectedShift.name}.`,
    });
  };

  return (
    <div>
      <PageHeader
        title="Shift Management"
        description="Configure 24-hour Day & Night schedules, handover overlaps, midnight-crossover rules, and staff assignments."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Shift Management' }]}
        meta={
          <p className="text-xs text-[#6B7280]">
            Adjust shift start, end, or grace times at any time — overlap windows and attendance pairing recalculate automatically.
          </p>
        }
        primaryAction={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Shift</span>
          </button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Active Shifts"
          value={summary.totalShifts}
          subtext="24-hour hotel shift roster"
          icon={Clock}
          tone="blue"
        />
        <StatCard
          label="24-Hour Coverage"
          value={`${coverage.coveragePercentage}%`}
          subtext={
            coverage.is24HourCovered
              ? 'Full 24h continuous staffing'
              : `${formatDurationMinutes(coverage.coveredMinutes)} covered daily`
          }
          icon={coverage.is24HourCovered ? CheckCircle2 : AlertTriangle}
          tone={coverage.is24HourCovered ? 'success' : 'warning'}
        />
        <StatCard
          label="Handover Overlap"
          value={formatDurationMinutes(coverage.totalOverlapMinutes)}
          subtext={`${coverage.overlapWindows.length} daily overlap window(s)`}
          icon={ArrowLeftRight}
          tone="neutral"
        />
        <StatCard
          label="Employees Assigned"
          value={summary.assigned}
          subtext={
            summary.unassigned > 0
              ? `${activeEmployees.length} active (${summary.unassigned} unassigned)`
              : `All ${activeEmployees.length} active staff assigned`
          }
          icon={UserCheck}
          tone={summary.unassigned > 0 ? 'warning' : 'success'}
        />
      </div>

      {/* 24-Hour Coverage & Overlap Timeline Card */}
      <section className="mt-6 rounded-lg border border-[#E5E7EB] bg-white p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#0D1117]">
              24-Hour Hotel Coverage &amp; Shift Overlaps
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Daily timeline across East Africa Time (00:00–24:00) highlighting concurrent shift handover windows.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 self-start rounded-md border px-2.5 py-1 text-xs font-medium ${
              coverage.is24HourCovered
                ? 'border-emerald-200 bg-emerald-50 text-[#16A34A]'
                : 'border-amber-200 bg-amber-50 text-[#D97706]'
            }`}
          >
            {coverage.is24HourCovered ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>24h Continuous Coverage</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Coverage Gap Detected</span>
              </>
            )}
          </span>
        </div>

        {/* Visual 24h Bars */}
        <div className="mt-4 space-y-2.5">
          {shifts.map((shift) => {
            const segments = getShiftSegmentsPercent(shift);
            return (
              <div key={shift.id} className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-center sm:gap-3">
                <div className="sm:col-span-3 flex items-center justify-between sm:justify-start gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#0D1117]">
                    {shift.isOvernight ? (
                      <Moon className="h-3.5 w-3.5 text-[#2563EB]" />
                    ) : (
                      <Sun className="h-3.5 w-3.5 text-[#D97706]" />
                    )}
                    <span>{shift.name}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                    {shift.startTime}–{shift.endTime}
                  </span>
                </div>
                <div className="sm:col-span-9 relative h-5 w-full rounded bg-[#F3F4F6] overflow-hidden border border-[#E5E7EB]">
                  {segments.map((seg, idx) => (
                    <div
                      key={idx}
                      style={{ left: `${seg.leftPct}%`, width: `${seg.widthPct}%` }}
                      className={`absolute top-0 bottom-0 ${
                        shift.isOvernight ? 'bg-[#0D1117]' : 'bg-[#2563EB]'
                      }`}
                    />
                  ))}
                  {coverage.overlapWindows.map((ov, idx) => {
                    if (ov.endMinutes > ov.startMinutes) {
                      return (
                        <div
                          key={`ov-${idx}`}
                          style={{
                            left: `${(ov.startMinutes / 1440) * 100}%`,
                            width: `${((ov.endMinutes - ov.startMinutes) / 1440) * 100}%`,
                          }}
                          className="absolute top-0 bottom-0 bg-amber-400/35 border-x border-amber-500/60"
                          title={`Overlap ${ov.startTime}–${ov.endTime}`}
                        />
                      );
                    }
                    return null;
                  })}
                </div>
              </div>
            );
          })}

          {/* Hour Ruler */}
          <div className="grid grid-cols-1 sm:grid-cols-12 sm:gap-3 pt-1">
            <div className="hidden sm:block sm:col-span-3" />
            <div className="sm:col-span-9 flex items-center justify-between font-mono text-[10px] text-[#6B7280] tabular-nums">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>24:00</span>
            </div>
          </div>
        </div>

        {/* Overlap & Gap Summary Badges */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E5E7EB] pt-3 text-xs">
          <span className="font-medium text-[#374151]">Handover Windows:</span>
          {coverage.overlapWindows.length === 0 ? (
            <span className="text-[#6B7280]">No overlapping handover windows configured.</span>
          ) : (
            coverage.overlapWindows.map((ov, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 rounded border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-medium text-[#92400E]"
              >
                <span>
                  {ov.startTime}–{ov.endTime} EAT
                </span>
                <span className="text-[#B45309]">({formatDurationMinutes(ov.durationMinutes)})</span>
              </span>
            ))
          )}
          {coverage.gapWindows.map((gap, idx) => (
            <span
              key={`gap-${idx}`}
              className="inline-flex items-center gap-1.5 rounded border border-red-200 bg-red-50 px-2.5 py-1 font-mono text-[11px] font-medium text-[#DC2626]"
            >
              <span>
                Uncovered Gap: {gap.startTime}–{gap.endTime} EAT
              </span>
            </span>
          ))}
        </div>
      </section>

      {/* Shift Cards Grid */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {shifts.map((shift) => {
          const duration = calculateShiftDurationMinutes(shift.startTime, shift.endTime);
          const assignedCount = activeEmployees.filter((e) => e.shiftId === shift.id).length;

          return (
            <div
              key={shift.id}
              className="flex flex-col justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 hover:border-[#2563EB]/40 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {shift.isOvernight ? (
                        <Moon className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                      ) : (
                        <Sun className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                      )}
                      <h2 className="text-base font-semibold text-[#0D1117]">{shift.name}</h2>
                      {shift.isOvernight && <OvernightTag />}
                    </div>
                    <p className="mt-1.5 text-xs text-[#6B7280]">{shift.description}</p>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-[#E5E7EB] pt-4 text-xs">
                  <div>
                    <dt className="text-[#6B7280]">Window (EAT)</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[#0D1117] tabular-nums">
                      {shift.startTime}–{shift.endTime}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Duration</dt>
                    <dd className="mt-0.5 font-mono font-medium text-[#0D1117] tabular-nums">
                      {formatDurationMinutes(duration)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Grace Period</dt>
                    <dd className="mt-0.5 font-mono text-[#0D1117] tabular-nums">
                      {shift.graceMinutes} min
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Assigned Staff</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[#2563EB] tabular-nums">
                      {assignedCount}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E7EB] pt-3">
                <button
                  type="button"
                  onClick={() => openShiftDetail(shift)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA]"
                >
                  <Eye className="h-3.5 w-3.5 text-[#6B7280]" />
                  <span>Manage Assignments</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(shift)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA]"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#6B7280]" />
                  <span>Adjust Times</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Shift Detail & Assignment Drawer */}
      <Drawer
        open={Boolean(selectedShift)}
        onClose={() => setSelectedShiftId(null)}
        title={selectedShift?.name ?? 'Shift Details'}
        subtitle={
          selectedShift
            ? `${selectedShift.startTime}–${selectedShift.endTime} EAT · Grace ${
                selectedShift.graceMinutes
              }m${selectedShift.isOvernight ? ' · Overnight' : ''}`
            : undefined
        }
      >
        {selectedShift && (
          <div className="space-y-6">
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#0D1117]">Shift Duration</span>
                <span className="font-mono font-semibold text-[#0D1117]">
                  {formatDurationMinutes(
                    calculateShiftDurationMinutes(selectedShift.startTime, selectedShift.endTime)
                  )}
                </span>
              </div>
              {selectedShift.isOvernight && (
                <p className="mt-2 text-[#2563EB]">
                  Midnight crossover enabled: Clock-outs recorded the following morning are paired with the previous evening&apos;s shift start date.
                </p>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-[#E5E7EB] pt-2.5">
                <span className="text-[#6B7280]">Today&apos;s Sessions on Shift</span>
                <span className="font-mono font-medium text-[#0D1117]">
                  {
                    sessions.filter(
                      (s) => s.shiftId === selectedShift.id && s.date === MOCK_TODAY_DATE
                    ).length
                  }
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  <Users className="h-3.5 w-3.5" />
                  <span>Employee Shift Assignments</span>
                </h3>
                <span className="font-mono text-xs text-[#6B7280]">
                  {assignmentDraftIds.size} selected
                </span>
              </div>

              <div className="mt-2 max-h-96 overflow-y-auto divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB]">
                {activeEmployees.map((emp) => {
                  const checked = assignmentDraftIds.has(emp.id);
                  const dept = deptMap.get(emp.departmentId)?.name ?? '';
                  return (
                    <label
                      key={emp.id}
                      className="flex items-center justify-between px-4 py-2.5 text-xs cursor-pointer hover:bg-[#F7F8FA]"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleEmployeeAssignment(emp.id)}
                          className="h-4 w-4 rounded border-[#E5E7EB] text-[#2563EB]"
                        />
                        <EmployeeAvatar name={emp.fullName} size="sm" />
                        <div>
                          <p className="font-medium text-[#0D1117]">{emp.fullName}</p>
                          <p className="text-[11px] text-[#6B7280]">
                            {dept} · PIN {emp.devicePin}
                          </p>
                        </div>
                      </div>
                      {checked && (
                        <span className="text-[11px] font-medium text-[#2563EB]">Assigned</span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveAssignments}
              className="w-full rounded-md bg-[#2563EB] px-4 py-2.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
            >
              Save Shift Assignments
            </button>
          </div>
        )}
      </Drawer>

      {/* Create / Edit Shift Modal */}
      <Modal
        open={shiftModalOpen}
        onClose={() => setShiftModalOpen(false)}
        title={editingShift ? `Edit ${editingShift.name}` : 'Create Shift'}
        description="Configure standard working hours and grace window in East Africa Time."
      >
        {!formStepConfirm ? (
          <form onSubmit={handleValidateShift} className="space-y-4">
            {formError && (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
                {formError}
              </p>
            )}

            <div>
              <label htmlFor="shift-name" className="block text-xs font-medium text-[#0D1117]">
                Shift Name
              </label>
              <input
                id="shift-name"
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Late Kitchen Shift"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="shift-start" className="block text-xs font-medium text-[#0D1117]">
                  Start Time (EAT)
                </label>
                <input
                  id="shift-start"
                  type="time"
                  value={formStart}
                  onChange={(e) => setFormStart(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="shift-end" className="block text-xs font-medium text-[#0D1117]">
                  End Time (EAT)
                </label>
                <input
                  id="shift-end"
                  type="time"
                  value={formEnd}
                  onChange={(e) => setFormEnd(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="shift-grace" className="block text-xs font-medium text-[#0D1117]">
                  Grace (Minutes)
                </label>
                <input
                  id="shift-grace"
                  type="number"
                  min={0}
                  max={120}
                  value={formGrace}
                  onChange={(e) => setFormGrace(Number(e.target.value))}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            {/* Automatic Midnight-Crossover & Duration Preview */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[#6B7280]">Calculated Duration:</span>
                <span className="font-mono font-semibold text-[#0D1117]">
                  {formatDurationMinutes(previewDuration)}
                </span>
              </div>
              {previewOvernight ? (
                <OvernightTag />
              ) : (
                <span className="text-[#6B7280]">Same-day shift</span>
              )}
            </div>

            <div>
              <label htmlFor="shift-desc" className="block text-xs font-medium text-[#0D1117]">
                Description
              </label>
              <textarea
                id="shift-desc"
                rows={2}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Optional operational note..."
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShiftModalOpen(false)}
                className="rounded-md border border-[#E5E7EB] px-4 py-2 text-xs font-medium text-[#374151]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Review Shift
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-4 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Shift Name</span>
                <span className="font-semibold text-[#0D1117]">{formName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Schedule Window</span>
                <span className="font-mono text-[#0D1117]">
                  {formStart} – {formEnd} EAT
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Duration</span>
                <span className="font-mono text-[#0D1117]">
                  {formatDurationMinutes(previewDuration)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Midnight Crossover</span>
                <span className="font-medium text-[#0D1117]">
                  {previewOvernight ? 'Yes (Overnight Shift)' : 'No'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Grace Period</span>
                <span className="font-mono text-[#0D1117]">{formGrace} minutes</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormStepConfirm(false)}
                className="rounded-md border border-[#E5E7EB] px-4 py-2 text-xs font-medium text-[#374151]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleSaveShift}
                className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Confirm & Save Shift
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
