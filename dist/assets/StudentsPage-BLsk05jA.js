var e=`import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRightLeft, Edit3, Plus, Trash2, Users } from 'lucide-react';
import { StudentFormModal } from '../../components/modals/StudentFormModal';
import { TransferStudentModal } from '../../components/modals/TransferStudentModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { SearchInput } from '../../components/ui/SearchInput';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { getStudentAttendanceStats } from '../../services/analyticsService';
import { Student, StudentStatus } from '../../types';

const STATUS_LABELS: Record<StudentStatus, { label: string; cls: string }> = {
  active: { label: 'Faol', cls: 'bg-emerald-50 text-emerald-700' },
  paused: { label: "To'xtatilgan", cls: 'bg-amber-50 text-amber-700' },
  graduated: { label: 'Bitirgan', cls: 'bg-blue-50 text-blue-700' },
  inactive: { label: 'Faol emas', cls: 'bg-slate-100 text-slate-600' },
};

export const StudentsPage: React.FC = () => {
  const { db, deleteStudent } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [teacherFilter, setTeacherFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StudentStatus>('all');
  const [sortBy, setSortBy] = useState<'az' | 'newest' | 'oldest' | 'highest' | 'lowest'>('az');

  const [createOpen, setCreateOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [transferTarget, setTransferTarget] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const enriched = useMemo(() => {
    return db.students
      .map((student) => {
        const group = db.groups.find((g) => g.id === student.groupId);
        const teacher = group ? db.teachers.find((t) => t.id === group.teacherId) : undefined;
        const stats = getStudentAttendanceStats(db, student.id);
        return {
          student,
          group,
          teacher,
          stats,
        };
      })
      .filter(({ student, group }) => {
        if (groupFilter !== 'all' && student.groupId !== groupFilter) return false;
        if (teacherFilter !== 'all' && group?.teacherId !== teacherFilter) return false;
        if (statusFilter !== 'all' && student.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            \`\${student.lastName} \${student.firstName}\`.toLowerCase().includes(q) ||
            \`\${student.firstName} \${student.lastName}\`.toLowerCase().includes(q) ||
            student.phone.toLowerCase().includes(q) ||
            (group?.name || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return b.student.registrationDate.localeCompare(a.student.registrationDate);
        if (sortBy === 'oldest') return a.student.registrationDate.localeCompare(b.student.registrationDate);
        if (sortBy === 'highest') return b.stats.percentage - a.stats.percentage;
        if (sortBy === 'lowest') return a.stats.percentage - b.stats.percentage;
        return \`\${a.student.lastName} \${a.student.firstName}\`.localeCompare(
          \`\${b.student.lastName} \${b.student.firstName}\`
        );
      });
  }, [db, search, groupFilter, teacherFilter, statusFilter, sortBy]);

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteStudent(deleteTarget.id);
    showToast(
      'success',
      "O'quvchi o'chirildi",
      \`\${deleteTarget.lastName} \${deleteTarget.firstName} ro'yxatdan o'chirildi.\`
    );
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">O'quvchilar</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Jami {db.students.length} nafar o'quvchi · Ko'rsatilmoqda: {enriched.length}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingStudent(null);
            setCreateOpen(true);
          }}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          O'quvchi qo'shish
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Ism, familiya, telefon yoki guruh..."
          className="md:col-span-4"
        />
        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="md:col-span-2 min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700"
        >
          <option value="all">Barcha guruhlar</option>
          {db.groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
          className="md:col-span-2 min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700"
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
          className="md:col-span-2 min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700"
        >
          <option value="all">Barcha holatlar</option>
          <option value="active">Faol</option>
          <option value="paused">To'xtatilgan</option>
          <option value="graduated">Bitirgan</option>
          <option value="inactive">Faol emas</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="md:col-span-2 min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700"
        >
          <option value="az">Alifbo (A-Z)</option>
          <option value="newest">Eng yangilar</option>
          <option value="oldest">Eng eskilar</option>
          <option value="highest">Yuqori davomat</option>
          <option value="lowest">Past davomat</option>
        </select>
      </div>

      {enriched.length === 0 ? (
        <EmptyState
          icon={Users}
          title="O'quvchilar topilmadi"
          description="Filtrlar bo'yicha o'quvchi topilmadi yoki hali ro'yxatga olinmagan."
          actionLabel="Yangi o'quvchi qo'shish"
          onAction={() => {
            setEditingStudent(null);
            setCreateOpen(true);
          }}
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">O'quvchi</th>
                  <th className="py-3 px-4 font-semibold">Telefon</th>
                  <th className="py-3 px-4 font-semibold">Guruh</th>
                  <th className="py-3 px-4 font-semibold">O'qituvchi</th>
                  <th className="py-3 px-4 font-semibold text-right">Davomat</th>
                  <th className="py-3 px-4 font-semibold">Holat</th>
                  <th className="py-3 px-4 font-semibold text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enriched.map(({ student, group, teacher, stats }) => {
                  const st = STATUS_LABELS[student.status];
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                      <td
                        onClick={() => navigate(\`/admin/students/\${student.id}\`)}
                        className="py-3 px-4 font-semibold text-slate-900 cursor-pointer hover:text-blue-600"
                      >
                        {student.lastName} {student.firstName}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">
                        {student.phone}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {group ? (
                          <button
                            type="button"
                            onClick={() => navigate(\`/admin/groups/\${group.id}\`)}
                            className="hover:text-blue-600 font-medium"
                          >
                            {group.name}
                          </button>
                        ) : (
                          <span className="text-slate-400">Guruhsiz</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {teacher ? \`\${teacher.lastName} \${teacher.firstName}\` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                        {stats.total > 0 ? \`\${stats.percentage}%\` : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className={\`px-2.5 py-1 rounded-lg text-xs font-semibold \${st.cls}\`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Guruhni o'zgartirish"
                            onClick={() => setTransferTarget(student)}
                            className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                          >
                            <ArrowRightLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            title="Tahrirlash"
                            onClick={() => {
                              setEditingStudent(student);
                              setCreateOpen(true);
                            }}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            title="O'chirish"
                            onClick={() => setDeleteTarget(student)}
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
            {enriched.map(({ student, group, stats }) => {
              const st = STATUS_LABELS[student.status];
              return (
                <div
                  key={student.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      onClick={() => navigate(\`/admin/students/\${student.id}\`)}
                      className="min-w-0 cursor-pointer"
                    >
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {student.lastName} {student.firstName}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                        {student.phone}
                      </p>
                    </div>
                    <span className={\`px-2 py-0.5 rounded-lg text-[11px] font-semibold shrink-0 \${st.cls}\`}>
                      {st.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <span className="truncate font-medium">
                      {group?.name || 'Guruhsiz'}
                    </span>
                    <span className="font-mono-tabular font-bold text-blue-600 shrink-0">
                      {stats.total > 0 ? \`\${stats.percentage}%\` : '—'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate(\`/admin/students/\${student.id}\`)}
                      className="flex-1 min-h-[40px] rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold"
                    >
                      Profil
                    </button>
                    <button
                      type="button"
                      onClick={() => setTransferTarget(student)}
                      className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold"
                    >
                      Ko'chirish
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStudent(student);
                        setCreateOpen(true);
                      }}
                      className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold"
                    >
                      Tahrir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <StudentFormModal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setEditingStudent(null);
        }}
        editingStudent={editingStudent}
      />

      <TransferStudentModal
        open={Boolean(transferTarget)}
        onClose={() => setTransferTarget(null)}
        student={transferTarget}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="O'quvchini o'chirish"
        description={
          deleteTarget
            ? \`\${deleteTarget.lastName} \${deleteTarget.firstName}ni o'chirishni tasdiqlaysizmi?\`
            : ''
        }
        confirmLabel="O'chirish"
      />
    </div>
  );
};
`;export{e as default};