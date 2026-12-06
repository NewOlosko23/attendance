import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AppDataProvider, useAppData } from './store/AppDataContext';
import { ToastProvider } from './components/ui/ToastProvider';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { OverviewPage } from './pages/dashboard/OverviewPage';
import { LiveAttendancePage } from './pages/dashboard/LiveAttendancePage';
import { AttendanceRecordsPage } from './pages/dashboard/AttendanceRecordsPage';
import { TimesheetsPage } from './pages/dashboard/TimesheetsPage';
import { EmployeesPage } from './pages/dashboard/EmployeesPage';
import { EmployeeDetailPage } from './pages/dashboard/EmployeeDetailPage';
import { DepartmentsPage } from './pages/dashboard/DepartmentsPage';
import { ShiftsPage } from './pages/dashboard/ShiftsPage';
import { DevicesPage } from './pages/dashboard/DevicesPage';
import { DeviceDetailPage } from './pages/dashboard/DeviceDetailPage';
import { UsersPage } from './pages/dashboard/UsersPage';
import { AuditLogPage } from './pages/dashboard/AuditLogPage';
import { SettingsPage } from './pages/dashboard/SettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';

const ScrollToTop: React.FC = () => {
  const { pathname, hash } = useLocation();

  React.useLayoutEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, hash]);

  return null;
};

const RootRedirect: React.FC = () => {
  const location = useLocation();
  const { currentUser } = useAppData();
  const params = new URLSearchParams(location.search);
  if (params.get('autostart') === '1' || currentUser) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppDataProvider>
        <ToastProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              <Route path="/dashboard" element={<DashboardLayout />}>
                <Route index element={<OverviewPage />} />
                <Route path="live" element={<LiveAttendancePage />} />
                <Route path="attendance" element={<AttendanceRecordsPage />} />
                <Route path="timesheets" element={<TimesheetsPage />} />
                <Route path="employees" element={<EmployeesPage />} />
                <Route path="employees/:id" element={<EmployeeDetailPage />} />
                <Route path="departments" element={<DepartmentsPage />} />
                <Route path="shifts" element={<ShiftsPage />} />
                <Route path="devices" element={<DevicesPage />} />
                <Route path="devices/:id" element={<DeviceDetailPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="audit-log" element={<AuditLogPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AppDataProvider>
    </MotionConfig>
  );
}
