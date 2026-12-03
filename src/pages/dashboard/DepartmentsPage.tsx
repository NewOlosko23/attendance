import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Edit3, Eye, Plus, Users } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { ActiveStatusBadge, AttendanceStatusBadge } from '../../components/ui/StatusBadge';
import { EmployeeAvatar } from '../../components/ui/EmployeeAvatar';
import { Drawer } from '../../components/ui/Drawer';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import type { Department } from '../../types/attendance';
import { MOCK_TODAY_DATE, summarizeByDepartment } from '../../utils/attendanceCalculations';

export const DepartmentsPage: React.FC = () => {
  const { showToast } = useToast();
  const {
    departments,
    employees,
    sessions,
    addDepartment,
    updateDepartment,
  } = useAppData();

  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formManager, setFormManager] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formStatus, setFormStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [formError, setFormError] = useState<string | null>(null);

  const deptSummaries = useMemo(
    () => summarizeByDepartment(departments, employees, sessions, MOCK_TODAY_DATE),
    [departments, employees, sessions]
  );

  const selectedDept = departments.find((d) => d.id === selectedDeptId) ?? null;
  const selectedDeptEmployees = useMemo(
    () => (selectedDept ? employees.filter((e) => e.departmentId === selectedDept.id) : []),
    [employees, selectedDept]
  );
  const selectedDeptExceptions = useMemo(
    () =>
      selectedDept
        ? sessions
            .filter(
              (s) =>
                s.departmentId === selectedDept.id &&
                (s.lateMinutes > 0 || s.status === 'MISSING_CLOCK_OUT')
            )
            .slice(0, 6)
        : [],
    [sessions, selectedDept]
  );

  const openAdd = () => {
    setEditingDept(null);
    setFormName('');
    setFormCode('');
    setFormManager('');
    setFormDesc('');
    setFormStatus('ACTIVE');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (dept: Department) => {
    setEditingDept(dept);
    setFormName(dept.name);
    setFormCode(dept.code);
    setFormManager(dept.managerName);
    setFormDesc(dept.description);
    setFormStatus(dept.status);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formName.trim() || !formCode.trim()) {
      setFormError('Department name and code are required.');
      return;
    }
    if (editingDept) {
      updateDepartment(editingDept.id, {
        name: formName.trim(),
        code: formCode.trim().toUpperCase(),
        managerName: formManager.trim() || 'Unassigned',
        description: formDesc.trim(),
        status: formStatus,
      });
      showToast('Department updated', { description: `${formName.trim()} configuration saved.` });
    } else {
      addDepartment({
        name: formName.trim(),
        code: formCode.trim().toUpperCase(),
        managerName: formManager.trim() || 'Unassigned',
        description: formDesc.trim() || 'Hotel operational department.',
        status: formStatus,
      });
      showToast('Department added', { description: `${formName.trim()} added to hotel directory.` });
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Departments"
        description="Manage hotel operational departments, headcount distribution, and attendance performance (demo CRUD)."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Departments' }]}
        primaryAction={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Department</span>
          </button>
        }
      />

      <div className="rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[#6B7280]">
              <tr>
                <th className="px-4 py-3 font-medium">Department</th>
                <th className="px-3 py-3 font-medium">Department Lead</th>
                <th className="px-3 py-3 font-medium text-right">Total Staff</th>
                <th className="px-3 py-3 font-medium text-right">Active Staff</th>
                <th className="px-3 py-3 font-medium text-right">Clocked In Today</th>
                <th className="px-3 py-3 font-medium text-right">Attendance Rate</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {deptSummaries.map((item) => {
                const totalStaff = employees.filter(
                  (e) => e.departmentId === item.department.id
                ).length;
                return (
                  <tr
                    key={item.department.id}
                    onClick={() => setSelectedDeptId(item.department.id)}
                    className="cursor-pointer hover:bg-[#F7F8FA] transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#F7F8FA] font-mono text-xs font-semibold text-[#0D1117]">
                          {item.department.code}
                        </div>
                        <div>
                          <p className="font-medium text-[#0D1117]">{item.department.name}</p>
                          <p className="text-[11px] text-[#6B7280] line-clamp-1 max-w-xs">
                            {item.department.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-[#374151] whitespace-nowrap">
                      {item.department.managerName}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#374151]">
                      {totalStaff}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#0D1117]">
                      {item.totalActiveEmployees}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono font-medium tabular-nums text-[#2563EB]">
                      {item.clockedIn}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#0D1117]">
                      {item.attendanceRate}%
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <ActiveStatusBadge status={item.department.status} />
                    </td>
                    <td
                      className="px-4 py-3.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedDeptId(item.department.id)}
                          aria-label={`View details for ${item.department.name}`}
                          className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA]"
                        >
                          <Eye className="h-3 w-3 text-[#6B7280]" />
                          <span>Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(item.department)}
                          aria-label={`Edit ${item.department.name}`}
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
      </div>

      {/* Department Detail Drawer */}
      <Drawer
        open={Boolean(selectedDept)}
        onClose={() => setSelectedDeptId(null)}
        title={selectedDept?.name ?? 'Department Details'}
        subtitle={
          selectedDept ? `${selectedDept.code} · Lead: ${selectedDept.managerName}` : undefined
        }
      >
        {selectedDept && (
          <div className="space-y-6">
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D1117]">
                  <Building2 className="h-4 w-4 text-[#2563EB]" />
                  <span>Department Overview</span>
                </span>
                <ActiveStatusBadge status={selectedDept.status} />
              </div>
              <p className="mt-2 text-xs text-[#6B7280]">{selectedDept.description}</p>
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                <Users className="h-3.5 w-3.5" />
                <span>Department Staff ({selectedDeptEmployees.length})</span>
              </h3>
              <div className="mt-2 divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB]">
                {selectedDeptEmployees.length === 0 ? (
                  <p className="px-4 py-4 text-xs text-[#6B7280]">
                    No employees currently assigned to this department.
                  </p>
                ) : (
                  selectedDeptEmployees.map((emp) => (
                    <Link
                      key={emp.id}
                      to={`/dashboard/employees/${emp.id}`}
                      className="flex items-center justify-between px-4 py-2.5 text-xs hover:bg-[#F7F8FA] transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <EmployeeAvatar name={emp.fullName} size="sm" />
                        <div>
                          <p className="font-medium text-[#0D1117]">{emp.fullName}</p>
                          <p className="text-[11px] text-[#6B7280]">{emp.jobTitle}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[#6B7280]">PIN {emp.devicePin}</span>
                    </Link>
                  ))
                )}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Recent Department Exceptions
              </h3>
              <div className="mt-2 divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB]">
                {selectedDeptExceptions.length === 0 ? (
                  <p className="px-4 py-4 text-xs text-[#6B7280]">
                    No recent late arrivals or missing clock-outs in this department.
                  </p>
                ) : (
                  selectedDeptExceptions.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                      <div>
                        <p className="font-medium text-[#0D1117]">{ex.employeeName}</p>
                        <p className="text-[11px] text-[#6B7280]">{ex.date}</p>
                      </div>
                      <AttendanceStatusBadge status={ex.status} lateMinutes={ex.lateMinutes} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Add / Edit Department Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDept ? `Edit ${editingDept.name}` : 'Add Department'}
        description="Department records are demonstrated using local state."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="dept-name" className="block text-xs font-medium text-[#0D1117]">
                Department Name
              </label>
              <input
                id="dept-name"
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Spa & Wellness"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="dept-code" className="block text-xs font-medium text-[#0D1117]">
                Code
              </label>
              <input
                id="dept-code"
                type="text"
                maxLength={5}
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                placeholder="SPA"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 font-mono text-sm uppercase"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dept-mgr" className="block text-xs font-medium text-[#0D1117]">
                Department Lead
              </label>
              <input
                id="dept-mgr"
                type="text"
                value={formManager}
                onChange={(e) => setFormManager(e.target.value)}
                placeholder="e.g. Beatrice Njeri"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="dept-status" className="block text-xs font-medium text-[#0D1117]">
                Status
              </label>
              <select
                id="dept-status"
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="dept-desc" className="block text-xs font-medium text-[#0D1117]">
              Description
            </label>
            <textarea
              id="dept-desc"
              rows={2}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-md border border-[#E5E7EB] px-4 py-2 text-xs font-medium text-[#374151]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              {editingDept ? 'Save Department' : 'Create Department'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
