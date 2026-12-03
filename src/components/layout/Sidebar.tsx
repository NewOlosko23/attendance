import React from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Cpu,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  Settings,
  Users,
  UserCog,
  X,
} from 'lucide-react';
import { AvodalBrand } from './AvodalBrand';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  end?: boolean;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'WORKSPACE',
    items: [
      { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
      { label: 'Live Attendance', to: '/dashboard/live', icon: Activity },
      { label: 'Attendance Records', to: '/dashboard/attendance', icon: ClipboardList },
      { label: 'Timesheets', to: '/dashboard/timesheets', icon: FileSpreadsheet },
    ],
  },
  {
    title: 'WORKFORCE',
    items: [
      { label: 'Employees', to: '/dashboard/employees', icon: Users },
      { label: 'Departments', to: '/dashboard/departments', icon: Building2 },
      { label: 'Shift Management', to: '/dashboard/shifts', icon: Clock },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { label: 'Devices', to: '/dashboard/devices', icon: Cpu },
      { label: 'User Management', to: '/dashboard/users', icon: UserCog },
      { label: 'Audit Log', to: '/dashboard/audit-log', icon: History },
      { label: 'Settings', to: '/dashboard/settings', icon: Settings },
    ],
  },
];

interface TooltipState {
  id: string;
  label: string;
  top: number;
  left: number;
}

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const [tooltip, setTooltip] = React.useState<TooltipState | null>(null);

  const showTooltip = React.useCallback((id: string, label: string, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    setTooltip({
      id,
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  }, []);

  const hideTooltip = React.useCallback(() => {
    setTooltip(null);
  }, []);

  React.useEffect(() => {
    if (!collapsed) {
      setTooltip(null);
    }
  }, [collapsed]);

  React.useEffect(() => {
    if (!tooltip) return;
    const clear = () => setTooltip(null);
    window.addEventListener('resize', clear);
    return () => window.removeEventListener('resize', clear);
  }, [tooltip]);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const renderSidebarBody = (isMobile: boolean) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-[#0D1117] text-slate-200 select-none">
        {/* Branding Header */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-white/10 px-4 ${
            isCompact ? 'justify-center' : 'justify-between'
          }`}
        >
          <NavLink
            to="/dashboard"
            onClick={() => {
              hideTooltip();
              onCloseMobile();
            }}
            onMouseEnter={(e) =>
              isCompact && showTooltip('brand-home', 'Employee Attendance', e.currentTarget)
            }
            onMouseLeave={hideTooltip}
            onFocus={(e) =>
              isCompact && showTooltip('brand-home', 'Employee Attendance', e.currentTarget)
            }
            onBlur={hideTooltip}
            aria-label={isCompact ? 'Employee Attendance' : undefined}
            aria-describedby={
              isCompact && tooltip?.id === 'brand-home' ? 'sidebar-tooltip-brand-home' : undefined
            }
            className="focus:outline-none rounded-md"
          >
            <AvodalBrand variant="dark" collapsed={isCompact} />
          </NavLink>
          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {!isMobile && !isCompact && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {!isMobile && isCompact && (
          <div className="flex justify-center border-b border-white/10 py-2">
            <button
              type="button"
              onClick={() => {
                hideTooltip();
                onToggleCollapse();
              }}
              onMouseEnter={(e) => showTooltip('expand-sidebar', 'Expand sidebar', e.currentTarget)}
              onMouseLeave={hideTooltip}
              onFocus={(e) => showTooltip('expand-sidebar', 'Expand sidebar', e.currentTarget)}
              onBlur={hideTooltip}
              aria-label="Expand sidebar"
              aria-describedby={
                tooltip?.id === 'expand-sidebar' ? 'sidebar-tooltip-expand-sidebar' : undefined
              }
              className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Navigation Groups */}
        <nav
          aria-label="Primary navigation"
          onScroll={hideTooltip}
          className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-6"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!isCompact ? (
                <p className="mb-2 px-2.5 text-[11px] font-medium tracking-[0.08em] text-slate-500">
                  {group.title}
                </p>
              ) : (
                <div className="mb-2 mx-2 border-t border-white/10" aria-hidden="true" />
              )}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const tooltipId = `sidebar-tooltip-${item.to}`;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={() => {
                          hideTooltip();
                          onCloseMobile();
                        }}
                        onMouseEnter={(e) =>
                          isCompact && showTooltip(item.to, item.label, e.currentTarget)
                        }
                        onMouseLeave={hideTooltip}
                        onFocus={(e) =>
                          isCompact && showTooltip(item.to, item.label, e.currentTarget)
                        }
                        onBlur={hideTooltip}
                        aria-label={isCompact ? item.label : undefined}
                        aria-describedby={
                          isCompact && tooltip?.id === item.to ? tooltipId : undefined
                        }
                        className={({ isActive }) =>
                          `group flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-colors ${
                            isCompact ? 'justify-center' : ''
                          } ${
                            isActive
                              ? 'bg-[#2563EB]/20 text-white'
                              : 'text-slate-300 hover:bg-white/5 hover:text-white'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`h-4 w-4 shrink-0 ${
                                isActive
                                  ? 'text-[#60A5FA]'
                                  : 'text-slate-400 group-hover:text-slate-200'
                              }`}
                              aria-hidden="true"
                            />
                            {!isCompact && (
                              <span className="truncate whitespace-nowrap">{item.label}</span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        aria-label="Sidebar"
        className={`hidden lg:sticky lg:top-0 lg:z-30 lg:flex lg:h-screen lg:flex-col lg:shrink-0 overflow-hidden transition-[width] duration-200 ease-out border-r border-[#0D1117] ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-[250px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Portal Tooltip for Collapsed Desktop Sidebar */}
      {collapsed &&
        tooltip &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id={`sidebar-tooltip-${tooltip.id}`}
            role="tooltip"
            style={{ top: tooltip.top, left: tooltip.left }}
            className="pointer-events-none fixed z-50 hidden lg:flex -translate-y-1/2 items-center"
          >
            <div
              className="h-2 w-2 -mr-1 rotate-45 border-b border-l border-white/15 bg-[#0D1117]"
              aria-hidden="true"
            />
            <div className="rounded-md border border-white/15 bg-[#0D1117] px-2.5 py-1.5 text-xs font-medium text-white shadow-lg whitespace-nowrap">
              {tooltip.label}
            </div>
          </div>,
          document.body
        )}

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#0D1117]/50 backdrop-blur-[1px]"
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-[264px] max-w-[82vw] flex-col shadow-2xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
};
