import React, { useState } from 'react';
import { Edit3, Plus, Shield } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { EmployeeAvatar } from '../../components/ui/EmployeeAvatar';
import { ActiveStatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import type { DashboardUser } from '../../types/attendance';
import { formatEATDateTime } from '../../utils/attendanceCalculations';

export const UsersPage: React.FC = () => {
  const { showToast } = useToast();
  const { users, addUser, updateUser } = useAppData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<DashboardUser | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formStatus, setFormStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [formError, setFormError] = useState<string | null>(null);

  const openAdd = () => {
    setEditingUser(null);
    setFormName('');
    setFormEmail('');
    setFormStatus('ACTIVE');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (user: DashboardUser) => {
    setEditingUser(user);
    setFormName(user.fullName);
    setFormEmail(user.email);
    setFormStatus(user.status);
    setFormError(null);
    setModalOpen(true);
  };

  const handleValidateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formName.trim() || !formEmail.trim().includes('@')) {
      setFormError('Valid full name and work email are required.');
      return;
    }
    if (editingUser) {
      setConfirmOpen(true);
    } else {
      addUser({
        fullName: formName.trim(),
        email: formEmail.trim(),
        role: 'ADMIN',
        status: formStatus,
      });
      setModalOpen(false);
      showToast('Administrator created', {
        description: `${formName.trim()} added as Administrator.`,
      });
    }
  };

  const applyEditUser = () => {
    if (!editingUser) return;
    updateUser(editingUser.id, {
      fullName: formName.trim(),
      email: formEmail.trim(),
      role: 'ADMIN',
      status: formStatus,
    });
    setModalOpen(false);
    showToast('Administrator updated', {
      description: `${formName.trim()} updated (${formStatus}).`,
    });
  };

  return (
    <div>
      <PageHeader
        title="User Management"
        description="Manage administrator console accounts and active access status."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'User Management' }]}
        primaryAction={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add User</span>
          </button>
        }
      />

      {/* Administrative Access Summary */}
      <div className="mb-6 rounded-lg border border-[#E5E7EB] bg-white p-5">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#2563EB]" />
          <h2 className="text-sm font-semibold text-[#0D1117]">ADMIN · Full Administrative Access</h2>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#6B7280]">
          Unrestricted access across all hotel departments. Administrators manage employees, map biometric terminal PINs, configure shifts, record audited punch adjustments, manage devices, and administer console accounts.
        </p>
      </div>

      {/* Users Table */}
      <div className="rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[#6B7280]">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-3 py-3 font-medium">Email</th>
                <th className="px-3 py-3 font-medium">Role</th>
                <th className="px-3 py-3 font-medium">Account Status</th>
                <th className="px-3 py-3 font-medium">Last Login</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#F7F8FA] transition-colors">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <EmployeeAvatar name={u.fullName} size="sm" />
                      <span className="font-medium text-[#0D1117]">{u.fullName}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-[#374151]">{u.email}</td>
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#2563EB]">
                      <Shield className="h-3 w-3" />
                      <span>ADMIN</span>
                    </span>
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <ActiveStatusBadge status={u.status} />
                  </td>
                  <td className="px-3 py-3.5 font-mono text-[#6B7280] tabular-nums whitespace-nowrap">
                    {u.lastLogin === 'Never' ? 'Never' : formatEATDateTime(u.lastLogin)}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(u)}
                      className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA]"
                    >
                      <Edit3 className="h-3 w-3 text-[#6B7280]" />
                      <span>Edit</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit User Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? `Edit ${editingUser.fullName}` : 'Add Administrator'}
      >
        <form onSubmit={handleValidateSubmit} className="space-y-4">
          {formError && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
              {formError}
            </p>
          )}
          <div>
            <label htmlFor="usr-name" className="block text-xs font-medium text-[#0D1117]">
              Full Name
            </label>
            <input
              id="usr-name"
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="usr-email" className="block text-xs font-medium text-[#0D1117]">
              Work Email
            </label>
            <input
              id="usr-email"
              type="email"
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="usr-status" className="block text-xs font-medium text-[#0D1117]">
              Account Status
            </label>
            <select
              id="usr-status"
              value={formStatus}
              onChange={(e) => setFormStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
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
              {editingUser ? 'Review Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={applyEditUser}
        title="Confirm Account Change"
        description={`Apply account status (${formStatus}) changes to ${formName}? This action is recorded in the Audit Log.`}
        confirmLabel="Confirm Update"
      />
    </div>
  );
};
