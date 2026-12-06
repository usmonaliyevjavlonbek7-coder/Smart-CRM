var e=`import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatCard } from '../../components/ui/StatCard';
import { useData } from '../../context/DataContext';
import {
  getGroupAttendanceStats,
  getTeacherDashboardStats,
} from '../../services/analyticsService';
import { formatUzDate, getTodayISO, getUzDayOfWeek } from '../../utils/formatters';

export const TeacherDashboard: React.FC = () => {
  const { db, session } = useData();
  const navigate = useNavigate();

  const teacherId = session?.teacherId || '';
  const stats = useMemo(
    () => getTeacherDashboardStats(db, teacherId),
    [db, teacherId]
  );

  const todayISO = getTodayISO();
  const todayDayName = getUzDayOfWeek(todayISO);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-[#0B1A33] text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-300">
            {formatUzDate(todayISO)} · {todayDayName}
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight">
            Xush kelibsiz, {session?.fullName}!
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            Bugun sizda {stats.todayLessons.length} ta dars rejalashtirilgan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/teacher/schedule')}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 self-start sm:self-auto transition-colors"
        >
          <Calendar className="w-4 h-4 text-blue-300" />
          Haftalik jadvalim
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <StatCard
          label="Mening guruhlarim"
          value={stats.myGroups.length}
          subtext={\`Faol: \${stats.myGroups.filter((g) => g.status === 'active').length} ta\`}
          icon={BookOpen}
          tone="blue"
          onClick={() => navigate('/teacher/groups')}
        />
        <StatCard
          label="O'quvchilarim"
          value={stats.myStudents.length}
          subtext="Barcha guruhlarda"
          icon={Users}
          tone="navy"
          onClick={() => navigate('/teacher/students')}
        />
        <StatCard
          label="Bugungi davomat"
          value={stats.todayPresent}
          subtext={\`Kelmagan: \${stats.todayAbsent} nafar\`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Umumiy davomat"
          value={\`\${stats.overallPercentage}%\`}
          subtext={\`\${stats.overallSummary.keldi} / \${stats.overallSummary.total} qayd\`}
          icon={TrendingUp}
          tone="slate"
          onClick={() => navigate('/teacher/reports')}
        />
      </div>

      {/* Today's Lessons Quick Launch */}
      {stats.todayLessons.length > 0 && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5">
          <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" />
            Bugungi darslar ({todayDayName})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {stats.todayLessons.map((group) => {
              const count = db.students.filter((s) => s.groupId === group.id).length;
              const markedToday = db.attendance.some(
                (a) => a.groupId === group.id && a.date === todayISO
              );
              return (
                <div
                  key={group.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      {group.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                      {group.startTime} – {group.endTime} · {count} nafar o'quvchi
                    </p>
                    <p
                      className={\`text-xs font-semibold mt-1 inline-flex items-center gap-1 \${
                        markedToday ? 'text-emerald-600' : 'text-amber-600'
                      }\`}
                    >
                      {markedToday ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Bugungi davomat olingan
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          Davomat olinmagan
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(\`/teacher/groups/\${group.id}\`)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shrink-0 cursor-pointer"
                  >
                    {markedToday ? 'Ko‘rish' : 'Davomat olish'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* All Assigned Groups */}
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">
            Mening guruhlarim ({stats.myGroups.length})
          </h3>
        </div>

        {stats.myGroups.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Sizga hali guruh biriktirilmagan"
            description="Administrator sizga guruh biriktirgach, barcha guruhlaringiz shu yerda avtomatik ravishda paydo bo'ladi."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {stats.myGroups.map((group) => {
              const count = db.students.filter((s) => s.groupId === group.id).length;
              const gStats = getGroupAttendanceStats(db, group.id);
              return (
                <div
                  key={group.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-base font-bold text-slate-900">{group.name}</h4>
                        <p className="text-xs text-slate-500 mt-0.5">{group.course}</p>
                      </div>
                      <span className="text-xs font-mono-tabular font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                        {gStats.total > 0 ? \`\${gStats.percentage}%\` : '—'}
                      </span>
                    </div>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{group.lessonDays.join(', ')}</span>
                      </p>
                      <p className="flex items-center gap-1.5 font-mono-tabular">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {group.startTime} – {group.endTime} · {group.room || 'Asosiy xona'}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 font-semibold text-slate-800 pt-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{count} nafar o'quvchi</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(\`/teacher/groups/\${group.id}\`)}
                    className="mt-5 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B1A33] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    Guruhni ochish
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
`;export{e as default};