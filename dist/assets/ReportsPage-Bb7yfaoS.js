var e=`import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { calculateAttendanceSummary } from '../../services/analyticsService';
import { exportToCSV, getOffsetDateISO, getTodayISO } from '../../utils/formatters';

export const ReportsPage: React.FC = () => {
  const { db } = useData();
  const { showToast } = useToast();

  const todayISO = getTodayISO();
  const [startDate, setStartDate] = useState(getOffsetDateISO(-30, todayISO));
  const [endDate, setEndDate] = useState(todayISO);
  const [teacherFilter, setTeacherFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [reportTab, setReportTab] = useState<'overview' | 'teachers' | 'groups' | 'students'>(
    'overview'
  );

  const filteredRecords = useMemo(() => {
    return db.attendance.filter((r) => {
      if (startDate && r.date < startDate) return false;
      if (endDate && r.date > endDate) return false;
      if (teacherFilter !== 'all' && r.teacherId !== teacherFilter) return false;
      if (groupFilter !== 'all' && r.groupId !== groupFilter) return false;
      return true;
    });
  }, [db.attendance, startDate, endDate, teacherFilter, groupFilter]);

  const summary = useMemo(() => calculateAttendanceSummary(filteredRecords), [filteredRecords]);

  const pieData = useMemo(
    () => [
      { name: 'Keldi', value: summary.keldi, color: '#16A34A' },
      { name: 'Sababli', value: summary.sababli, color: '#D97706' },
      { name: 'Sababsiz', value: summary.sababsiz, color: '#DC2626' },
    ],
    [summary]
  );

  const byTeacher = useMemo(() => {
    return db.teachers
      .filter((t) => teacherFilter === 'all' || t.id === teacherFilter)
      .map((teacher) => {
        const tGroups = db.groups.filter((g) => g.teacherId === teacher.id);
        const tGroupIds = new Set(tGroups.map((g) => g.id));
        const recs = filteredRecords.filter(
          (r) => r.teacherId === teacher.id || tGroupIds.has(r.groupId)
        );
        const s = calculateAttendanceSummary(recs);
        return {
          id: teacher.id,
          name: \`\${teacher.lastName} \${teacher.firstName}\`,
          specialization: teacher.specialization,
          groupsCount: tGroups.length,
          ...s,
        };
      });
  }, [db.teachers, db.groups, filteredRecords, teacherFilter]);

  const byGroup = useMemo(() => {
    return db.groups
      .filter((g) => (groupFilter === 'all' || g.id === groupFilter) && (teacherFilter === 'all' || g.teacherId === teacherFilter))
      .map((group) => {
        const recs = filteredRecords.filter((r) => r.groupId === group.id);
        const s = calculateAttendanceSummary(recs);
        const teacher = db.teachers.find((t) => t.id === group.teacherId);
        return {
          id: group.id,
          name: group.name,
          course: group.course,
          teacherName: teacher ? \`\${teacher.lastName} \${teacher.firstName}\` : '—',
          ...s,
        };
      });
  }, [db.groups, db.teachers, filteredRecords, groupFilter, teacherFilter]);

  const byStudent = useMemo(() => {
    return db.students
      .filter((st) => {
        if (groupFilter !== 'all' && st.groupId !== groupFilter) return false;
        if (teacherFilter !== 'all') {
          const grp = db.groups.find((g) => g.id === st.groupId);
          if (grp?.teacherId !== teacherFilter) return false;
        }
        return true;
      })
      .map((st) => {
        const recs = filteredRecords.filter((r) => r.studentId === st.id);
        const s = calculateAttendanceSummary(recs);
        const grp = db.groups.find((g) => g.id === st.groupId);
        return {
          id: st.id,
          name: \`\${st.lastName} \${st.firstName}\`,
          groupName: grp?.name || 'Guruhsiz',
          phone: st.phone,
          ...s,
        };
      })
      .sort((a, b) => a.percentage - b.percentage);
  }, [db.students, db.groups, filteredRecords, groupFilter, teacherFilter]);

  const handleExportCSV = () => {
    if (reportTab === 'teachers') {
      exportToCSV(
        \`smartmiz_oqituvchilar_hisobot_\${todayISO}.csv\`,
        ["O'qituvchi", 'Mutaxassislik', 'Guruhlar', 'Jami qayd', 'Keldi', 'Sababli', 'Sababsiz', 'Foiz (%)'],
        byTeacher.map((r) => [
          r.name,
          r.specialization,
          r.groupsCount,
          r.total,
          r.keldi,
          r.sababli,
          r.sababsiz,
          r.percentage,
        ])
      );
    } else if (reportTab === 'groups') {
      exportToCSV(
        \`smartmiz_guruhlar_hisobot_\${todayISO}.csv\`,
        ['Guruh', 'Kurs', "O'qituvchi", 'Jami qayd', 'Keldi', 'Sababli', 'Sababsiz', 'Foiz (%)'],
        byGroup.map((r) => [
          r.name,
          r.course,
          r.teacherName,
          r.total,
          r.keldi,
          r.sababli,
          r.sababsiz,
          r.percentage,
        ])
      );
    } else if (reportTab === 'students') {
      exportToCSV(
        \`smartmiz_oquvchilar_hisobot_\${todayISO}.csv\`,
        ["O'quvchi", 'Guruh', 'Telefon', 'Jami dars', 'Keldi', 'Sababli', 'Sababsiz', 'Foiz (%)'],
        byStudent.map((r) => [
          r.name,
          r.groupName,
          r.phone,
          r.total,
          r.keldi,
          r.sababli,
          r.sababsiz,
          r.percentage,
        ])
      );
    } else {
      exportToCSV(
        \`smartmiz_davomat_hisobot_\${startDate}_\${endDate}.csv\`,
        ['Sana', 'Guruh', "O'quvchi", 'Holat', 'Sabab', 'Belgilagan'],
        filteredRecords.map((r) => [
          r.date,
          r.groupNameSnapshot,
          r.studentNameSnapshot,
          r.status,
          r.customReason || r.excuseReason || '',
          r.markedByName,
        ])
      );
    }
    showToast('success', 'CSV eksport qilindi', 'Fayl yuklab olindi.');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Hisobotlar va tahlil</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Haqiqiy davomat ma'lumotlari asosida interaktiv tahlil va eksport
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-blue-600" />
            CSV (Excel)
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B1A33] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Chop etish / PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Boshlanish sanasi
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full min-h-[40px] px-3 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono-tabular"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Tugash sanasi
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full min-h-[40px] px-3 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono-tabular"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">O'qituvchi</label>
          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="w-full min-h-[40px] px-3 border border-slate-200 rounded-xl text-xs sm:text-sm bg-white"
          >
            <option value="all">Barcha o'qituvchilar</option>
            {db.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.lastName} {t.firstName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Guruh</label>
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="w-full min-h-[40px] px-3 border border-slate-200 rounded-xl text-xs sm:text-sm bg-white"
          >
            <option value="all">Barcha guruhlar</option>
            {db.groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Umumiy davomat</p>
          <p className="mt-1 text-2xl font-bold text-blue-600 tabular-nums">
            {summary.percentage}%
          </p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Keldi</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums">{summary.keldi}</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Sababli qoldirilgan</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums">{summary.sababli}</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Sababsiz qoldirilgan</p>
          <p className="mt-1 text-2xl font-bold text-rose-600 tabular-nums">{summary.sababsiz}</p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit overflow-x-auto no-print">
        {[
          { id: 'overview', label: 'Umumiy grafiklar' },
          { id: 'groups', label: "Guruhlar bo'yicha" },
          { id: 'teachers', label: "O'qituvchilar bo'yicha" },
          { id: 'students', label: "O'quvchilar bo'yicha" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setReportTab(t.id as typeof reportTab)}
            className={\`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap \${
              reportTab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }\`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {reportTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 print-break-avoid">
            <h3 className="text-base font-bold text-slate-900 mb-3">
              Davomat taqsimoti
            </h3>
            <div className="h-64">
              {summary.total > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                    >
                      {pieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-slate-400">
                  Ma'lumot yo'q
                </div>
              )}
            </div>
            <div className="flex justify-center gap-5 text-xs font-semibold">
              {pieData.map((p) => (
                <span key={p.name} className="flex items-center gap-1.5 text-slate-700">
                  <span
                    className="w-2.5 h-2.5 rounded-sm"
                    style={{ backgroundColor: p.color }}
                  />
                  {p.name}: {p.value}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 print-break-avoid">
            <h3 className="text-base font-bold text-slate-900 mb-3">
              Guruhlar kesimida natija
            </h3>
            <div className="h-72">
              {byGroup.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byGroup} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(val) => [\`\${val ?? 0}%\`, 'Davomat']} />
                    <Bar dataKey="percentage" fill="#2563EB" radius={[8, 8, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-slate-400">
                  Ma'lumot yo'q
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {reportTab === 'groups' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Guruh</th>
                <th className="py-3 px-4 font-semibold">O'qituvchi</th>
                <th className="py-3 px-4 font-semibold text-right">Keldi</th>
                <th className="py-3 px-4 font-semibold text-right">Sababli</th>
                <th className="py-3 px-4 font-semibold text-right">Sababsiz</th>
                <th className="py-3 px-4 font-semibold text-right">Foiz</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {byGroup.map((g) => (
                <tr key={g.id}>
                  <td className="py-3 px-4 font-semibold text-slate-900">{g.name}</td>
                  <td className="py-3 px-4 text-slate-600">{g.teacherName}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-emerald-700">{g.keldi}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-amber-700">{g.sababli}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-rose-700">{g.sababsiz}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-bold text-slate-900">
                    {g.total > 0 ? \`\${g.percentage}%\` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reportTab === 'teachers' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">O'qituvchi</th>
                <th className="py-3 px-4 font-semibold text-right">Guruhlar</th>
                <th className="py-3 px-4 font-semibold text-right">Keldi</th>
                <th className="py-3 px-4 font-semibold text-right">Sababli</th>
                <th className="py-3 px-4 font-semibold text-right">Sababsiz</th>
                <th className="py-3 px-4 font-semibold text-right">Foiz</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {byTeacher.map((t) => (
                <tr key={t.id}>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.specialization}</p>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular">{t.groupsCount}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-emerald-700">{t.keldi}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-amber-700">{t.sababli}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-rose-700">{t.sababsiz}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-bold text-slate-900">
                    {t.total > 0 ? \`\${t.percentage}%\` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reportTab === 'students' && (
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
      )}
    </div>
  );
};
`;export{e as default};