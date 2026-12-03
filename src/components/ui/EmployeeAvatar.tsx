import React from 'react';

const AVATAR_TONES = [
  'bg-slate-100 text-slate-700 border-slate-200',
  'bg-blue-50 text-blue-700 border-blue-200',
  'bg-emerald-50 text-emerald-700 border-emerald-200',
  'bg-amber-50 text-amber-800 border-amber-200',
  'bg-indigo-50 text-indigo-700 border-indigo-200',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

function getToneIndex(name: string): number {
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum += name.charCodeAt(i);
  }
  return sum % AVATAR_TONES.length;
}

export const EmployeeAvatar: React.FC<{
  name: string;
  size?: 'sm' | 'md' | 'lg';
  unmapped?: boolean;
}> = ({ name, size = 'md', unmapped = false }) => {
  const sizeClass =
    size === 'sm'
      ? 'h-7 w-7 text-[11px]'
      : size === 'lg'
      ? 'h-12 w-12 text-base'
      : 'h-8 w-8 text-xs';

  if (unmapped) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-full border border-amber-200 bg-amber-50 font-mono font-semibold text-[#D97706] ${sizeClass}`}
        aria-hidden="true"
      >
        ?
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full border font-semibold ${
        AVATAR_TONES[getToneIndex(name)]
      } ${sizeClass}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
};
