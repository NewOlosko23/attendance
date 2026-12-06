import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  AttendanceSession,
  AuditActionType,
  AuditLogEntry,
  DashboardUser,
  Department,
  Device,
  Employee,
  NotificationItem,
  Punch,
  PunchAdjustment,
  Shift,
} from '../types/attendance';
import { initialDepartments } from '../data/mockDepartments';
import { initialShifts } from '../data/mockShifts';
import { initialEmployees } from '../data/mockEmployees';
import { initialDevices } from '../data/mockDevices';
import { initialAdjustments, initialPunches } from '../data/mockPunches';
import { initialUsers } from '../data/mockUsers';
import { initialAuditLogs } from '../data/mockAuditLogs';
import { initialNotifications } from '../data/mockNotifications';
import { initialSettings } from '../data/mockSettings';
import { mockAttendanceService } from '../services/mockAttendanceService';
import {
  isOvernightShift,
  MOCK_NOW_ISO,
} from '../utils/attendanceCalculations';

const STORAGE_KEY = 'employee_attendance_demo_state_v2';

interface PersistedState {
  currentUserId: string | null;
  departments: Department[];
  shifts: Shift[];
  employees: Employee[];
  devices: Device[];
  punches: Punch[];
  adjustments: PunchAdjustment[];
  users: DashboardUser[];
  auditLogs: AuditLogEntry[];
  notifications: NotificationItem[];
  settings: AppSettings;
}

function getDefaultPersistedState(): PersistedState {
  return {
    currentUserId: null,
    departments: initialDepartments,
    shifts: initialShifts,
    employees: initialEmployees,
    devices: initialDevices,
    punches: initialPunches,
    adjustments: initialAdjustments,
    users: initialUsers,
    auditLogs: initialAuditLogs,
    notifications: initialNotifications,
    settings: initialSettings,
  };
}

function loadInitialState(): PersistedState {
  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const defaults = getDefaultPersistedState();
      return isAutostart ? { ...defaults, currentUserId: 'usr-1' } : defaults;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const defaults = getDefaultPersistedState();
    const loadedUsers = Array.isArray(parsed.users)
      ? parsed.users
          .filter((u) => u && u.role === 'ADMIN')
          .map(({ id, fullName, email, status, lastLogin }) => ({
            id,
            fullName: fullName === 'Grace Muthoni' ? 'Francis Oloo' : fullName,
            email: email.replace(/@savannacrest\.co\.ke$/i, '@abila.co.ke'),
            role: 'ADMIN' as const,
            status,
            lastLogin,
          }))
      : defaults.users;
    const validUsers = loadedUsers.length > 0 ? loadedUsers : defaults.users;
    const validUserId =
      parsed.currentUserId && validUsers.some((u) => u.id === parsed.currentUserId && u.status === 'ACTIVE')
        ? parsed.currentUserId
        : isAutostart
        ? 'usr-1'
        : null;
    const loadedSettings = parsed.settings
      ? {
          ...defaults.settings,
          ...parsed.settings,
          organisationName:
            parsed.settings.organisationName === 'Savanna Crest Hotel — Nairobi'
              ? defaults.settings.organisationName
              : parsed.settings.organisationName,
        }
      : defaults.settings;
    const loadedDevices = Array.isArray(parsed.devices)
      ? parsed.devices.map((d) => ({
          ...d,
          location: d.location.replace(/^Main Hotel\s*—/i, 'Abila Kamwalimu —'),
        }))
      : defaults.devices;
    const loadedEmployees = Array.isArray(parsed.employees)
      ? parsed.employees.map((e) => ({
          ...e,
          fullName: e.fullName === 'Grace Muthoni' ? 'Francis Oloo' : e.fullName,
        }))
      : defaults.employees;
    const loadedDepartments = Array.isArray(parsed.departments)
      ? parsed.departments.map((d) => ({
          ...d,
          managerName: d.managerName === 'Grace Muthoni' ? 'Francis Oloo' : d.managerName,
        }))
      : defaults.departments;
    const loadedAuditLogs = Array.isArray(parsed.auditLogs)
      ? parsed.auditLogs.map((a) => ({
          ...a,
          userName: a.userName === 'Grace Muthoni' ? 'Francis Oloo' : a.userName,
        }))
      : defaults.auditLogs;
    const loadedAdjustments = Array.isArray(parsed.adjustments)
      ? parsed.adjustments.map((adj) => ({
          ...adj,
          createdByName: adj.createdByName === 'Grace Muthoni' ? 'Francis Oloo' : adj.createdByName,
        }))
      : defaults.adjustments;

    return {
      ...defaults,
      ...parsed,
      users: validUsers,
      settings: loadedSettings,
      devices: loadedDevices,
      employees: loadedEmployees,
      departments: loadedDepartments,
      auditLogs: loadedAuditLogs,
      adjustments: loadedAdjustments,
      currentUserId: validUserId,
    };
  } catch {
    const defaults = getDefaultPersistedState();
    return isAutostart ? { ...defaults, currentUserId: 'usr-1' } : defaults;
  }
}

export interface UnmappedPinSummary {
  devicePin: string;
  punchCount: number;
  lastPunchAt: string;
  deviceId: string;
  deviceName: string;
  verificationMethod: string;
}

interface AppDataContextValue {
  currentUser: DashboardUser | null;
  departments: Department[];
  shifts: Shift[];
  employees: Employee[];
  devices: Device[];
  punches: Punch[];
  adjustments: PunchAdjustment[];
  sessions: AttendanceSession[];
  unmappedPins: UnmappedPinSummary[];
  users: DashboardUser[];
  auditLogs: AuditLogEntry[];
  notifications: NotificationItem[];
  settings: AppSettings;
  overviewMetrics: ReturnType<typeof mockAttendanceService.getOverviewMetrics>;
  liveSimulationEnabled: boolean;
  setLiveSimulationEnabled: (enabled: boolean) => void;
  lastLiveUpdateAt: string;

  // Auth
  loginWithCredentials: (email: string, password: string) => { ok: boolean; error?: string };
  loginAsDemoUser: (userId?: string) => void;
  logout: () => void;

  // Workforce CRUD
  addEmployee: (input: Omit<Employee, 'id' | 'hiredAt'>) => Employee;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  mapUnmappedPinToEmployee: (devicePin: string, employeeId: string) => void;
  createEmployeeFromUnmappedPin: (
    devicePin: string,
    input: Omit<Employee, 'id' | 'hiredAt' | 'devicePin'>
  ) => Employee;

  // Departments CRUD
  addDepartment: (input: Omit<Department, 'id' | 'createdAt'>) => Department;
  updateDepartment: (id: string, patch: Partial<Department>) => void;

  // Shifts CRUD & Assignment
  addShift: (input: Omit<Shift, 'id' | 'isOvernight'>) => Shift;
  updateShift: (id: string, patch: Partial<Omit<Shift, 'isOvernight'>>) => void;
  assignEmployeesToShift: (shiftId: string, employeeIds: string[]) => void;

  // Adjustments
  addPunchAdjustment: (input: {
    employeeId: string;
    sessionDate: string;
    correctionType: 'ADD_PUNCH' | 'VOID_PUNCH';
    punchType?: 'CLOCK_IN' | 'CLOCK_OUT';
    adjustedTimestamp?: string;
    targetPunchId?: string;
    reason: string;
  }) => void;

  // Devices
  registerDevice: (
    input: Pick<Device, 'name' | 'model' | 'serialNumber' | 'location' | 'timezone' | 'lastKnownIp' | 'active'>
  ) => Device;
  updateDevice: (id: string, patch: Partial<Device>) => void;

  // Users
  addUser: (input: Omit<DashboardUser, 'id' | 'lastLogin'>) => DashboardUser;
  updateUser: (id: string, patch: Partial<DashboardUser>) => void;

  // Notifications & Settings
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearAllNotifications: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetDemoData: () => void;
  triggerSimulatedPunch: () => Punch | null;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [liveSimulationEnabled, setLiveSimulationEnabled] = useState<boolean>(true);
  const [lastLiveUpdateAt, setLastLiveUpdateAt] = useState<string>(MOCK_NOW_ISO);
  const [simClockOffsetSeconds, setSimClockOffsetSeconds] = useState<number>(0);

  // Persist changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [state]);

  // Handle ?autostart=1 convenience parameter for automated checks
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !state.currentUserId) {
      setState((prev) => ({ ...prev, currentUserId: 'usr-1' }));
    }
  }, [state.currentUserId]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId]
  );

  const appendAuditLog = useCallback(
    (
      prev: PersistedState,
      action: AuditActionType,
      affectedEntity: string,
      description: string,
      metadata?: Record<string, string | number | boolean>
    ): AuditLogEntry[] => {
      const actor = prev.users.find((u) => u.id === prev.currentUserId) ?? prev.users[0];
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        timestamp: new Date(new Date(MOCK_NOW_ISO).getTime() + simClockOffsetSeconds * 1000).toISOString(),
        userId: actor.id,
        userName: actor.fullName,
        userRole: actor.role,
        action,
        affectedEntity,
        description,
        metadata,
      };
      return [entry, ...prev.auditLogs];
    },
    [simClockOffsetSeconds]
  );

  const sessions = useMemo(
    () =>
      mockAttendanceService.deriveSessions({
        punches: state.punches,
        adjustments: state.adjustments,
        employees: state.employees,
        departments: state.departments,
        shifts: state.shifts,
        devices: state.devices,
      }),
    [state.punches, state.adjustments, state.employees, state.departments, state.shifts, state.devices]
  );

  const unmappedPins = useMemo<UnmappedPinSummary[]>(() => {
    const mappedSet = new Set(state.employees.map((e) => e.devicePin));
    const deviceById = new Map(state.devices.map((d) => [d.id, d]));
    const byPin = new Map<string, Punch[]>();

    for (const punch of state.punches) {
      if (!mappedSet.has(punch.devicePin)) {
        const list = byPin.get(punch.devicePin) ?? [];
        list.push(punch);
        byPin.set(punch.devicePin, list);
      }
    }

    return Array.from(byPin.entries())
      .map(([pin, list]) => {
        const sorted = [...list].sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        const latest = sorted[0];
        const dev = deviceById.get(latest.deviceId);
        return {
          devicePin: pin,
          punchCount: list.length,
          lastPunchAt: latest.timestamp,
          deviceId: latest.deviceId,
          deviceName: dev?.name ?? 'Biometric Terminal',
          verificationMethod: latest.verificationMethod,
        };
      })
      .sort((a, b) => new Date(b.lastPunchAt).getTime() - new Date(a.lastPunchAt).getTime());
  }, [state.employees, state.punches, state.devices]);

  const overviewMetrics = useMemo(
    () =>
      mockAttendanceService.getOverviewMetrics(
        sessions,
        state.employees,
        state.departments
      ),
    [sessions, state.employees, state.departments]
  );

  const loginWithCredentials = useCallback(
    (email: string, password: string): { ok: boolean; error?: string } => {
      const normalized = email.trim().toLowerCase();
      if (!normalized || !password.trim()) {
        return { ok: false, error: 'Email and password are required.' };
      }
      const matched = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!matched) {
        return { ok: false, error: 'Invalid email or password.' };
      }
      if (matched.status !== 'ACTIVE') {
        return { ok: false, error: 'This account is inactive. Contact an administrator.' };
      }
      if (password !== 'Abila2026!') {
        return { ok: false, error: 'Invalid email or password.' };
      }
      setState((prev) => ({ ...prev, currentUserId: matched.id }));
      return { ok: true };
    },
    [state.users]
  );

  const loginAsDemoUser = useCallback((userId = 'usr-1') => {
    setState((prev) => ({ ...prev, currentUserId: userId }));
  }, []);

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, currentUserId: null }));
  }, []);

  const addEmployee = useCallback(
    (input: Omit<Employee, 'id' | 'hiredAt'>): Employee => {
      const newEmp: Employee = {
        ...input,
        id: `emp-${Date.now()}`,
        hiredAt: '2026-12-03',
      };
      setState((prev) => ({
        ...prev,
        employees: [newEmp, ...prev.employees],
        auditLogs: appendAuditLog(
          prev,
          'EMPLOYEE_CREATED',
          `${newEmp.fullName} (PIN ${newEmp.devicePin})`,
          `Created employee record for ${newEmp.fullName} with device PIN ${newEmp.devicePin}.`,
          { employeeId: newEmp.id, devicePin: newEmp.devicePin }
        ),
      }));
      return newEmp;
    },
    [appendAuditLog]
  );

  const updateEmployee = useCallback(
    (id: string, patch: Partial<Employee>) => {
      setState((prev) => {
        const existing = prev.employees.find((e) => e.id === id);
        if (!existing) return prev;
        const updated = { ...existing, ...patch };
        return {
          ...prev,
          employees: prev.employees.map((e) => (e.id === id ? updated : e)),
          auditLogs: appendAuditLog(
            prev,
            'EMPLOYEE_UPDATED',
            `${updated.fullName} (PIN ${updated.devicePin})`,
            `Updated employee profile details for ${updated.fullName}.`,
            { employeeId: id }
          ),
        };
      });
    },
    [appendAuditLog]
  );

  const mapUnmappedPinToEmployee = useCallback(
    (devicePin: string, employeeId: string) => {
      setState((prev) => {
        const emp = prev.employees.find((e) => e.id === employeeId);
        if (!emp) return prev;
        return {
          ...prev,
          employees: prev.employees.map((e) =>
            e.id === employeeId ? { ...e, devicePin } : e
          ),
          auditLogs: appendAuditLog(
            prev,
            'PIN_MAPPED',
            `PIN ${devicePin} → ${emp.fullName}`,
            `Mapped unmapped terminal PIN ${devicePin} to employee ${emp.fullName}.`,
            { devicePin, employeeId }
          ),
        };
      });
    },
    [appendAuditLog]
  );

  const createEmployeeFromUnmappedPin = useCallback(
    (devicePin: string, input: Omit<Employee, 'id' | 'hiredAt' | 'devicePin'>): Employee => {
      const newEmp: Employee = {
        ...input,
        devicePin,
        id: `emp-${Date.now()}`,
        hiredAt: '2026-12-03',
      };
      setState((prev) => ({
        ...prev,
        employees: [newEmp, ...prev.employees],
        auditLogs: appendAuditLog(
          prev,
          'PIN_MAPPED',
          `PIN ${devicePin} → ${newEmp.fullName}`,
          `Created new employee ${newEmp.fullName} and mapped unmapped terminal PIN ${devicePin}.`,
          { devicePin, employeeId: newEmp.id }
        ),
      }));
      return newEmp;
    },
    [appendAuditLog]
  );

  const addDepartment = useCallback(
    (input: Omit<Department, 'id' | 'createdAt'>): Department => {
      const dept: Department = {
        ...input,
        id: `dept-${Date.now()}`,
        createdAt: MOCK_NOW_ISO,
      };
      setState((prev) => ({
        ...prev,
        departments: [...prev.departments, dept],
        auditLogs: appendAuditLog(
          prev,
          'DEPARTMENT_CREATED',
          dept.name,
          `Added department ${dept.name} (${dept.code}).`
        ),
      }));
      return dept;
    },
    [appendAuditLog]
  );

  const updateDepartment = useCallback(
    (id: string, patch: Partial<Department>) => {
      setState((prev) => {
        const existing = prev.departments.find((d) => d.id === id);
        if (!existing) return prev;
        const updated = { ...existing, ...patch };
        return {
          ...prev,
          departments: prev.departments.map((d) => (d.id === id ? updated : d)),
          auditLogs: appendAuditLog(
            prev,
            'DEPARTMENT_UPDATED',
            updated.name,
            `Updated department configuration for ${updated.name}.`
          ),
        };
      });
    },
    [appendAuditLog]
  );

  const addShift = useCallback(
    (input: Omit<Shift, 'id' | 'isOvernight'>): Shift => {
      const shift: Shift = {
        ...input,
        id: `shift-${Date.now()}`,
        isOvernight: isOvernightShift(input.startTime, input.endTime),
      };
      setState((prev) => ({
        ...prev,
        shifts: [...prev.shifts, shift],
        auditLogs: appendAuditLog(
          prev,
          'SHIFT_CREATED',
          `${shift.name} (${shift.startTime}–${shift.endTime})`,
          `Created shift "${shift.name}" with ${shift.graceMinutes}m grace period.${
            shift.isOvernight ? ' Overnight midnight crossover enabled.' : ''
          }`
        ),
      }));
      return shift;
    },
    [appendAuditLog]
  );

  const updateShift = useCallback(
    (id: string, patch: Partial<Omit<Shift, 'isOvernight'>>) => {
      setState((prev) => {
        const existing = prev.shifts.find((s) => s.id === id);
        if (!existing) return prev;
        const startTime = patch.startTime ?? existing.startTime;
        const endTime = patch.endTime ?? existing.endTime;
        const updated: Shift = {
          ...existing,
          ...patch,
          startTime,
          endTime,
          isOvernight: isOvernightShift(startTime, endTime),
        };
        return {
          ...prev,
          shifts: prev.shifts.map((s) => (s.id === id ? updated : s)),
          auditLogs: appendAuditLog(
            prev,
            'SHIFT_UPDATED',
            `${updated.name} (${updated.startTime}–${updated.endTime})`,
            `Updated shift configuration for "${updated.name}".`
          ),
        };
      });
    },
    [appendAuditLog]
  );

  const assignEmployeesToShift = useCallback(
    (shiftId: string, employeeIds: string[]) => {
      setState((prev) => {
        const shift = prev.shifts.find((s) => s.id === shiftId);
        if (!shift) return prev;
        const selected = new Set(employeeIds);
        return {
          ...prev,
          employees: prev.employees.map((emp) => {
            if (selected.has(emp.id)) {
              return { ...emp, shiftId };
            }
            if (emp.shiftId === shiftId && !selected.has(emp.id)) {
              return { ...emp, shiftId: null };
            }
            return emp;
          }),
          auditLogs: appendAuditLog(
            prev,
            'SHIFT_ASSIGNED',
            shift.name,
            `Updated employee shift assignments for "${shift.name}" (${employeeIds.length} assigned).`
          ),
        };
      });
    },
    [appendAuditLog]
  );

  const addPunchAdjustment = useCallback(
    (input: {
      employeeId: string;
      sessionDate: string;
      correctionType: 'ADD_PUNCH' | 'VOID_PUNCH';
      punchType?: 'CLOCK_IN' | 'CLOCK_OUT';
      adjustedTimestamp?: string;
      targetPunchId?: string;
      reason: string;
    }) => {
      setState((prev) => {
        const actor = prev.users.find((u) => u.id === prev.currentUserId) ?? prev.users[0];
        const emp = prev.employees.find((e) => e.id === input.employeeId);
        const adj: PunchAdjustment = {
          id: `adj-${Date.now()}`,
          employeeId: input.employeeId,
          sessionDate: input.sessionDate,
          correctionType: input.correctionType,
          punchType: input.punchType,
          adjustedTimestamp: input.adjustedTimestamp,
          targetPunchId: input.targetPunchId,
          reason: input.reason,
          createdByUserId: actor.id,
          createdByName: actor.fullName,
          createdAt: MOCK_NOW_ISO,
        };
        const actionType: AuditActionType =
          input.correctionType === 'ADD_PUNCH' ? 'ADJUSTMENT_ADDED' : 'ADJUSTMENT_VOIDED';
        return {
          ...prev,
          adjustments: [adj, ...prev.adjustments],
          auditLogs: appendAuditLog(
            prev,
            actionType,
            `${emp?.fullName ?? input.employeeId} · ${input.sessionDate}`,
            `${
              input.correctionType === 'ADD_PUNCH'
                ? `Added audited ${input.punchType === 'CLOCK_OUT' ? 'Clock Out' : 'Clock In'} adjustment`
                : 'Voided raw punch via audited adjustment'
            }: ${input.reason}`,
            { employeeId: input.employeeId, sessionDate: input.sessionDate }
          ),
        };
      });
    },
    [appendAuditLog]
  );

  const registerDevice = useCallback(
    (
      input: Pick<
        Device,
        'name' | 'model' | 'serialNumber' | 'location' | 'timezone' | 'lastKnownIp' | 'active'
      >
    ): Device => {
      const dev: Device = {
        ...input,
        id: `dev-${Date.now()}`,
        status: 'ONLINE',
        lastSeen: MOCK_NOW_ISO,
        lastPunchAt: MOCK_NOW_ISO,
        firmwareVersion: 'Ver 6.60 (Demo)',
        communicationLogs: [
          {
            id: `comm-${Date.now()}`,
            timestamp: MOCK_NOW_ISO,
            type: 'HEARTBEAT',
            message: 'Terminal registered in Employee Attendance directory (Demo).',
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        devices: [...prev.devices, dev],
        auditLogs: appendAuditLog(
          prev,
          'DEVICE_REGISTERED',
          `${dev.name} (${dev.serialNumber})`,
          `Registered ${dev.model} attendance terminal at ${dev.location}.`
        ),
      }));
      return dev;
    },
    [appendAuditLog]
  );

  const updateDevice = useCallback(
    (id: string, patch: Partial<Device>) => {
      setState((prev) => {
        const existing = prev.devices.find((d) => d.id === id);
        if (!existing) return prev;
        const updated = { ...existing, ...patch };
        return {
          ...prev,
          devices: prev.devices.map((d) => (d.id === id ? updated : d)),
          auditLogs: appendAuditLog(
            prev,
            'DEVICE_UPDATED',
            `${updated.name} (${updated.serialNumber})`,
            `Updated terminal settings for ${updated.name}.`
          ),
        };
      });
    },
    [appendAuditLog]
  );

  const addUser = useCallback(
    (input: Omit<DashboardUser, 'id' | 'lastLogin'>): DashboardUser => {
      const user: DashboardUser = {
        ...input,
        id: `usr-${Date.now()}`,
        lastLogin: 'Never',
      };
      setState((prev) => ({
        ...prev,
        users: [...prev.users, user],
        auditLogs: appendAuditLog(
          prev,
          'USER_CREATED',
          `${user.fullName} (${user.role})`,
          `Created ${user.role} dashboard account for ${user.email}.`
        ),
      }));
      return user;
    },
    [appendAuditLog]
  );

  const updateUser = useCallback(
    (id: string, patch: Partial<DashboardUser>) => {
      setState((prev) => {
        const existing = prev.users.find((u) => u.id === id);
        if (!existing) return prev;
        const updated = { ...existing, ...patch };
        return {
          ...prev,
          users: prev.users.map((u) => (u.id === id ? updated : u)),
          auditLogs: appendAuditLog(
            prev,
            'USER_UPDATED',
            `${updated.fullName} (${updated.role})`,
            `Updated permissions/status for ${updated.fullName} (${updated.role}, ${updated.status}).`
          ),
        };
      });
    },
    [appendAuditLog]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = getDefaultPersistedState();
    setState((prev) => ({
      ...fresh,
      currentUserId: prev.currentUserId ?? 'usr-1',
    }));
    setSimClockOffsetSeconds(0);
    setLastLiveUpdateAt(MOCK_NOW_ISO);
  }, []);

  // Deterministic sequence of realistic simulated punches for demo live feed
  const triggerSimulatedPunch = useCallback((): Punch | null => {
    const candidatePins = [
      { pin: '1003', statusCode: 0 as const, method: 'Fingerprint' as const }, // Brian Kipchoge (Night Guest Relations)
      { pin: '1018', statusCode: 0 as const, method: 'Fingerprint' as const }, // Francis Kiplagat (Night Grill Chef)
      { pin: '1026', statusCode: 0 as const, method: 'Fingerprint' as const }, // Miriam Kendi (Night Room Service)
      { pin: '1055', statusCode: 0 as const, method: 'Fingerprint' as const }, // Unmapped PIN 1055
      { pin: '1020', statusCode: 0 as const, method: 'PIN' as const }, // Benson Ochieng (Night Kitchen Steward)
    ];

    let created: Punch | null = null;
    setSimClockOffsetSeconds((sec) => sec + 47);

    setState((prev) => {
      const simCount = prev.punches.filter((p) => p.isSimulated).length;
      const nextCandidate = candidatePins[simCount % candidatePins.length];
      const nextTimeMs = new Date(MOCK_NOW_ISO).getTime() + (simCount + 1) * 47 * 1000;
      const d = new Date(nextTimeMs + 3 * 60 * 60 * 1000);
      const isoEAT = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(
        2,
        '0'
      )}-${String(d.getUTCDate()).padStart(2, '0')}T${String(d.getUTCHours()).padStart(
        2,
        '0'
      )}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(
        2,
        '0'
      )}+03:00`;

      created = {
        id: `punch-sim-${Date.now()}-${simCount}`,
        deviceId: 'dev-k40-main',
        devicePin: nextCandidate.pin,
        timestamp: isoEAT,
        statusCode: nextCandidate.statusCode,
        verificationMethod: nextCandidate.method,
        isSimulated: true,
      };
      setLastLiveUpdateAt(isoEAT);
      return {
        ...prev,
        punches: [...prev.punches, created],
      };
    });

    return created;
  }, []);

  const value: AppDataContextValue = {
    currentUser,
    departments: state.departments,
    shifts: state.shifts,
    employees: state.employees,
    devices: state.devices,
    punches: state.punches,
    adjustments: state.adjustments,
    sessions,
    unmappedPins,
    users: state.users,
    auditLogs: state.auditLogs,
    notifications: state.notifications,
    settings: state.settings,
    overviewMetrics,
    liveSimulationEnabled,
    setLiveSimulationEnabled,
    lastLiveUpdateAt,
    loginWithCredentials,
    loginAsDemoUser,
    logout,
    addEmployee,
    updateEmployee,
    mapUnmappedPinToEmployee,
    createEmployeeFromUnmappedPin,
    addDepartment,
    updateDepartment,
    addShift,
    updateShift,
    assignEmployeesToShift,
    addPunchAdjustment,
    registerDevice,
    updateDevice,
    addUser,
    updateUser,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
    updateSettings,
    resetDemoData,
    triggerSimulatedPunch,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}
