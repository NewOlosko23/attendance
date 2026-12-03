import React from 'react';

interface AvodalBrandProps {
  variant?: 'dark' | 'light';
  collapsed?: boolean;
}

export const AvodalBrand: React.FC<AvodalBrandProps> = ({
  variant = 'dark',
  collapsed = false,
}) => {
  const isDark = variant === 'dark';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border font-semibold text-sm tracking-tight ${
          isDark
            ? 'border-white/15 bg-[#2563EB] text-white'
            : 'border-[#0D1117]/10 bg-[#0D1117] text-white'
        }`}
        aria-hidden="true"
      >
        EA
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span
            className={`text-sm font-semibold tracking-tight whitespace-nowrap ${
              isDark ? 'text-white' : 'text-[#0D1117]'
            }`}
          >
            Employee
          </span>
          <span
            className={`mt-0.5 text-[10px] font-medium tracking-[0.14em] uppercase whitespace-nowrap ${
              isDark ? 'text-slate-400' : 'text-[#6B7280]'
            }`}
          >
            Attendance
          </span>
        </div>
      )}
    </div>
  );
};
