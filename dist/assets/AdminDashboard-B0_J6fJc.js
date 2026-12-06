var e=`import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Plus,
  TrendingUp,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GroupFormModal } from '../../components/modals/GroupFormModal';
import { StudentFormModal } from '../../components/modals/StudentFormModal';
import { TeacherFormModal } from '../../components/modals/TeacherFormModal';
import { StatCard } from '../../components/ui/StatCard';
import { useData } from '../../context/DataContext';
import {
  getAdminDashboardStats,
  getAttendanceTrendData,
} from '../../services/analyticsService';
import { formatUzDate, formatUzDateTime, getTodayISO, getUzDayOfWeek } from '../../utils/formatters';

export const AdminDashboard: React.FC = () => {
  const { db } = useData();
  const navigate = useNavigate();

  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [preselectedTeacherId, setPreselectedTeacherId] = useState<string | undefined>();
  const [preselectedGroupId, setPreselectedGroupId] = useState<string | undefined>();

  const stats = useMemo(() => getAdminDashboardStats(db), [db]);
  const trendData = useMemo(() => getAttendanceTrendData(db, 14), [db]);
  const todayISO = getTodayISO();
  const todayDayName = getUzDayOfWeek(todayISO);

  return (
    <div className="space-y-6">
      {/* Header Bar + Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Boshqaruv markazi
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {db.settings.centerName} · {formatUzDate(todayISO)} ({todayDayName})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTeacherModalOpen(true)}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-400 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-blue-600" />
            O'qituvchi qo'shish
          </button>
          <button
            type="button"
            onClick={() => {
              setPreselectedTeacherId(undefined);
              setGroupModalOpen(true);
            }}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-400 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-blue-600" />
            Yangi guruh
          </button>
          <button
            type="button"
            onClick={() => {
              setPreselectedGroupId(undefined);
              setStudentModalOpen(true);
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            O'quvchi qo'shish
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <StatCard
          label="O'qituvchilar"
          value={stats.totalTeachers}
          subtext={\`Faol: \${stats.activeTeachers} nafar\`}
          icon={GraduationCap}
          tone="navy"
          onClick={() => navigate('/admin/teachers')}
        />
        <StatCard
          label="Guruhlar"
          value={stats.totalGroups}
          subtext={\`Faol: \${stats.activeGroups} ta guruh\`}
          icon={BookOpen}
          tone="blue"
          onClick={() => navigate('/admin/groups')}
        />
        <StatCard
          label="Jami o'quvchilar"
          value={stats.totalStudents}
          subtext={\`Faol: \${stats.activeStudents} nafar\`}
          icon={Users}
          tone="slate"
          onClick={() => navigate('/admin/students')}
        />
        <StatCard
          label="Umumiy davomat"
          value={\`\${stats.overallPercentage}%\`}
          subtext={\`\${stats.overallSummary.keldi} / \${stats.overallSummary.total} dars qatnashuvi\`}
          icon={TrendingUp}
          tone="emerald"
          onClick={() => navigate('/admin/reports')}
        />
      </div>

      {/* Today's Attendance Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Bugun kelganlar</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums">
              {stats.todayPresent}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Bugun sababli</p>
            <p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums">
              {stats.todayExcused}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Bugun sababsiz</p>
            <p className="mt-1 text-2xl font-bold text-rose-600 tabular-nums">
              {stats.todayUnexcused}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Davomat dinamikasi (so'nggi 14 kun)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Kunlik o'rtacha davomat ko'rsatkichi (%)
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="attGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [\`\${value ?? 0}%\`, 'Davomat']}
                  />
                  <Area
                    type="monotone"
                    dataKey="foiz"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fill="url(#attGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Hali davomat ma'lumotlari yetarli emas
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Guruhlar bo'yicha davomat
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Har bir guruhning umumiy qatnashuv foizi
            </p>
          </div>
          <div className="h-64 w-full">
            {stats.groupPerformance.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.groupPerformance.slice(0, 6)}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    tickFormatter={(v: string) => (v.length > 11 ? \`\${v.slice(0, 10)}…\` : v)}
                  />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [\`\${value ?? 0}%\`, 'Davomat']}
                  />
                  <Bar dataKey="percentage" fill="#0B1A33" radius={[8, 8, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Guruhlar mavjud emas
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Today's Schedule + Alerts + Teacher Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Today's Schedule */}
        <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              Bugungi darslar ({todayDayName})
            </h3>
            <button
              type="button"
              onClick={() => navigate('/admin/schedule')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              To'liq jadval
            </button>
          </div>

          {stats.todaysGroups.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Bugun ({todayDayName}) uchun rejalashtirilgan darslar yo'q.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.todaysGroups.map((g) => {
                const teacher = db.teachers.find((t) => t.id === g.teacherId);
                const count = db.students.filter((s) => s.groupId === g.id).length;
                const markedToday = db.attendance.some((a) => a.groupId === g.id && a.date === todayISO);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => navigate(\`/admin/groups/\${g.id}\`)}
                    className="w-full text-left py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 hover:bg-slate-50/70 rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{g.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {teacher ? \`\${teacher.lastName} \${teacher.firstName}\` : "O'qituvchisiz"} · {g.room || 'Xona'} · {count} o'quvchi
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-mono-tabular font-semibold text-slate-800">
                        {g.startTime}–{g.endTime}
                      </p>
                      <p
                        className={\`text-[11px] font-medium mt-0.5 \${
                          markedToday ? 'text-emerald-600' : 'text-amber-600'
                        }\`}
                      >
                        {markedToday ? 'Davomat olingan' : 'Kutilmoqda'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Attendance by Teacher */}
        <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              O'qituvchilar kesimida davomat
            </h3>
            <button
              type="button"
              onClick={() => navigate('/admin/teachers')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Barchasi
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="pb-2.5 font-medium">O'qituvchi</th>
                  <th className="pb-2.5 font-medium text-right">Guruhlar</th>
                  <th className="pb-2.5 font-medium text-right">O'quvchi</th>
                  <th className="pb-2.5 font-medium text-right">Davomat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.teacherPerformance.map((tp) => (
                  <tr
                    key={tp.id}
                    onClick={() => navigate(\`/admin/teachers/\${tp.id}\`)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-slate-900">{tp.name}</p>
                      <p className="text-xs text-slate-500">{tp.specialization}</p>
                    </td>
                    <td className="py-2.5 text-right font-mono-tabular text-slate-700">
                      {tp.groupCount}
                    </td>
                    <td className="py-2.5 text-right font-mono-tabular text-slate-700">
                      {tp.studentCount}
                    </td>
                    <td className="py-2.5 text-right font-mono-tabular font-semibold text-slate-900">
                      {tp.total > 0 ? \`\${tp.percentage}%\` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Row: Frequent Absences & Low Attendance + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            E'tibor talab o'quvchilar va guruhlar
          </h3>

          {stats.lowAttendanceGroups.length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-semibold text-slate-500 mb-2">
                Davomati past guruhlar (&lt; 80%)
              </p>
              <div className="space-y-2">
                {stats.lowAttendanceGroups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => navigate(\`/admin/groups/\${g.id}\`)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70 flex items-center justify-between text-xs sm:text-sm"
                  >
                    <span className="font-semibold text-slate-900">{g.name}</span>
                    <span className="font-mono-tabular font-bold text-amber-700">{g.percentage}%</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs font-semibold text-slate-500 mb-2">
            Ko'p sababsiz dars qoldirgan o'quvchilar
          </p>
          {stats.frequentAbsences.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-500 py-4">
              Ko'p sababsiz dars qoldirgan o'quvchilar aniqlanmadi.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.frequentAbsences.slice(0, 5).map((item) => (
                <button
                  key={item.student.id}
                  type="button"
                  onClick={() => navigate(\`/admin/students/\${item.student.id}\`)}
                  className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-lg px-1.5 -mx-1.5 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {item.student.lastName} {item.student.firstName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{item.groupName}</p>
                  </div>
                  <span className="text-xs font-mono-tabular font-semibold text-rose-600 shrink-0">
                    {item.sababsiz} marta sababsiz
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              So'nggi faoliyatlar
            </h3>
            <button
              type="button"
              onClick={() => navigate('/admin/activity')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Tarixni ko'rish
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {db.activityLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="py-2.5 first:pt-0 last:pb-0">
                <p className="text-xs sm:text-sm text-slate-800 leading-snug">{log.description}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {log.userName} · {formatUzDateTime(log.timestamp)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modals */}
      <TeacherFormModal
        open={teacherModalOpen}
        onClose={() => setTeacherModalOpen(false)}
        onCreated={(t) => {
          setPreselectedTeacherId(t.id);
        }}
      />
      <GroupFormModal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        defaultTeacherId={preselectedTeacherId}
        onCreated={(g) => {
          setPreselectedGroupId(g.id);
        }}
      />
      <StudentFormModal
        open={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        defaultGroupId={preselectedGroupId}
      />
    </div>
  );
};
`;export{e as default};