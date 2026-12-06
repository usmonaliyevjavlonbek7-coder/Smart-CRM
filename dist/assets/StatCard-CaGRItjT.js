var e=`import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  tone?: 'navy' | 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'navy',
  onClick,
}) => {
  const toneClasses: Record<NonNullable<StatCardProps['tone']>, string> = {
    navy: 'bg-slate-900/5 text-slate-900',
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    slate: 'bg-slate-100 text-slate-600',
  };

  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={\`w-full text-left bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 transition-colors \${
        onClick ? 'hover:border-blue-300 hover:bg-slate-50/40 cursor-pointer' : ''
      }\`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs sm:text-[13px] font-medium text-slate-500 truncate">{label}</p>
          <p className="mt-2 text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 tabular-nums leading-none">
            {value}
          </p>
        </div>
        <div className={\`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 \${toneClasses[tone]}\`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {subtext && (
        <p className="mt-3 text-xs text-slate-500 truncate">{subtext}</p>
      )}
    </Comp>
  );
};
`;export{e as default};