import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCheck,
  ChevronDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../../store/AppDataContext';
import { EmployeeAvatar } from '../ui/EmployeeAvatar';
import { formatEATTime } from '../../utils/attendanceCalculations';

interface TopbarProps {
  onOpenMobileMenu: () => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'Overview',
  live: 'Live Attendance',
  attendance: 'Attendance Records',
  timesheets: 'Timesheets',
  employees: 'Employees',
  departments: 'Departments',
  shifts: 'Shift Management',
  devices: 'Devices',
  users: 'User Management',
  'audit-log': 'Audit Log',
  settings: 'Settings',
};

export const Topbar: React.FC<TopbarProps> = ({
  onOpenMobileMenu,
  sidebarCollapsed = false,
  onToggleSidebar,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    currentUser,
    devices,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
    logout,
  } = useAppData();

  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const segments = location.pathname.split('/').filter(Boolean);
  const currentSectionKey = segments[1] ?? 'dashboard';
  const currentTitle = ROUTE_LABELS[currentSectionKey] ?? 'Workspace';
  const unreadCount = notifications.filter((n) => !n.read).length;
  const offlineCount = devices.filter((d) => d.status === 'OFFLINE').length;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-4 sm:px-6">
      {/* Left: Mobile toggle + Desktop sidebar toggle + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E7EB] text-[#374151] hover:bg-[#F7F8FA] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F7F8FA] hover:text-[#0D1117] transition-colors"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <Link
            to="/dashboard"
            className="hidden sm:inline text-[#6B7280] hover:text-[#0D1117] transition-colors whitespace-nowrap"
          >
            Employee Attendance
          </Link>
          <span className="hidden sm:inline text-[#D1D5DB]">/</span>
          <span className="truncate font-medium text-[#0D1117] whitespace-nowrap">
            {currentTitle}
          </span>
        </div>
      </div>

      {/* Right: Date, Terminal Context, Notifications, User */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="hidden xl:flex items-center gap-1.5 text-xs text-[#6B7280] whitespace-nowrap">
          <Calendar className="h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
          <span className="tabular-nums">Thu, 03 Dec 2026 · EAT</span>
        </div>

        <Link
          to="/dashboard/devices"
          className={`hidden md:inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
            offlineCount > 0
              ? 'border-amber-200 bg-amber-50 text-[#D97706] hover:bg-amber-100/70'
              : 'border-emerald-200 bg-emerald-50 text-[#16A34A] hover:bg-emerald-100/70'
          }`}
        >
          {offlineCount > 0 && <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>
            {offlineCount > 0
              ? `${offlineCount} Terminal Offline`
              : `${devices.length} Terminals Online`}
          </span>
        </Link>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setUserOpen(false);
            }}
            aria-label={`Notifications (${unreadCount} unread)`}
            aria-expanded={notifOpen}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F7F8FA] transition-colors"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-semibold text-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="fixed inset-x-3 top-[68px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-lg border border-[#E5E7EB] bg-white shadow-xl z-50">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
                <div>
                  <h3 className="text-xs font-semibold text-[#0D1117]">Notifications</h3>
                  <p className="text-[11px] text-[#6B7280] tabular-nums">
                    {unreadCount} unread alerts
                  </p>
                </div>
                {notifications.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] hover:text-blue-700"
                    >
                      <CheckCheck className="h-3 w-3" />
                      <span>Mark read</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearAllNotifications}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B7280] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Clear</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-[#E5E7EB]">
                {notifications.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <Bell className="mx-auto h-6 w-6 text-[#9CA3AF]" />
                    <p className="mt-2 text-xs font-medium text-[#0D1117]">
                      All caught up
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B7280]">
                      No pending attendance or terminal notifications.
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(item.id);
                        setNotifOpen(false);
                        navigate(item.linkTo);
                        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
                      }}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-[#F7F8FA] transition-colors ${
                        item.read ? 'opacity-70' : 'bg-blue-50/25'
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          item.severity === 'error'
                            ? 'bg-[#DC2626]'
                            : item.severity === 'warning'
                            ? 'bg-[#D97706]'
                            : 'bg-[#2563EB]'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-medium text-[#0D1117]">
                            {item.title}
                          </p>
                          <span className="shrink-0 font-mono text-[10px] text-[#6B7280] tabular-nums">
                            {formatEATTime(item.timestamp)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#6B7280] line-clamp-2">
                          {item.message}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Dropdown */}
        <div className="relative" ref={userRef}>
          <button
            type="button"
            onClick={() => {
              setUserOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-label="User account options"
            aria-expanded={userOpen}
            className="flex items-center gap-2 rounded-md border border-[#E5E7EB] bg-white py-1 pl-1.5 pr-2.5 hover:bg-[#F7F8FA] transition-colors"
          >
            <EmployeeAvatar name={currentUser?.fullName ?? 'Francis Oloo'} size="sm" />
            <span className="hidden sm:inline text-xs font-medium text-[#0D1117] whitespace-nowrap">
              {currentUser?.fullName ?? 'Francis Oloo'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
          </button>

          {userOpen && (
            <div className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-lg border border-[#E5E7EB] bg-white p-1.5 shadow-xl z-50">
              <div className="border-b border-[#E5E7EB] px-3 py-2">
                <p className="text-xs font-semibold text-[#0D1117]">
                  {currentUser?.fullName}
                </p>
                <p className="text-[11px] text-[#6B7280] truncate">{currentUser?.email}</p>
                <p className="mt-1 text-[10px] font-medium text-[#2563EB]">
                  Administrator
                </p>
              </div>
              <div className="pt-1">
                <Link
                  to="/dashboard/settings"
                  onClick={() => setUserOpen(false)}
                  className="flex w-full items-center gap-2 rounded px-3 py-1.5 text-xs text-[#374151] hover:bg-[#F7F8FA]"
                >
                  <span>Account & Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setUserOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="flex w-full items-center gap-2 rounded px-3 py-1.5 text-xs text-[#DC2626] hover:bg-red-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
