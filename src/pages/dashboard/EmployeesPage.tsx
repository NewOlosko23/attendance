import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpDown,
  Edit3,
  Eye,
  HelpCircle,
  LayoutGrid,
  Link2,
  List,
  Plus,
  Search,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { EmployeeAvatar } from '../../components/ui/EmployeeAvatar';
import { ActiveStatusBadge, OvernightTag } from '../../components/ui/StatusBadge';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import type { Employee } from '../../types/attendance';
import { formatEATDateTime } from '../../utils/attendanceCalculations';

export const EmployeesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const {
    employees,
    departments,
    shifts,
    sessions,
    unmappedPins,
    addEmployee,
    updateEmployee,
    mapUnmappedPinToEmployee,
    createEmployeeFromUnmappedPin,
  } = useAppData();

  const initialTab = searchParams.get('tab') === 'unmapped' ? 'unmapped' : 'directory';
  const [activeTab, setActiveTab] = useState<'directory' | 'unmapped'>(initialTab);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'pin'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Add / Edit Employee Modal State
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [formName, setFormName] = useState('');
  const [formPin, setFormPin] = useState('');
  const [formDeptId, setFormDeptId] = useState(departments[0]?.id ?? '');
  const [formShiftId, setFormShiftId] = useState(shifts[0]?.id ?? '');
  const [formJobTitle, setFormJobTitle] = useState('');
  const [formPhone, setFormPhone] = useState('+254 7');
  const [formStatus, setFormStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [formError, setFormError] = useState<string | null>(null);

  // Map Unmapped PIN Modal State
  const [mappingPin, setMappingPin] = useState<string | null>(null);
  const [mapMode, setMapMode] = useState<'existing' | 'new'>('new');
  const [mapTargetEmpId, setMapTargetEmpId] = useState<string>('');
  const [mapNewName, setMapNewName] = useState('');
  const [mapNewDeptId, setMapNewDeptId] = useState(departments[0]?.id ?? '');
  const [mapNewShiftId, setMapNewShiftId] = useState(shifts[0]?.id ?? '');
  const [mapNewTitle, setMapNewTitle] = useState('Hotel Staff');
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('tab') === 'unmapped') {
      setActiveTab('unmapped');
    }
    const pinParam = searchParams.get('pin');
    if (pinParam && unmappedPins.some((u) => u.devicePin === pinParam)) {
      setMappingPin(pinParam);
    }
  }, [searchParams, unmappedPins]);

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const shiftMap = useMemo(() => new Map(shifts.map((s) => [s.id, s])), [shifts]);

  const lastAttendanceByEmp = useMemo(() => {
    const map = new Map<string, string>();
    for (const sess of sessions) {
      if (sess.employeeId && sess.clockIn && !map.has(sess.employeeId)) {
        map.set(sess.employeeId, sess.clockIn);
      }
    }
    return map;
  }, [sessions]);

  const summary = useMemo(() => {
    const active = employees.filter((e) => e.status === 'ACTIVE').length;
    const inactive = employees.filter((e) => e.status === 'INACTIVE').length;
    return {
      total: employees.length,
      active,
      inactive,
      unmapped: unmappedPins.length,
    };
  }, [employees, unmappedPins.length]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees
      .filter((e) => {
        if (departmentFilter !== 'ALL' && e.departmentId !== departmentFilter) return false;
        if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
        if (q) {
          const deptName = deptMap.get(e.departmentId)?.name.toLowerCase() ?? '';
          return (
            e.fullName.toLowerCase().includes(q) ||
            e.devicePin.toLowerCase().includes(q) ||
            deptName.includes(q) ||
            e.jobTitle.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortBy === 'pin') return a.devicePin.localeCompare(b.devicePin) * dir;
        return a.fullName.localeCompare(b.fullName) * dir;
      });
  }, [employees, departmentFilter, statusFilter, searchQuery, deptMap, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedEmployees = filteredEmployees.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const openAddModal = () => {
    setEditingEmployee(null);
    setFormName('');
    const nextPin = String(
      Math.max(1041, ...employees.map((e) => Number(e.devicePin) || 1000)) + 1
    );
    setFormPin(nextPin);
    setFormDeptId(departments[0]?.id ?? '');
    setFormShiftId(shifts[0]?.id ?? '');
    setFormJobTitle('');
    setFormPhone('+254 7');
    setFormStatus('ACTIVE');
    setFormError(null);
    setEmpModalOpen(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setFormName(emp.fullName);
    setFormPin(emp.devicePin);
    setFormDeptId(emp.departmentId);
    setFormShiftId(emp.shiftId ?? '');
    setFormJobTitle(emp.jobTitle);
    setFormPhone(emp.phone);
    setFormStatus(emp.status);
    setFormError(null);
    setEmpModalOpen(true);
  };

  const handleSaveEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = formName.trim();
    const trimmedPin = formPin.trim();
    if (!trimmedName) {
      setFormError('Full name is required.');
      return;
    }
    if (!/^\d{3,6}$/.test(trimmedPin)) {
      setFormError('Device PIN must be 3 to 6 digits matching the biometric terminal.');
      return;
    }
    const duplicate = employees.find(
      (emp) => emp.devicePin === trimmedPin && emp.id !== editingEmployee?.id
    );
    if (duplicate) {
      setFormError(
        `Device PIN ${trimmedPin} is already assigned to ${duplicate.fullName}. Duplicate PINs are not permitted.`
      );
      return;
    }
    if (!formDeptId) {
      setFormError('Department selection is required.');
      return;
    }

    if (editingEmployee) {
      updateEmployee(editingEmployee.id, {
        fullName: trimmedName,
        devicePin: trimmedPin,
        departmentId: formDeptId,
        shiftId: formShiftId || null,
        jobTitle: formJobTitle.trim() || 'Hotel Staff',
        phone: formPhone.trim() || '+254 700 000 000',
        status: formStatus,
      });
      showToast('Employee updated', {
        description: `${trimmedName} (PIN ${trimmedPin}) saved across attendance and timesheets.`,
      });
    } else {
      addEmployee({
        fullName: trimmedName,
        devicePin: trimmedPin,
        departmentId: formDeptId,
        shiftId: formShiftId || null,
        jobTitle: formJobTitle.trim() || 'Hotel Staff',
        phone: formPhone.trim() || '+254 700 000 000',
        status: formStatus,
      });
      showToast('Employee created', {
        description: `${trimmedName} registered with terminal PIN ${trimmedPin}.`,
      });
    }
    setEmpModalOpen(false);
  };

  const openMapPinModal = (pin: string) => {
    setMappingPin(pin);
    setMapMode('new');
    setMapTargetEmpId(employees[0]?.id ?? '');
    setMapNewName('');
    setMapNewDeptId(departments[0]?.id ?? '');
    setMapNewShiftId(shifts[0]?.id ?? '');
    setMapNewTitle('Hotel Staff');
    setMapError(null);
  };

  const handleConfirmPinMapping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mappingPin) return;
    setMapError(null);

    if (mapMode === 'existing') {
      if (!mapTargetEmpId) {
        setMapError('Select an employee record to map.');
        return;
      }
      mapUnmappedPinToEmployee(mappingPin, mapTargetEmpId);
      const target = employees.find((emp) => emp.id === mapTargetEmpId);
      showToast('Terminal PIN mapped', {
        description: `PIN ${mappingPin} associated with ${target?.fullName ?? 'employee'}.`,
      });
    } else {
      if (!mapNewName.trim()) {
        setMapError('Employee full name is required.');
        return;
      }
      createEmployeeFromUnmappedPin(mappingPin, {
        fullName: mapNewName.trim(),
        departmentId: mapNewDeptId,
        shiftId: mapNewShiftId || null,
        jobTitle: mapNewTitle.trim() || 'Hotel Staff',
        phone: '+254 712 000 100',
        status: 'ACTIVE',
      });
      showToast('Employee created & PIN mapped', {
        description: `${mapNewName.trim()} now owns historical punches for PIN ${mappingPin}.`,
      });
    }
    setMappingPin(null);
    setSearchParams({});
  };

  return (
    <div>
      <PageHeader
        title="Employees"
        description="Manage hotel employee profiles, biometric terminal PIN mappings, and shift assignments."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Employees' }]}
        primaryAction={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Employee</span>
          </button>
        }
      />

      {/* Unmapped PIN Warning Banner */}
      {unmappedPins.length > 0 && (
        <div className="mb-6 flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
            <div>
              <p className="text-xs font-semibold text-[#0D1117]">
                {unmappedPins.length} Unmapped Device PIN{unmappedPins.length === 1 ? '' : 's'}{' '}
                Detected
              </p>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                Biometric punches were received from unregistered terminal PINs (
                {unmappedPins.map((u) => u.devicePin).join(', ')}). Map them to employee records to assign attendance sessions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('unmapped')}
            className="shrink-0 rounded-md border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-medium text-[#92400E] hover:bg-amber-50 transition-colors whitespace-nowrap"
          >
            Review Unmapped PINs
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Total Employees"
          value={summary.total}
          subtext="Across all hotel departments"
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Active Employees"
          value={summary.active}
          subtext="Scheduled for attendance tracking"
          icon={UserCheck}
          tone="success"
        />
        <StatCard
          label="Inactive Employees"
          value={summary.inactive}
          subtext="Archived or on extended leave"
          icon={UserX}
          tone="neutral"
        />
        <StatCard
          label="Unmapped PINs"
          value={summary.unmapped}
          subtext="Awaiting employee assignment"
          icon={HelpCircle}
          tone={summary.unmapped > 0 ? 'warning' : 'neutral'}
          onClick={() => setActiveTab('unmapped')}
        />
      </div>

      {/* Tabs: Directory vs Unmapped PINs */}
      <div className="mt-6 flex items-center justify-between gap-4 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`border-b-2 pb-3 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'directory'
                ? 'border-[#2563EB] text-[#0D1117]'
                : 'border-transparent text-[#6B7280] hover:text-[#0D1117]'
            }`}
          >
            Employee Directory ({employees.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('unmapped')}
            className={`border-b-2 pb-3 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'unmapped'
                ? 'border-[#2563EB] text-[#0D1117]'
                : 'border-transparent text-[#6B7280] hover:text-[#0D1117]'
            }`}
          >
            Unmapped PINs ({unmappedPins.length})
          </button>
        </div>

        {activeTab === 'directory' && (
          <div className="hidden sm:flex items-center gap-1 pb-2">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded p-1.5 ${
                viewMode === 'table'
                  ? 'bg-white border border-[#E5E7EB] text-[#0D1117]'
                  : 'text-[#6B7280] hover:text-[#0D1117]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Card view"
              className={`rounded p-1.5 ${
                viewMode === 'grid'
                  ? 'bg-white border border-[#E5E7EB] text-[#0D1117]'
                  : 'text-[#6B7280] hover:text-[#0D1117]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {activeTab === 'directory' ? (
        <div className="mt-4 rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-[#E5E7EB] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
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
                placeholder="Search name, PIN, or role..."
                aria-label="Search employees"
                className="w-full rounded-md border border-[#E5E7EB] bg-white py-1.5 pl-8 pr-3 text-xs text-[#0D1117] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center w-full sm:w-auto">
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
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE');
                  setPage(1);
                }}
                aria-label="Filter by status"
                className="w-full sm:w-auto rounded-md border border-[#E5E7EB] bg-white px-2.5 py-2 sm:py-1.5 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          {paginatedEmployees.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Users}
                title="No employees match your filter"
                description="Try clearing your search or department filter."
              />
            </div>
          ) : viewMode === 'table' ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[#6B7280]">
                    <tr>
                      <th className="px-4 py-3 font-medium">
                        <button
                          type="button"
                          onClick={() => {
                            if (sortBy === 'name') setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                            else {
                              setSortBy('name');
                              setSortDir('asc');
                            }
                          }}
                          className="inline-flex items-center gap-1 hover:text-[#0D1117]"
                        >
                          <span>Employee</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-3 py-3 font-medium">
                        <button
                          type="button"
                          onClick={() => {
                            if (sortBy === 'pin') setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                            else {
                              setSortBy('pin');
                              setSortDir('asc');
                            }
                          }}
                          className="inline-flex items-center gap-1 hover:text-[#0D1117]"
                        >
                          <span>Device PIN</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-3 py-3 font-medium">Department</th>
                      <th className="px-3 py-3 font-medium">Assigned Shift</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-3 py-3 font-medium">Last Attendance</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {paginatedEmployees.map((emp) => {
                      const dept = deptMap.get(emp.departmentId);
                      const shift = emp.shiftId ? shiftMap.get(emp.shiftId) : null;
                      const lastPunch = lastAttendanceByEmp.get(emp.id) ?? null;
                      return (
                        <tr key={emp.id} className="hover:bg-[#F7F8FA] transition-colors">
                          <td className="px-4 py-3">
                            <Link
                              to={`/dashboard/employees/${emp.id}`}
                              className="flex items-center gap-2.5 group"
                            >
                              <EmployeeAvatar name={emp.fullName} size="sm" />
                              <div>
                                <p className="font-medium text-[#0D1117] group-hover:text-[#2563EB] transition-colors">
                                  {emp.fullName}
                                </p>
                                <p className="text-[11px] text-[#6B7280]">{emp.jobTitle}</p>
                              </div>
                            </Link>
                          </td>
                          <td className="px-3 py-3 font-mono font-medium text-[#0D1117] tabular-nums">
                            {emp.devicePin}
                          </td>
                          <td className="px-3 py-3 text-[#374151] whitespace-nowrap">
                            {dept?.name ?? 'Unassigned'}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {shift ? (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[#374151]">{shift.name}</span>
                                {shift.isOvernight && <OvernightTag />}
                              </div>
                            ) : (
                              <span className="text-[#9CA3AF]">Unassigned</span>
                            )}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <ActiveStatusBadge status={emp.status} />
                          </td>
                          <td className="px-3 py-3 font-mono text-[#6B7280] tabular-nums whitespace-nowrap">
                            {formatEATDateTime(lastPunch)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                to={`/dashboard/employees/${emp.id}`}
                                aria-label={`View profile for ${emp.fullName}`}
                                className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA]"
                              >
                                <Eye className="h-3 w-3 text-[#6B7280]" />
                                <span>Profile</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => openEditModal(emp)}
                                aria-label={`Edit ${emp.fullName}`}
                                className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA]"
                              >
                                <Edit3 className="h-3 w-3 text-[#6B7280]" />
                                <span>Edit</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={safePage}
                pageSize={pageSize}
                totalItems={filteredEmployees.length}
                onPageChange={setPage}
              />
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {paginatedEmployees.map((emp) => {
                  const dept = deptMap.get(emp.departmentId);
                  const shift = emp.shiftId ? shiftMap.get(emp.shiftId) : null;
                  return (
                    <div
                      key={emp.id}
                      className="rounded-lg border border-[#E5E7EB] bg-white p-4 hover:border-[#2563EB]/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <EmployeeAvatar name={emp.fullName} />
                          <div>
                            <Link
                              to={`/dashboard/employees/${emp.id}`}
                              className="text-sm font-semibold text-[#0D1117] hover:text-[#2563EB]"
                            >
                              {emp.fullName}
                            </Link>
                            <p className="text-xs text-[#6B7280]">{emp.jobTitle}</p>
                          </div>
                        </div>
                        <ActiveStatusBadge status={emp.status} />
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-[#E5E7EB] pt-3 text-xs">
                        <div>
                          <dt className="text-[#6B7280]">Device PIN</dt>
                          <dd className="font-mono font-medium text-[#0D1117]">{emp.devicePin}</dd>
                        </div>
                        <div>
                          <dt className="text-[#6B7280]">Department</dt>
                          <dd className="text-[#0D1117] truncate">{dept?.name}</dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-[#6B7280]">Assigned Shift</dt>
                          <dd className="text-[#0D1117]">{shift?.name ?? 'Unassigned'}</dd>
                        </div>
                      </dl>
                    </div>
                  );
                })}
              </div>
              <Pagination
                page={safePage}
                pageSize={pageSize}
                totalItems={filteredEmployees.length}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      ) : (
        /* Unmapped PINs Tab */
        <div className="mt-4 rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
          {unmappedPins.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={UserCheck}
                title="All terminal PINs are mapped"
                description="Every biometric punch received from attendance terminals is currently linked to an employee record."
              />
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {unmappedPins.map((u) => (
                <div
                  key={u.devicePin}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <EmployeeAvatar name="?" unmapped />
                    <div>
                      <p className="text-sm font-semibold text-[#0D1117]">
                        Unmapped Terminal PIN{' '}
                        <span className="font-mono text-[#D97706]">{u.devicePin}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        {u.punchCount} punch record(s) retained · Last punch:{' '}
                        <span className="font-mono">{formatEATDateTime(u.lastPunchAt)}</span> ·{' '}
                        {u.deviceName} ({u.verificationMethod})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openMapPinModal(u.devicePin)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Map Employee</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Employee Modal */}
      <Modal
        open={empModalOpen}
        onClose={() => setEmpModalOpen(false)}
        title={editingEmployee ? 'Edit Employee' : 'Add Employee'}
        description="Configure employee profile and biometric terminal PIN association."
      >
        <form onSubmit={handleSaveEmployee} className="space-y-4">
          {formError && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
              {formError}
            </p>
          )}

          <div>
            <label htmlFor="emp-name" className="block text-xs font-medium text-[#0D1117]">
              Full Name
            </label>
            <input
              id="emp-name"
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g. Samuel Njoroge"
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="emp-pin" className="block text-xs font-medium text-[#0D1117]">
                Device PIN
              </label>
              <input
                id="emp-pin"
                type="text"
                value={formPin}
                onChange={(e) => setFormPin(e.target.value)}
                placeholder="e.g. 1041"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 font-mono text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="emp-status" className="block text-xs font-medium text-[#0D1117]">
                Active Status
              </label>
              <select
                id="emp-status"
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="emp-dept" className="block text-xs font-medium text-[#0D1117]">
                Department
              </label>
              <select
                id="emp-dept"
                value={formDeptId}
                onChange={(e) => setFormDeptId(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="emp-shift" className="block text-xs font-medium text-[#0D1117]">
                Assigned Shift
              </label>
              <select
                id="emp-shift"
                value={formShiftId}
                onChange={(e) => setFormShiftId(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="">Unassigned</option>
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.startTime}–{s.endTime})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="emp-title" className="block text-xs font-medium text-[#0D1117]">
                Job Title
              </label>
              <input
                id="emp-title"
                type="text"
                value={formJobTitle}
                onChange={(e) => setFormJobTitle(e.target.value)}
                placeholder="e.g. Receptionist"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="emp-phone" className="block text-xs font-medium text-[#0D1117]">
                Phone Number
              </label>
              <input
                id="emp-phone"
                type="text"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEmpModalOpen(false)}
              className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-[#374151] hover:bg-[#F7F8FA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              {editingEmployee ? 'Save Changes' : 'Create Employee'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Map Unmapped PIN Modal */}
      <Modal
        open={Boolean(mappingPin)}
        onClose={() => {
          setMappingPin(null);
          setSearchParams({});
        }}
        title={`Map Terminal PIN ${mappingPin ?? ''}`}
        description="Associate retained unmapped attendance punches with a new or existing hotel employee."
      >
        <form onSubmit={handleConfirmPinMapping} className="space-y-4">
          {mapError && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
              {mapError}
            </p>
          )}

          <div className="inline-flex w-full rounded-md bg-[#F7F8FA] p-1">
            <button
              type="button"
              onClick={() => setMapMode('new')}
              className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors ${
                mapMode === 'new' ? 'bg-white text-[#0D1117] shadow-sm' : 'text-[#6B7280]'
              }`}
            >
              Create New Employee
            </button>
            <button
              type="button"
              onClick={() => setMapMode('existing')}
              className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors ${
                mapMode === 'existing' ? 'bg-white text-[#0D1117] shadow-sm' : 'text-[#6B7280]'
              }`}
            >
              Link Existing Employee
            </button>
          </div>

          {mapMode === 'new' ? (
            <div className="space-y-3">
              <div>
                <label htmlFor="map-name" className="block text-xs font-medium text-[#0D1117]">
                  Full Name
                </label>
                <input
                  id="map-name"
                  type="text"
                  value={mapNewName}
                  onChange={(e) => setMapNewName(e.target.value)}
                  placeholder="e.g. Caroline Njoki"
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="map-dept" className="block text-xs font-medium text-[#0D1117]">
                    Department
                  </label>
                  <select
                    id="map-dept"
                    value={mapNewDeptId}
                    onChange={(e) => setMapNewDeptId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="map-shift" className="block text-xs font-medium text-[#0D1117]">
                    Assigned Shift
                  </label>
                  <select
                    id="map-shift"
                    value={mapNewShiftId}
                    onChange={(e) => setMapNewShiftId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                  >
                    {shifts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="map-title" className="block text-xs font-medium text-[#0D1117]">
                  Role / Job Title
                </label>
                <input
                  id="map-title"
                  type="text"
                  value={mapNewTitle}
                  onChange={(e) => setMapNewTitle(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="map-existing" className="block text-xs font-medium text-[#0D1117]">
                Select Employee (updates their Device PIN to {mappingPin})
              </label>
              <select
                id="map-existing"
                value={mapTargetEmpId}
                onChange={(e) => setMapTargetEmpId(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.fullName} (current PIN {e.devicePin})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setMappingPin(null);
                setSearchParams({});
              }}
              className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-[#374151] hover:bg-[#F7F8FA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Confirm PIN Mapping
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
