import React from 'react';
import { Lead } from '../types';

const CONFIG: Record<NonNullable<Lead['temperature']>, { label: string; dot: string; box: string }> = {
  hot:  { label: 'חם',   dot: 'bg-red-500',    box: 'bg-red-50 text-red-700 border-red-200' },
  warm: { label: 'חמים', dot: 'bg-orange-400', box: 'bg-orange-50 text-orange-700 border-orange-200' },
  cold: { label: 'קר',   dot: 'bg-sky-400',    box: 'bg-sky-50 text-sky-700 border-sky-200' },
};

export const TemperatureBadge: React.FC<{ temperature?: Lead['temperature']; className?: string }> = ({
  temperature,
  className = '',
}) => {
  if (!temperature || !CONFIG[temperature]) return null;
  const c = CONFIG[temperature];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full border ${c.box} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
};
