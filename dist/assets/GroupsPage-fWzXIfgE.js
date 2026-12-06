var e=`import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Calendar, Clock, Plus, UserPlus, Users } from 'lucide-react';
import { GroupFormModal } from '../../components/modals/GroupFormModal';
import { StudentFormModal } from '../../components/modals/StudentFormModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { SearchInput } from '../../components/ui/SearchInput';
import { useData } from '../../context/DataContext';
import { getGroupAttendanceStats } from '../../services/analyticsService';
import { Group } from '../../types';

export const GroupsPage: React.FC = () => {
  const { db } = useData();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'az' | 'newest' | 'highest' | 'lowest'>('az');
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [newlyCreatedGroup, setNewlyCreatedGroup] = useState<Group | null>(null);
  const [studentModalOpen, setStudentModalOpen] = useState(false);

  const enrichedGroups = useMemo(() => {
    return db.groups
      .map((group) => {
        const teacher = db.teachers.find((t) => t.id === group.teacherId);
        const studentCount = db.students.filter((s) => s.groupId === group.id).length;
        const stats = getGroupAttendanceStats(db, group.id);
        return {
          group,
          teacherName: teacher ? \`\${teacher.lastName} \${teacher.firstName}\` : 'Biriktirilmagan',
          studentCount,
          stats,
        };
      })
      .filter((item) => {
        if (teacherFilter !== 'all' && item.group.teacherId !== teacherFilter) return false;
        if (statusFilter !== 'all' && item.group.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            item.group.name.toLowerCase().includes(q) ||
            item.group.course.toLowerCase().includes(q) ||
            item.teacherName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return b.group.createdAt.localeCompare(a.group.createdAt);
        if (sortBy === 'highest') return b.stats.percentage - a.stats.percentage;
        if (sortBy === 'lowest') return a.stats.percentage - b.stats.percentage;
        return a.group.name.localeCompare(b.group.name);
      });
  }, [db, search, teacherFilter, statusFilter, sortBy]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Guruhlar</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Jami {db.groups.length} ta guruh · Faol:{' '}
            {db.groups.filter((g) => g.status === 'active').length} ta
          </p>
        </div>
        <button
          type="button"
          onClick={() => setGroupModalOpen(true)}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Yangi guruh yaratish
        </button>
      </div>

      {newlyCreatedGroup && (
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              "{newlyCreatedGroup.name}" guruhi yaratildi!
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Endi darhol ushbu guruhga o'quvchi qo'shishingiz yoki guruh sahifasini ochishingiz mumkin.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setStudentModalOpen(true)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-blue-700"
            >
              <UserPlus className="w-3.5 h-3.5" />
              O'quvchi qo'shish
            </button>
            <button
              type="button"
              onClick={() => navigate(\`/admin/groups/\${newlyCreatedGroup.id}\`)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
            >
              Guruhni ochish
            </button>
            <button
              type="button"
              onClick={() => setNewlyCreatedGroup(null)}
              className="min-h-[40px] px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800"
            >
              Yopish
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Guruh nomi, kurs yoki o'qituvchi bo'yicha qidirish..."
          className="flex-1"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="all">Barcha o'qituvchilar</option>
            {db.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.lastName} {t.firstName}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="all">Barcha holatlar</option>
            <option value="active">Faol</option>
            <option value="inactive">Faol emas</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="az">Alifbo bo'yicha</option>
            <option value="newest">Eng yangi</option>
            <option value="highest">Eng yuqori davomat</option>
            <option value="lowest">Eng past davomat</option>
          </select>
        </div>
      </div>

      {enrichedGroups.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Guruhlar topilmadi"
          description="Tanlangan filtrlar bo'yicha guruh topilmadi. Yangi guruh yaratish tugmasini bosing."
          actionLabel="Yangi guruh yaratish"
          onAction={() => setGroupModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {enrichedGroups.map(({ group, teacherName, studentCount, stats }) => (
            <div
              key={group.id}
              onClick={() => navigate(\`/admin/groups/\${group.id}\`)}
              className="bg-white border border-slate-200/90 hover:border-blue-300 rounded-2xl p-5 cursor-pointer transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 truncate">{group.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{group.course}</p>
                  </div>
                  <span
                    className={\`text-xs font-semibold px-2.5 py-1 rounded-lg shrink-0 \${
                      group.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }\`}
                  >
                    {group.status === 'active' ? 'Faol' : 'Faol emas'}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="font-medium text-slate-800">O'qituvchi: {teacherName}</p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{group.lessonDays.join(', ')}</span>
                  </p>
                  <p className="flex items-center gap-1.5 font-mono-tabular">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      {group.startTime} – {group.endTime} · {group.room || 'Asosiy xona'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 tabular-nums">
                  <Users className="w-4 h-4 text-slate-400" />
                  {studentCount} nafar o'quvchi
                </span>
                <span className="font-mono-tabular font-bold text-blue-600">
                  {stats.total > 0 ? \`\${stats.percentage}% davomat\` : 'Davomat yo‘q'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <GroupFormModal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        onCreated={(g) => setNewlyCreatedGroup(g)}
      />

      <StudentFormModal
        open={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        defaultGroupId={newlyCreatedGroup?.id}
      />
    </div>
  );
};
`;export{e as default};