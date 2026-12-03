import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Cpu, History, Settings2 } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { ActiveStatusBadge, DeviceStatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppData } from '../../store/AppDataContext';
import { formatEATDateTime } from '../../utils/attendanceCalculations';

export const DeviceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const { devices, updateDevice } = useAppData();

  const device = devices.find((d) => d.id === id);
  const [timezone, setTimezone] = useState(device?.timezone ?? 'Africa/Nairobi');
  const [active, setActive] = useState(device?.active ?? true);

  if (!device) {
    return (
      <div className="rounded-lg border border-[#E5E7EB] bg-white p-8 text-center">
        <h1 className="text-lg font-semibold text-[#0D1117]">Device not found</h1>
        <Link
          to="/dashboard/devices"
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Devices</span>
        </Link>
      </div>
    );
  }

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateDevice(device.id, { timezone, active });
    showToast('Device configuration updated', {
      description: `${device.name} timezone & active status saved.`,
    });
  };

  return (
    <div>
      <PageHeader
        title={device.name}
        description={`${device.model} · ${device.location}`}
        breadcrumbs={[
          { label: 'Overview', to: '/dashboard' },
          { label: 'Devices', to: '/dashboard/devices' },
          { label: device.name },
        ]}
        meta={
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#6B7280]">
            <DeviceStatusBadge status={device.status} />
            <ActiveStatusBadge status={device.active ? 'ACTIVE' : 'INACTIVE'} />
            <span className="font-mono">{device.serialNumber}</span>
          </div>
        }
      />

      {device.status === 'OFFLINE' && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/80 p-4 text-xs">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
          <div>
            <p className="font-semibold text-[#0D1117]">
              Terminal Communication Interrupted
            </p>
            <p className="mt-1 text-[#374151]">
              This biometric terminal has not reported a heartbeat since{' '}
              <span className="font-mono font-medium">{formatEATDateTime(device.lastSeen)}</span>.
              The attendance dashboard API remains operational; verify LAN cabling and terminal power at {device.location}.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Overview */}
        <section className="lg:col-span-5 rounded-lg border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
            <Cpu className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-sm font-semibold text-[#0D1117]">Terminal Overview</h2>
          </div>
          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex justify-between border-b border-[#E5E7EB] pb-2">
              <dt className="text-[#6B7280]">Model</dt>
              <dd className="font-medium text-[#0D1117]">{device.model}</dd>
            </div>
            <div className="flex justify-between border-b border-[#E5E7EB] pb-2">
              <dt className="text-[#6B7280]">Serial Number</dt>
              <dd className="font-mono text-[#0D1117]">{device.serialNumber}</dd>
            </div>
            <div className="flex justify-between border-b border-[#E5E7EB] pb-2">
              <dt className="text-[#6B7280]">Last Known IP</dt>
              <dd className="font-mono text-[#0D1117]">{device.lastKnownIp}</dd>
            </div>
            <div className="flex justify-between border-b border-[#E5E7EB] pb-2">
              <dt className="text-[#6B7280]">Firmware</dt>
              <dd className="font-mono text-[#0D1117]">{device.firmwareVersion}</dd>
            </div>
            <div className="flex justify-between border-b border-[#E5E7EB] pb-2">
              <dt className="text-[#6B7280]">Last Seen</dt>
              <dd className="font-mono text-[#0D1117] tabular-nums">
                {formatEATDateTime(device.lastSeen)}
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#E5E7EB] pb-2">
              <dt className="text-[#6B7280]">Last Punch Received</dt>
              <dd className="font-mono text-[#0D1117] tabular-nums">
                {formatEATDateTime(device.lastPunchAt)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6B7280]">Configured Timezone</dt>
              <dd className="font-mono text-[#0D1117]">{device.timezone}</dd>
            </div>
          </dl>

          {/* Configuration Form */}
          <form onSubmit={handleSaveConfig} className="mt-6 border-t border-[#E5E7EB] pt-5 space-y-4">
            <div className="flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-[#6B7280]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Device Configuration
              </h3>
            </div>
            <div>
              <label htmlFor="cfg-tz" className="block text-xs font-medium text-[#0D1117]">
                Device Timezone
              </label>
              <select
                id="cfg-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs"
              >
                <option value="Africa/Nairobi">Africa/Nairobi (EAT, UTC+3)</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#0D1117]">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-[#E5E7EB] text-[#2563EB]"
              />
              <span>Terminal Active</span>
            </label>
            <button
              type="submit"
              className="w-full rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Save Configuration
            </button>
          </form>
        </section>

        {/* Communication History */}
        <section className="lg:col-span-7 rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#6B7280]" />
              <h2 className="text-sm font-semibold text-[#0D1117]">Communication History</h2>
            </div>
            <span className="text-xs text-[#6B7280] shrink-0">Demo ingestion log</span>
          </div>
          <div className="divide-y divide-[#E5E7EB]">
            {device.communicationLogs.map((log) => (
              <div key={log.id} className="flex flex-col gap-1.5 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-5 text-xs">
                <div>
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      log.type === 'CONNECTION_LOST'
                        ? 'text-[#DC2626]'
                        : log.type === 'PUNCH_BATCH'
                        ? 'text-[#2563EB]'
                        : 'text-[#16A34A]'
                    }`}
                  >
                    {log.type}
                  </span>
                  <p className="mt-1 text-[#0D1117]">{log.message}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-[#6B7280] tabular-nums">
                  {formatEATDateTime(log.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
