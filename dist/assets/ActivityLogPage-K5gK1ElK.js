var e=`import React, { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SearchInput } from '../../components/ui/SearchInput';
import { useData } from '../../context/DataContext';
import { formatUzDateTime } from '../../utils/formatters';

export const ActivityLogPage: React.FC = () => {
  const { db } = useData();
  const [search, setSearch] = useState('');
  const [targetFilter, setTargetFilter] = useState('all');

  const filtered = useMemo(() => {
    return db.activityLogs.filter((log) => {
      if (targetFilter !== 'all' && log.targetType !== targetFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          log.description.toLowerCase().includes(q) ||
          log.userName.toLowerCase().includes(q) ||
          log.targetName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [db.activityLogs, search, targetFilter]);

  const targetLabels: Record<string, string> = {
    teacher: "O'qituvchi",
    group: 'Guruh',
    student: "O'quvchi",
    attendance: 'Davomat',
    schedule: 'Jadval',
    settings: 'Sozlamalar',
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Faoliyat tarixi</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Tizimdagi barcha muhim o'zgarishlar va amallar jurnali
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Amal, foydalanuvchi yoki obyekt bo'yicha qidirish..."
          className="flex-1"
        />
        <select
          value={targetFilter}
          onChange={(e) => setTargetFilter(e.target.value)}
          className="min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700"
        >
          <option value="all">Barcha bo'limlar</option>
          <option value="teacher">O'qituvchilar</option>
          <option value="group">Guruhlar</option>
          <option value="student">O'quvchilar</option>
          <option value="attendance">Davomat</option>
          <option value="settings">Sozlamalar</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="Faoliyat yozuvlari topilmadi"
          description="Qidiruv mezoniga mos faoliyat tarixi mavjud emas."
        />
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100">
          {filtered.map((log) => (
            <div
              key={log.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 leading-snug">
                  {log.description}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {log.userName} ({log.userRole === 'admin' ? 'Administrator' : "O'qituvchi"}) ·{' '}
                  {targetLabels[log.targetType] || log.targetType}: {log.targetName}
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-slate-400 shrink-0">
                {formatUzDateTime(log.timestamp)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
`;export{e as default};