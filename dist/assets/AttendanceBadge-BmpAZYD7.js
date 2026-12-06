var e=`import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { AttendanceStatus } from '../../types';

interface AttendanceBadgeProps {
  status: AttendanceStatus;
  reason?: string;
}

export const AttendanceBadge: React.FC<AttendanceBadgeProps> = ({ status, reason }) => {
  if (status === 'keldi') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Keldi
      </span>
    );
  }
  if (status === 'sababli') {
    return (
      <span
        title={reason}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold whitespace-nowrap"
      >
        <Clock className="w-3.5 h-3.5 shrink-0" />
        Sababli{reason ? \` · \${reason}\` : ''}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold whitespace-nowrap">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      Sababsiz
    </span>
  );
};
`;export{e as default};