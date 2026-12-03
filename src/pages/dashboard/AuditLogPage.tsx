import React, { useMemo, useState } from 'react';
import { Eye, History, Search } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Drawer } from '../../components/ui/Drawer';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAppData } from '../../store/AppDataContext';
import type { AuditActionType, AuditLogEntry } from '../../types/attendance';
import { formatEATDateTime, getEATDateAndMinutes } from '../../utils/attendanceCalculations';

const ACTION_LABELS: Record<AuditActionType, string> = {
  EMPLOYEE_CREATED: 'Employee Created',
  EMPLOYEE_UPDATED: 'Employee Updated',
  PIN_MAPPED: 'PIN Mapped',
  DEPARTMENT_CREATED: 'Department Created',
  DEPARTMENT_UPDATED: 'Department Updated',
  SHIFT_CREATED: 'Shift Created',
  SHIFT_UPDATED: 'Shift Updated',
  SHIFT_ASSIGNED: 'Shift Assigned',
  ADJUSTMENT_ADDED: 'Adjustment Added',
  ADJUSTMENT_VOIDED: 'Adjustment Voided',
  USER_CREATED: 'User Created',
  USER_UPDATED: 'User Updated',
  DEVICE_REGISTERED: 'Device Registered',
  DEVICE_UPDATED: 'Device Updated',
};

export const AuditLogPage: React.FC = () => {
  const { auditLogs, users } = useAppData();

  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [userFilter, setUserFilter] = useState('ALL');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (userFilter !== 'ALL' && entry.userId !== userFilter) return false;
      if (actionFilter !== 'ALL' && entry.action !== actionFilter) return false;
      if (dateFilter) {
        const entryDate = getEATDateAndMinutes(entry.timestamp).dateStr;
        if (entryDate !== dateFilter) return false;
      }
      if (q) {
        return (
          entry.affectedEntity.toLowerCase().includes(q) ||
          entry.description.toLowerCase().includes(q) ||
          entry.userName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, userFilter, actionFilter, dateFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedLogs = filteredLogs.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div>
      <PageHeader
        title="Audit Log"
        description="Read-only chronological record of administrative actions, shift changes, and attendance adjustments."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Audit Log' }]}
      />

      {/* Filter Bar */}
      <div className="mb-4 rounded-lg border border-[#E5E7EB] bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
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
              placeholder="Search entity or description..."
              aria-label="Search audit log"
              className="w-full rounded-md border border-[#E5E7EB] bg-white py-2 pl-8 pr-3 text-xs text-[#0D1117] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by date"
            className="rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
          />

          <select
            value={userFilter}
            onChange={(e) => {
              setUserFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by actor"
            className="rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="ALL">All Users</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName}
              </option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by action type"
            className="rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#0D1117] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="ALL">All Action Types</option>
            {Object.entries(ACTION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Read-only Audit Table */}
      <div className="rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
        {paginatedLogs.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={History}
              title="No audit events match your filters"
              description="Try clearing the date, user, or action filter."
              actionLabel="Clear Filters"
              onAction={() => {
                setSearchQuery('');
                setDateFilter('');
                setUserFilter('ALL');
                setActionFilter('ALL');
              }}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[#6B7280]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Timestamp (EAT)</th>
                    <th className="px-3 py-3 font-medium">User</th>
                    <th className="px-3 py-3 font-medium">Action</th>
                    <th className="px-3 py-3 font-medium">Affected Entity</th>
                    <th className="px-3 py-3 font-medium">Description</th>
                    <th className="px-4 py-3 font-medium text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {paginatedLogs.map((entry) => (
                    <tr
                      key={entry.id}
                      onClick={() => setSelectedEntry(entry)}
                      className="cursor-pointer hover:bg-[#F7F8FA] transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-[#6B7280] tabular-nums whitespace-nowrap">
                        {formatEATDateTime(entry.timestamp)}
                      </td>
                      <td className="px-3 py-3 font-medium text-[#0D1117] whitespace-nowrap">
                        {entry.userName}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2 py-0.5 font-mono text-[11px] font-medium text-[#0D1117]">
                          {ACTION_LABELS[entry.action] ?? entry.action}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-medium text-[#0D1117]">
                        {entry.affectedEntity}
                      </td>
                      <td className="px-3 py-3 text-[#6B7280] max-w-md truncate">
                        {entry.description}
                      </td>
                      <td
                        className="px-4 py-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedEntry(entry)}
                          className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA]"
                        >
                          <Eye className="h-3 w-3 text-[#6B7280]" />
                          <span>Inspect</span>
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
              totalItems={filteredLogs.length}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Audit Event Details Drawer */}
      <Drawer
        open={Boolean(selectedEntry)}
        onClose={() => setSelectedEntry(null)}
        title={selectedEntry ? ACTION_LABELS[selectedEntry.action] : 'Audit Event'}
        subtitle={selectedEntry ? formatEATDateTime(selectedEntry.timestamp) : undefined}
      >
        {selectedEntry && (
          <div className="space-y-5 text-xs">
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-4 space-y-2">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                <span className="text-[#6B7280]">Actor</span>
                <span className="font-medium text-[#0D1117]">
                  {selectedEntry.userName} ({selectedEntry.userRole})
                </span>
              </div>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                <span className="text-[#6B7280]">Affected Entity</span>
                <span className="font-medium text-[#0D1117]">{selectedEntry.affectedEntity}</span>
              </div>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                <span className="text-[#6B7280]">Event ID</span>
                <span className="font-mono text-[#6B7280]">{selectedEntry.id}</span>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-[#0D1117]">Event Summary</h3>
              <p className="mt-1.5 leading-relaxed text-[#374151]">{selectedEntry.description}</p>
            </div>

            {selectedEntry.metadata && (
              <div>
                <h3 className="font-semibold text-[#0D1117]">Structured Context</h3>
                <dl className="mt-2 divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB]">
                  {Object.entries(selectedEntry.metadata).map(([k, v]) => (
                    <div key={k} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between px-3.5 py-2">
                      <dt className="font-mono text-[#6B7280]">{k}</dt>
                      <dd className="font-mono font-medium text-[#0D1117] break-all">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};
