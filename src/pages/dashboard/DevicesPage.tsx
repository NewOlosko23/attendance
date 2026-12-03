import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Cpu,
  Edit3,
  Eye,
  Plus,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { ActiveStatusBadge, DeviceStatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import type { Device } from '../../types/attendance';
import { formatEATDateTime, formatEATTime } from '../../utils/attendanceCalculations';

export const DevicesPage: React.FC = () => {
  const { showToast } = useToast();
  const { devices, registerDevice, updateDevice } = useAppData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);

  const [formName, setFormName] = useState('');
  const [formModel, setFormModel] = useState('Biometric Terminal');
  const [formSerial, setFormSerial] = useState('');
  const [formLocation, setFormLocation] = useState('Main Hotel');
  const [formIp, setFormIp] = useState('192.168.10.50 (Demo)');
  const [formTimezone, setFormTimezone] = useState('Africa/Nairobi');
  const [formActive, setFormActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const summary = useMemo(() => {
    const online = devices.filter((d) => d.status === 'ONLINE').length;
    const offline = devices.filter((d) => d.status === 'OFFLINE').length;
    const latestComm = [...devices].sort(
      (a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime()
    )[0];
    return {
      total: devices.length,
      online,
      offline,
      lastSeen: latestComm ? `${formatEATTime(latestComm.lastSeen)} EAT` : '—',
    };
  }, [devices]);

  const offlineDevices = devices.filter((d) => d.status === 'OFFLINE');

  const openRegister = () => {
    setEditingDevice(null);
    setFormName('');
    setFormModel('Biometric Terminal');
    setFormSerial('BIO-TERM-DEMO-88425');
    setFormLocation('Main Hotel');
    setFormIp('192.168.10.50 (Demo)');
    setFormTimezone('Africa/Nairobi');
    setFormActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (dev: Device) => {
    setEditingDevice(dev);
    setFormName(dev.name);
    setFormModel(dev.model);
    setFormSerial(dev.serialNumber);
    setFormLocation(dev.location);
    setFormIp(dev.lastKnownIp);
    setFormTimezone(dev.timezone);
    setFormActive(dev.active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formName.trim() || !formSerial.trim() || !formLocation.trim()) {
      setFormError('Device name, serial number, and location are required.');
      return;
    }

    if (editingDevice) {
      updateDevice(editingDevice.id, {
        name: formName.trim(),
        model: formModel.trim(),
        serialNumber: formSerial.trim(),
        location: formLocation.trim(),
        lastKnownIp: formIp.trim(),
        timezone: formTimezone,
        active: formActive,
      });
      showToast('Terminal updated', { description: `${formName.trim()} settings saved.` });
    } else {
      registerDevice({
        name: formName.trim(),
        model: formModel.trim(),
        serialNumber: formSerial.trim(),
        location: formLocation.trim(),
        lastKnownIp: formIp.trim(),
        timezone: formTimezone,
        active: formActive,
      });
      showToast('Terminal registered', {
        description: `${formName.trim()} (${formSerial.trim()}) added to device registry.`,
      });
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Devices"
        description="Monitor registered biometric attendance terminals and ingestion communication status."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Devices' }]}
        meta={
          <p className="text-xs text-[#6B7280]">
            Serial numbers and IP addresses shown below are demonstration values. Terminal connectivity is tracked independently of API uptime.
          </p>
        }
        primaryAction={
          <button
            type="button"
            onClick={openRegister}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Register Device</span>
          </button>
        }
      />

      {/* Offline Terminal Alert Banner */}
      {offlineDevices.map((dev) => (
        <div
          key={dev.id}
          className="mb-6 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold text-[#0D1117]">
                  Terminal Offline: {dev.name}
                </p>
                <DeviceStatusBadge status="OFFLINE" />
              </div>
              <p className="mt-1 text-xs text-[#6B7280]">
                Last successful communication at{' '}
                <span className="font-mono text-[#0D1117]">{formatEATDateTime(dev.lastSeen)}</span>{' '}
                · Last punch received:{' '}
                <span className="font-mono text-[#0D1117]">{formatEATDateTime(dev.lastPunchAt)}</span>
              </p>
            </div>
          </div>
          <Link
            to={`/dashboard/devices/${dev.id}`}
            className="shrink-0 rounded-md border border-red-300 bg-white px-3.5 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-red-50 transition-colors whitespace-nowrap"
          >
            View Device Details
          </Link>
        </div>
      ))}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Total Devices"
          value={summary.total}
          subtext="Registered biometric terminals"
          icon={Cpu}
          tone="blue"
        />
        <StatCard
          label="Online Devices"
          value={summary.online}
          subtext="Reporting regular heartbeats"
          icon={Wifi}
          tone="success"
        />
        <StatCard
          label="Offline Devices"
          value={summary.offline}
          subtext="Missed terminal heartbeat threshold"
          icon={WifiOff}
          tone={summary.offline > 0 ? 'danger' : 'neutral'}
        />
        <StatCard
          label="Last Communication"
          value={summary.lastSeen}
          subtext="Most recent terminal heartbeat"
          icon={Activity}
          tone="neutral"
        />
      </div>

      {/* Devices Table */}
      <div className="mt-6 rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[#6B7280]">
              <tr>
                <th className="px-4 py-3 font-medium">Device & IP</th>
                <th className="px-3 py-3 font-medium">Serial & Location</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">Communication (EAT)</th>
                <th className="px-3 py-3 font-medium">Active</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {devices.map((dev) => (
                <tr key={dev.id} className="hover:bg-[#F7F8FA] transition-colors">
                  <td className="px-4 py-3.5">
                    <Link
                      to={`/dashboard/devices/${dev.id}`}
                      className="font-medium text-[#0D1117] hover:text-[#2563EB] whitespace-nowrap"
                    >
                      {dev.name}
                    </Link>
                    <p className="font-mono text-[11px] text-[#6B7280] whitespace-nowrap">
                      {dev.model} · {dev.lastKnownIp}
                    </p>
                  </td>
                  <td className="px-3 py-3.5">
                    <p className="font-mono text-[#0D1117] tabular-nums whitespace-nowrap">
                      {dev.serialNumber}
                    </p>
                    <p className="text-[11px] text-[#6B7280]">{dev.location}</p>
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <DeviceStatusBadge status={dev.status} />
                  </td>
                  <td className="px-3 py-3.5 font-mono text-[11px] text-[#6B7280] tabular-nums whitespace-nowrap">
                    <p>
                      <span className="font-sans text-[#6B7280]">Seen: </span>
                      <span className="text-[#0D1117]">{formatEATDateTime(dev.lastSeen)}</span>
                    </p>
                    <p className="mt-0.5">
                      <span className="font-sans text-[#6B7280]">Punch: </span>
                      <span>{formatEATDateTime(dev.lastPunchAt)}</span>
                    </p>
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    <ActiveStatusBadge status={dev.active ? 'ACTIVE' : 'INACTIVE'} />
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/dashboard/devices/${dev.id}`}
                        className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA]"
                      >
                        <Eye className="h-3 w-3 text-[#6B7280]" />
                        <span>Details</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEdit(dev)}
                        className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA]"
                      >
                        <Edit3 className="h-3 w-3 text-[#6B7280]" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register / Edit Device Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDevice ? `Edit ${editingDevice.name}` : 'Register Attendance Device'}
        description="Configure terminal metadata for punch ingestion attribution."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dev-name" className="block text-xs font-medium text-[#0D1117]">
                Device Name
              </label>
              <input
                id="dev-name"
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Conference Wing Terminal"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="dev-model" className="block text-xs font-medium text-[#0D1117]">
                Terminal Model
              </label>
              <input
                id="dev-model"
                type="text"
                value={formModel}
                onChange={(e) => setFormModel(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dev-serial" className="block text-xs font-medium text-[#0D1117]">
                Serial Number (Demo)
              </label>
              <input
                id="dev-serial"
                type="text"
                value={formSerial}
                onChange={(e) => setFormSerial(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="dev-ip" className="block text-xs font-medium text-[#0D1117]">
                Last Known IP (Demo)
              </label>
              <input
                id="dev-ip"
                type="text"
                value={formIp}
                onChange={(e) => setFormIp(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="dev-loc" className="block text-xs font-medium text-[#0D1117]">
              Location
            </label>
            <input
              id="dev-loc"
              type="text"
              value={formLocation}
              onChange={(e) => setFormLocation(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dev-tz" className="block text-xs font-medium text-[#0D1117]">
                Timezone
              </label>
              <select
                id="dev-tz"
                value={formTimezone}
                onChange={(e) => setFormTimezone(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
              >
                <option value="Africa/Nairobi">Africa/Nairobi (EAT, UTC+3)</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0D1117] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="h-4 w-4 rounded border-[#E5E7EB] text-[#2563EB]"
                />
                <span>Device Active for Ingestion</span>
              </label>
            </div>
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
              {editingDevice ? 'Save Device' : 'Register Device'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
