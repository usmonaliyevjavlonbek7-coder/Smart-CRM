var e=`import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  calculateAttendanceSummary,
  getAttendanceTrendData,
} from '../../services/analyticsService';
import { exportToCSV, getOffsetDateISO, getTodayISO } from '../../utils/formatters';

export const TeacherReportsPage: React.FC = () => {
  const { db, session } = useData();
  const { showToast } = useToast();

  const teacherId = session?.teacherId || '';
  const todayISO = getTodayISO();
  const [startDate, setStartDate] = useState(getOffsetDateISO(-30, todayISO));
  const [endDate, setEndDate] = useState(todayISO);
  const [groupFilter, setGroupFilter] = useState('all');

  const myGroups = useMemo(
    () => db.groups.filter((g) => g.teacherId === teacherId),
    [db.groups, teacherId]
  );

  const myGroupIds = useMemo(() => new Set(myGroups.map((g) => g.id)), [myGroups]);

  const filteredRecords = useMemo(() => {
    return db.attendance.filter((r) => {
      if (!myGroupIds.has(r.groupId)) return false;
      if (groupFilter !== 'all' && r.groupId !== groupFilter) return false;
      if (startDate && r.date < startDate) return false;
      if (endDate && r.date > endDate) return false;
      return true;
    });
  }, [db.attendance, myGroupIds, groupFilter, startDate, endDate]);

  const summary = useMemo(() => calculateAttendanceSummary(filteredRecords), [filteredRecords]);
  const trend = useMemo(
    () => getAttendanceTrendData(db, 14, { teacherId, groupId: groupFilter === 'all' ? undefined : groupFilter }),
    [db, teacherId, groupFilter]
  );

  const byGroup = useMemo(() => {
    return myGroups.map((g) => {
      const recs = filteredRecords.filter((r) => r.groupId === g.id);
      return {
        id: g.id,
        name: g.name,
        ...calculateAttendanceSummary(recs),
      };
    });
  }, [myGroups, filteredRecords]);

  const byStudent = useMemo(() => {
    return db.students
      .filter((s) => myGroupIds.has(s.groupId) && (groupFilter === 'all' || s.groupId === groupFilter))
      .map((s) => {
        const recs = filteredRecords.filter((r) => r.studentId === s.id);
        const grp = myGroups.find((g) => g.id === s.groupId);
        return {
          id: s.id,
          name: \`\${s.lastName} \${s.firstName}\`,
          groupName: grp?.name || '',
          ...calculateAttendanceSummary(recs),
        };
      })
      .sort((a, b) => a.percentage - b.percentage);
  }, [db.students, myGroupIds, myGroups, groupFilter, filteredRecords]);

  const handleExport = () => {
    exportToCSV(
      \`mening_hisobotim_\${todayISO}.csv\`,
      ["O'quvchi", 'Guruh', 'Jami dars', 'Keldi', 'Sababli', 'Sababsiz', 'Foiz (%)'],
      byStudent.map((s) => [s.name, s.groupName, s.total, s.keldi, s.sababli, s.sababsiz, s.percentage])
    );
    showToast('success', 'CSV yuklab olindi', 'Shaxsiy hisobotingiz eksport qilindi.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Hisobotlarim</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Guruhlaringiz va o'quvchilaringiz bo'yicha oylik davomat statistikasi
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-blue-600" />
            CSV eksport
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B1A33] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Chop etish
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 no-print">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Dan</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full min-h-[40px] px-3 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono-tabular"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Gacha</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full min-h-[40px] px-3 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono-tabular"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Guruh</label>
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="w-full min-h-[40px] px-3 border border-slate-200 rounded-xl text-xs sm:text-sm bg-white"
          >
            <option value="all">Barcha guruhlarim</option>
            {myGroups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Umumiy foiz</p>
          <p className="mt-1 text-2xl font-bold text-blue-600 tabular-nums">{summary.percentage}%</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Keldi</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums">{summary.keldi}</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Sababli</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums">{summary.sababli}</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Sababsiz</p>
          <p className="mt-1 text-2xl font-bold text-rose-600 tabular-nums">{summary.sababsiz}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-900 mb-3">Guruhlarim natijasi</h3>
          <div className="h-60">
            {byGroup.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byGroup} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => [\`\${val ?? 0}%\`, 'Davomat']} />
                  <Bar dataKey="percentage" fill="#2563EB" radius={[8, 8, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Guruhlar mavjud emas
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-900 mb-3">14 kunlik dinamika</h3>
          <div className="h-60">
            {trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => [\`\${val ?? 0}%\`, 'Davomat']} />
                  <Bar dataKey="foiz" fill="#0B1A33" radius={[8, 8, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Ma'lumot yetarli emas
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Students Summary Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="py-3 px-4 font-semibold">O'quvchi</th>
              <th className="py-3 px-4 font-semibold">Guruh</th>
              <th className="py-3 px-4 font-semibold text-right">Keldi</th>
              <th className="py-3 px-4 font-semibold text-right">Sababli</th>
              <th className="py-3 px-4 font-semibold text-right">Sababsiz</th>
              <th className="py-3 px-4 font-semibold text-right">Foiz</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {byStudent.map((s) => (
              <tr key={s.id}>
                <td className="py-3 px-4 font-semibold text-slate-900">{s.name}</td>
                <td className="py-3 px-4 text-slate-600">{s.groupName}</td>
                <td className="py-3 px-4 text-right font-mono-tabular text-emerald-700">{s.keldi}</td>
                <td className="py-3 px-4 text-right font-mono-tabular text-amber-700">{s.sababli}</td>
                <td className="py-3 px-4 text-right font-mono-tabular text-rose-700">{s.sababsiz}</td>
                <td className="py-3 px-4 text-right font-mono-tabular font-bold text-slate-900">
                  {s.total > 0 ? \`\${s.percentage}%\` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
`;export{e as default};