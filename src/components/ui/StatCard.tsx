import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext: string;
  icon: LucideIcon;
  tone?: 'neutral' | 'blue' | 'success' | 'warning' | 'danger';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'neutral',
  onClick,
}) => {
  const toneClasses = {
    neutral: 'bg-[#F7F8FA] text-[#0D1117] border-[#E5E7EB]',
    blue: 'bg-blue-50 text-[#2563EB] border-blue-100',
    success: 'bg-emerald-50 text-[#16A34A] border-emerald-100',
    warning: 'bg-amber-50 text-[#D97706] border-amber-100',
    danger: 'bg-red-50 text-[#DC2626] border-red-100',
  }[tone];

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-[#6B7280]">{label}</span>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${toneClasses}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#0D1117] tabular-nums">
          {value}
        </span>
        {onClick && (
          <ArrowUpRight
            className="h-4 w-4 text-[#9CA3AF] group-hover:text-[#2563EB] transition-colors"
            aria-hidden="true"
          />
        )}
      </div>
      <p className="mt-1.5 text-xs text-[#6B7280] line-clamp-2 leading-relaxed">{subtext}</p>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group w-full rounded-lg border border-[#E5E7EB] bg-white p-3.5 sm:p-5 text-left transition-all duration-150 hover:border-[#2563EB]/40 hover:shadow-sm"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5 sm:p-5">
      {content}
    </div>
  );
};
