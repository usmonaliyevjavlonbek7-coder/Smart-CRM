var e=`import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, ShieldAlert, Users } from 'lucide-react';
import { GroupAttendanceWorkspace } from '../../components/attendance/GroupAttendanceWorkspace';
import { EmptyState } from '../../components/ui/EmptyState';
import { useData } from '../../context/DataContext';
import {
  getGroupAttendanceStats,
  getStudentAttendanceStats,
} from '../../services/analyticsService';

export const TeacherGroupDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { db, session } = useData();
  const [tab, setTab] = useState<'attendance' | 'students'>('attendance');

  const group = db.groups.find((g) => g.id === id);

  // Strict ownership check
  const isOwner = Boolean(group && session?.teacherId && group.teacherId === session.teacherId);

  const students = useMemo(
    () =>
      group && isOwner
        ? db.students
            .filter((s) => s.groupId === group.id)
            .sort((a, b) => a.lastName.localeCompare(b.lastName))
        : [],
    [db.students, group, isOwner]
  );

  const groupStats = useMemo(
    () => (group && isOwner ? getGroupAttendanceStats(db, group.id) : null),
    [db, group, isOwner]
  );

  if (!group || !isOwner || !groupStats) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Guruhga ruxsat yo'q yoki topilmadi"
        description="Siz faqat o'zingizga biriktirilgan guruhlarni ko'rishingiz va davomat olishingiz mumkin."
        actionLabel="Guruhlarimga qaytish"
        onAction={() => navigate('/teacher/groups')}
      />
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => navigate('/teacher')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Bosh sahifaga qaytish
      </button>

      {/* Group Summary Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">{group.name}</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{group.course}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {group.lessonDays.join(', ')}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-tabular">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {group.startTime}–{group.endTime}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                {students.length} o'quvchi
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center">
            <div className="px-3.5 py-2 rounded-xl bg-blue-50 text-right">
              <p className="text-[11px] font-medium text-blue-700">Umumiy davomat</p>
              <p className="text-lg font-bold text-blue-700 tabular-nums">
                {groupStats.total > 0 ? \`\${groupStats.percentage}%\` : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('attendance')}
          className={\`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold \${
            tab === 'attendance' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }\`}
        >
          Davomat belgilash
        </button>
        <button
          type="button"
          onClick={() => setTab('students')}
          className={\`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold \${
            tab === 'students' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }\`}
        >
          O'quvchilar ({students.length})
        </button>
      </div>

      {tab === 'attendance' ? (
        <GroupAttendanceWorkspace group={group} students={students} />
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100">
          {students.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              Ushbu guruhda hali o'quvchilar yo'q.
            </p>
          ) : (
            students.map((s, idx) => {
              const st = getStudentAttendanceStats(db, s.id);
              return (
                <div
                  key={s.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 text-xs font-mono-tabular font-semibold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {s.lastName} {s.firstName}
                      </p>
                      <p className="text-xs text-slate-500 font-mono-tabular">{s.phone}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 text-xs">
                    <p className="font-mono-tabular font-bold text-slate-900">
                      {st.total > 0 ? \`\${st.percentage}%\` : '—'}
                    </p>
                    <p className="text-slate-500 tabular-nums">
                      {st.keldi} keldi · {st.sababsiz} sababsiz
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
`;export{e as default};