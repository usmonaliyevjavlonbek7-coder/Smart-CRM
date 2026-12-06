var e=`import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Calendar, Clock, Users } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { SearchInput } from '../../components/ui/SearchInput';
import { useData } from '../../context/DataContext';
import { getGroupAttendanceStats } from '../../services/analyticsService';

export const TeacherGroupsPage: React.FC = () => {
  const { db, session } = useData();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const myGroups = useMemo(() => {
    const teacherId = session?.teacherId || '';
    return db.groups
      .filter((g) => g.teacherId === teacherId)
      .filter((g) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return g.name.toLowerCase().includes(q) || g.course.toLowerCase().includes(q);
      });
  }, [db.groups, session?.teacherId, search]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Mening guruhlarim</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Sizga biriktirilgan barcha guruhlar va davomat ko'rsatkichlari
        </p>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Guruh nomi yoki kurs bo'yicha qidirish..."
      />

      {myGroups.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Guruhlar topilmadi"
          description="Sizga biriktirilgan guruhlar mavjud emas yoki qidiruvga mos guruh topilmadi."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {myGroups.map((group) => {
            const count = db.students.filter((s) => s.groupId === group.id).length;
            const stats = getGroupAttendanceStats(db, group.id);
            return (
              <div
                key={group.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{group.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{group.course}</p>
                    </div>
                    <span className="text-xs font-mono-tabular font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                      {stats.total > 0 ? \`\${stats.percentage}%\` : '—'}
                    </span>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {group.lessonDays.join(', ')}
                    </p>
                    <p className="flex items-center gap-1.5 font-mono-tabular">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {group.startTime} – {group.endTime} · {group.room || 'Asosiy xona'}
                    </p>
                    <p className="flex items-center gap-1.5 font-semibold text-slate-800 pt-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {count} nafar o'quvchi
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(\`/teacher/groups/\${group.id}\`)}
                  className="mt-5 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  Davomat olish va boshqarish
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
`;export{e as default};