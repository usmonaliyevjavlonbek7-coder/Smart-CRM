var e=`import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, GraduationCap, Phone, Plus, UserCheck, Users } from 'lucide-react';
import { GroupFormModal } from '../../components/modals/GroupFormModal';
import { TeacherFormModal } from '../../components/modals/TeacherFormModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { SearchInput } from '../../components/ui/SearchInput';
import { useData } from '../../context/DataContext';
import { getTeacherAttendanceStats } from '../../services/analyticsService';
import { Teacher } from '../../types';
import { getInitials } from '../../utils/formatters';

export const TeachersPage: React.FC = () => {
  const { db } = useData();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'az' | 'newest' | 'groups'>('az');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createdTeacherForGroup, setCreatedTeacherForGroup] = useState<Teacher | null>(null);

  const enrichedTeachers = useMemo(() => {
    return db.teachers
      .map((teacher) => {
        const groups = db.groups.filter((g) => g.teacherId === teacher.id);
        const groupIds = new Set(groups.map((g) => g.id));
        const studentCount = db.students.filter((s) => groupIds.has(s.groupId)).length;
        const stats = getTeacherAttendanceStats(db, teacher.id);
        return {
          teacher,
          groupCount: groups.length,
          studentCount,
          attendancePct: stats.percentage,
          hasAttendance: stats.total > 0,
        };
      })
      .filter((item) => {
        if (statusFilter !== 'all' && item.teacher.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          const full = \`\${item.teacher.lastName} \${item.teacher.firstName}\`.toLowerCase();
          return (
            full.includes(q) ||
            item.teacher.username.toLowerCase().includes(q) ||
            item.teacher.specialization.toLowerCase().includes(q) ||
            item.teacher.phone.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return b.teacher.createdAt.localeCompare(a.teacher.createdAt);
        }
        if (sortBy === 'groups') {
          return b.groupCount - a.groupCount;
        }
        return \`\${a.teacher.lastName} \${a.teacher.firstName}\`.localeCompare(
          \`\${b.teacher.lastName} \${b.teacher.firstName}\`
        );
      });
  }, [db, search, statusFilter, sortBy]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">O'qituvchilar</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Jami {db.teachers.length} nafar o'qituvchi · Faol:{' '}
            {db.teachers.filter((t) => t.status === 'active').length}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Yangi o'qituvchi qo'shish
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col md:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Ism, login, telefon yoki fan bo'yicha qidirish..."
          className="flex-1"
        />
        <div className="flex items-center gap-2 overflow-x-auto">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl shrink-0">
            {[
              { id: 'all', label: 'Barchasi' },
              { id: 'active', label: 'Faol' },
              { id: 'inactive', label: 'Faol emas' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
                className={\`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap \${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }\`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="az">Alifbo bo'yicha</option>
            <option value="newest">Eng yangilar</option>
            <option value="groups">Guruhlar soni bo'yicha</option>
          </select>
        </div>
      </div>

      {createdTeacherForGroup && (
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {createdTeacherForGroup.lastName} {createdTeacherForGroup.firstName} (@
              {createdTeacherForGroup.username}) yaratildi!
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Endi ushbu o'qituvchi uchun darhol birinchi guruhni yaratishingiz mumkin.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCreatedTeacherForGroup(null)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-white"
            >
              Keyinroq
            </button>
            <button
              type="button"
              onClick={() => {
                navigate(\`/admin/teachers/\${createdTeacherForGroup.id}\`);
              }}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              Profilga o'tish va guruh biriktirish
            </button>
          </div>
        </div>
      )}

      {enrichedTeachers.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="O'qituvchilar topilmadi"
          description="Qidiruv shartiga mos o'qituvchi mavjud emas yoki hali yangi o'qituvchi qo'shilmagan."
          actionLabel="Yangi o'qituvchi qo'shish"
          onAction={() => setCreateModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {enrichedTeachers.map(({ teacher, groupCount, studentCount, attendancePct, hasAttendance }) => (
            <div
              key={teacher.id}
              onClick={() => navigate(\`/admin/teachers/\${teacher.id}\`)}
              className="bg-white border border-slate-200/90 hover:border-blue-300 rounded-2xl p-5 cursor-pointer transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#0B1A33] text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {getInitials(teacher.firstName, teacher.lastName)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-900 truncate">
                        {teacher.lastName} {teacher.firstName}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">
                        @{teacher.username} · {teacher.specialization}
                      </p>
                    </div>
                  </div>
                  <span
                    className={\`text-xs font-semibold px-2.5 py-1 rounded-lg shrink-0 \${
                      teacher.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }\`}
                  >
                    {teacher.status === 'active' ? 'Faol' : 'Faol emas'}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-slate-600 font-mono-tabular">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{teacher.phone}</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                    <BookOpen className="w-3 h-3" />
                    Guruh
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">{groupCount}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                    <Users className="w-3 h-3" />
                    O'quvchi
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">{studentCount}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                    <UserCheck className="w-3 h-3" />
                    Davomat
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                    {hasAttendance ? \`\${attendancePct}%\` : '—'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <TeacherFormModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={(t) => setCreatedTeacherForGroup(t)}
      />

      {/* Optional quick group creation if user opens directly */}
      <GroupFormModal open={false} onClose={() => {}} />
    </div>
  );
};
`;export{e as default};