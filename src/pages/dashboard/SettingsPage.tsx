import React, { useState } from 'react';
import { Clock, Cpu, Database, RotateCcw, Settings, Shield } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/ToastProvider';
import { useAppData } from '../../store/AppDataContext';

type SettingsTab = 'general' | 'rules' | 'devices' | 'retention' | 'security';

export const SettingsPage: React.FC = () => {
  const { showToast } = useToast();
  const { currentUser, settings, updateSettings, resetDemoData } = useAppData();

  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [draft, setDraft] = useState(settings);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(draft);
    showToast('Preferences saved locally', {
      description: 'Updated demonstration configuration settings.',
    });
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPwd || newPwd.length < 8 || newPwd !== confirmPwd) {
      showToast('Validation check', {
        description: 'Ensure current password is entered and new passwords match (min 8 chars).',
        variant: 'error',
      });
      return;
    }
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    showToast('Password updated (Demo)', {
      description: 'Simulated local credential update completed.',
    });
  };

  const navItems: Array<{ id: SettingsTab; label: string; icon: React.FC<{ className?: string }> }> =
    [
      { id: 'general', label: 'General', icon: Settings },
      { id: 'rules', label: 'Attendance Rules', icon: Clock },
      { id: 'devices', label: 'Devices', icon: Cpu },
      { id: 'retention', label: 'Data & Retention', icon: Database },
      { id: 'security', label: 'Account & Security', icon: Shield },
    ];

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Configure local demonstration preferences, attendance rule guidance, and account security."
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Settings' }]}
        secondaryActions={
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-medium text-[#0D1117] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#6B7280]" />
            <span>Reset Demo Dataset</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Vertical / Wrapped Navigation */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="Settings sections"
            className="flex flex-wrap lg:flex-col gap-1 rounded-lg border border-[#E5E7EB] bg-white p-2"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#2563EB]/10 text-[#2563EB]'
                      : 'text-[#374151] hover:bg-[#F7F8FA]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Settings Panel */}
        <div className="lg:col-span-9 rounded-lg border border-[#E5E7EB] bg-white p-4 sm:p-6">
          {activeTab === 'general' && (
            <form onSubmit={handleSaveSettings} className="space-y-5 max-w-xl">
              <div>
                <h2 className="text-base font-semibold text-[#0D1117]">General Organisation</h2>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Local demonstration preferences. Backend API persistence will supersede these fields when connected.
                </p>
              </div>
              <div>
                <label htmlFor="set-prod" className="block text-xs font-medium text-[#0D1117]">
                  Product Name
                </label>
                <input
                  id="set-prod"
                  type="text"
                  disabled
                  value={draft.productName}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-sm text-[#6B7280]"
                />
              </div>
              <div>
                <label htmlFor="set-org" className="block text-xs font-medium text-[#0D1117]">
                  Organisation / Property Name
                </label>
                <input
                  id="set-org"
                  type="text"
                  value={draft.organisationName}
                  onChange={(e) => setDraft({ ...draft, organisationName: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="set-tz" className="block text-xs font-medium text-[#0D1117]">
                    Default Timezone
                  </label>
                  <select
                    id="set-tz"
                    value={draft.defaultTimezone}
                    onChange={(e) => setDraft({ ...draft, defaultTimezone: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs"
                  >
                    <option value="Africa/Nairobi">Africa/Nairobi (EAT)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="set-dfmt" className="block text-xs font-medium text-[#0D1117]">
                    Date Format
                  </label>
                  <select
                    id="set-dfmt"
                    value={draft.dateFormat}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        dateFormat: e.target.value as typeof draft.dateFormat,
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    <option value="MMM D, YYYY">MMM D, YYYY</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="set-tfmt" className="block text-xs font-medium text-[#0D1117]">
                    Time Format
                  </label>
                  <select
                    id="set-tfmt"
                    value={draft.timeFormat}
                    onChange={(e) =>
                      setDraft({ ...draft, timeFormat: e.target.value as '24h' | '12h' })
                    }
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs"
                  >
                    <option value="24h">24-hour (EAT)</option>
                    <option value="12h">12-hour (AM/PM)</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Save General Settings
              </button>
            </form>
          )}

          {activeTab === 'rules' && (
            <form onSubmit={handleSaveSettings} className="space-y-5 max-w-xl">
              <div>
                <h2 className="text-base font-semibold text-[#0D1117]">Attendance Rules</h2>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Session derivation rules used in the frontend calculation engine. Terminal status codes act as hints only.
                </p>
              </div>
              <div>
                <label htmlFor="set-pair" className="block text-xs font-medium text-[#0D1117]">
                  Punch Pairing Method
                </label>
                <select
                  id="set-pair"
                  value={draft.punchPairingMethod}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      punchPairingMethod: e.target.value as typeof draft.punchPairingMethod,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
                >
                  <option value="SHIFT_WINDOW_PAIRING">
                    Shift-Window Pairing (supports overnight crossover)
                  </option>
                  <option value="FIRST_IN_LAST_OUT">First In / Last Out per calendar day</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="set-grace" className="block text-xs font-medium text-[#0D1117]">
                    Default Grace Period (minutes)
                  </label>
                  <input
                    id="set-grace"
                    type="number"
                    value={draft.defaultGraceMinutes}
                    onChange={(e) =>
                      setDraft({ ...draft, defaultGraceMinutes: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="set-cutoff" className="block text-xs font-medium text-[#0D1117]">
                    Overnight Cutoff Hour (EAT)
                  </label>
                  <input
                    id="set-cutoff"
                    type="number"
                    min={6}
                    max={12}
                    value={draft.overnightShiftCutoffHour}
                    onChange={(e) =>
                      setDraft({ ...draft, overnightShiftCutoffHour: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div className="rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-3.5 text-xs text-[#374151]">
                Missing clock-outs are flagged after shift end + 90 minutes without overwriting raw punches. Corrections require an audited adjustment entry.
              </div>
              <button
                type="submit"
                className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Save Attendance Rules
              </button>
            </form>
          )}

          {activeTab === 'devices' && (
            <form onSubmit={handleSaveSettings} className="space-y-5 max-w-xl">
              <div>
                <h2 className="text-base font-semibold text-[#0D1117]">Terminal Monitoring</h2>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Configure heartbeat expectations for biometric attendance terminals.
                </p>
              </div>
              <div>
                <label htmlFor="set-off" className="block text-xs font-medium text-[#0D1117]">
                  Offline Warning Threshold (minutes)
                </label>
                <input
                  id="set-off"
                  type="number"
                  min={1}
                  max={60}
                  value={draft.deviceOfflineThresholdMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      deviceOfflineThresholdMinutes: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-4 text-xs space-y-1.5 text-[#374151]">
                <p className="font-semibold text-[#0D1117]">Device Timezone Guidance</p>
                <p>
                  Ensure each biometric terminal is configured to <span className="font-mono">UTC+03:00 (Africa/Nairobi)</span> with NTP enabled so ingested punch timestamps align directly with hotel shift windows.
                </p>
              </div>
              <button
                type="submit"
                className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Save Terminal Settings
              </button>
            </form>
          )}

          {activeTab === 'retention' && (
            <div className="space-y-5 max-w-xl">
              <div>
                <h2 className="text-base font-semibold text-[#0D1117]">Data & Retention Policy</h2>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Informational retention schedule for derived sessions and immutable raw terminal logs.
                </p>
              </div>
              <dl className="divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] text-xs">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between px-4 py-3">
                  <dt className="text-[#6B7280]">Derived Attendance Sessions</dt>
                  <dd className="font-mono font-semibold text-[#0D1117]">
                    {draft.attendanceRetentionDays} days (3 years)
                  </dd>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between px-4 py-3">
                  <dt className="text-[#6B7280]">Immutable Raw Terminal Punches</dt>
                  <dd className="font-mono font-semibold text-[#0D1117]">
                    {draft.rawLogRetentionDays} days (5 years)
                  </dd>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between px-4 py-3">
                  <dt className="text-[#6B7280]">Manual Adjustment Audit Trail</dt>
                  <dd className="font-mono font-semibold text-[#0D1117]">Permanent / Immutable</dd>
                </div>
              </dl>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h2 className="text-base font-semibold text-[#0D1117]">Account & Security</h2>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Active demonstration session details and simulated password update.
                </p>
              </div>
              <dl className="divide-y divide-[#E5E7EB] rounded-lg border border-[#E5E7EB] text-xs">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between px-4 py-3">
                  <dt className="text-[#6B7280]">Signed In As</dt>
                  <dd className="font-medium text-[#0D1117]">{currentUser?.fullName}</dd>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between px-4 py-3">
                  <dt className="text-[#6B7280]">Email</dt>
                  <dd className="text-[#0D1117] break-all">{currentUser?.email}</dd>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between px-4 py-3">
                  <dt className="text-[#6B7280]">Role</dt>
                  <dd className="font-mono font-medium text-[#2563EB]">{currentUser?.role}</dd>
                </div>
              </dl>

              <form onSubmit={handleUpdatePassword} className="space-y-3 border-t border-[#E5E7EB] pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Change Password (Demo)
                </h3>
                <div>
                  <label htmlFor="sec-cur" className="block text-xs font-medium text-[#0D1117]">
                    Current Password
                  </label>
                  <input
                    id="sec-cur"
                    type="password"
                    value={currentPwd}
                    onChange={(e) => setCurrentPwd(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="sec-new" className="block text-xs font-medium text-[#0D1117]">
                      New Password
                    </label>
                    <input
                      id="sec-new"
                      type="password"
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="sec-conf" className="block text-xs font-medium text-[#0D1117]">
                      Confirm New Password
                    </label>
                    <input
                      id="sec-conf"
                      type="password"
                      value={confirmPwd}
                      onChange={(e) => setConfirmPwd(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-md bg-[#0D1117] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          showToast('Demo dataset restored', {
            description: 'All mock employees, punches, shifts, and logs reset to baseline.',
          });
        }}
        title="Reset Demonstration Dataset"
        description="Restore all mock employees, shifts, manual adjustments, and audit logs back to their initial baseline state?"
        confirmLabel="Reset Dataset"
        variant="danger"
      />
    </div>
  );
};
