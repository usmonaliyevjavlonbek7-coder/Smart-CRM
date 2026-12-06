var e=`import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRightLeft,
  BookOpen,
  Calendar,
  Clock,
  Edit3,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { GroupAttendanceWorkspace } from '../../components/attendance/GroupAttendanceWorkspace';
import { GroupFormModal } from '../../components/modals/GroupFormModal';
import { StudentFormModal } from '../../components/modals/StudentFormModal';
import { TransferStudentModal } from '../../components/modals/TransferStudentModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  getGroupAttendanceStats,
  getStudentAttendanceStats,
} from '../../services/analyticsService';
import { Student } from '../../types';

export const GroupDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { db, deleteGroup, deleteStudent } = useData();
  const { showToast } = useToast();

  const group = db.groups.find((g) => g.id === id);

  const [activeTab, setActiveTab] = useState<'attendance' | 'students'>('attendance');
  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [transferTarget, setTransferTarget] = useState<Student | null>(null);
  const [deleteGroupOpen, setDeleteGroupOpen] = useState(false);
  const [removeStudentTarget, setRemoveStudentTarget] = useState<Student | null>(null);

  const students = useMemo(
    () =>
      group
        ? db.students
            .filter((s) => s.groupId === group.id)
            .sort((a, b) => a.lastName.localeCompare(b.lastName))
        : [],
    [db.students, group]
  );

  const groupStats = useMemo(
    () => (group ? getGroupAttendanceStats(db, group.id) : null),
    [db, group]
  );

  if (!group || !groupStats) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Guruh topilmadi"
        description="Ushbu guruh mavjud emas yoki o'chirilgan."
        actionLabel="Guruhlarga qaytish"
        onAction={() => navigate('/admin/groups')}
      />
    );
  }

  const teacher = db.teachers.find((t) => t.id === group.teacherId);

  const handleDeleteGroup = () => {
    deleteGroup(group.id);
    showToast(
      'success',
      "Guruh o'chirildi",
      \`\${group.name} o'chirildi. Tarixiy davomat yozuvlari saqlab qolindi.\`
    );
    setDeleteGroupOpen(false);
    navigate('/admin/groups', { replace: true });
  };

  const handleDeleteStudent = () => {
    if (!removeStudentTarget) return;
    deleteStudent(removeStudentTarget.id);
    showToast(
      'success',
      "O'quvchi o'chirildi",
      \`\${removeStudentTarget.lastName} \${removeStudentTarget.firstName} o'chirildi.\`
    );
    setRemoveStudentTarget(null);
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => navigate('/admin/groups')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Guruhlar ro'yxati
      </button>

      {/* Group Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{group.name}</h2>
              <span
                className={\`text-xs font-semibold px-2.5 py-1 rounded-lg \${
                  group.status === 'active'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }\`}
              >
                {group.status === 'active' ? 'Faol' : 'Faol emas'}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">{group.course}</p>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-600">
              <span>
                O'qituvchi:{' '}
                <strong className="text-slate-900">
                  {teacher ? \`\${teacher.lastName} \${teacher.firstName}\` : 'Biriktirilmagan'}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                {group.lessonDays.join(', ')}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                <Clock className="w-4 h-4 text-slate-400" />
                {group.startTime} – {group.endTime} · {group.room || 'Asosiy xona'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAddStudentOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              O'quvchi qo'shish
            </button>
            <button
              type="button"
              onClick={() => setEditGroupOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <Edit3 className="w-4 h-4" />
              Tahrirlash
            </button>
            <button
              type="button"
              onClick={() => setDeleteGroupOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              O'chirish
            </button>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-slate-500">O'quvchilar soni</p>
            <p className="mt-0.5 text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
              {students.length} nafar
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Davomat foizi</p>
            <p className="mt-0.5 text-lg sm:text-xl font-bold text-blue-600 tabular-nums">
              {groupStats.total > 0 ? \`\${groupStats.percentage}%\` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Jami qaydlar</p>
            <p className="mt-0.5 text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
              {groupStats.total}
            </p>
          </div>
        </div>
      </div>

      {/* Main Section Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className={\`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors \${
            activeTab === 'attendance' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }\`}
        >
          Davomat va tarix
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('students')}
          className={\`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5 \${
            activeTab === 'students' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }\`}
        >
          <Users className="w-4 h-4" />
          O'quvchilar ({students.length})
        </button>
      </div>

      {activeTab === 'attendance' ? (
        <GroupAttendanceWorkspace group={group} students={students} />
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
          {students.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-500">Guruhda hali o'quvchilar yo'q.</p>
              <button
                type="button"
                onClick={() => setAddStudentOpen(true)}
                className="mt-3 min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
              >
                Birinchi o'quvchini qo'shish
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {students.map((student, idx) => {
                const sStats = getStudentAttendanceStats(db, student.id);
                return (
                  <div
                    key={student.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                  >
                    <div
                      onClick={() => navigate(\`/admin/students/\${student.id}\`)}
                      className="flex items-center gap-3 cursor-pointer min-w-0"
                    >
                      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 text-xs font-mono-tabular font-semibold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate hover:text-blue-600">
                          {student.lastName} {student.firstName}
                        </p>
                        <p className="text-xs text-slate-500 font-mono-tabular">
                          {student.phone} · Davomat:{' '}
                          {sStats.total > 0 ? \`\${sStats.percentage}%\` : '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setTransferTarget(student)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        Ko'chirish
                      </button>
                      <button
                        type="button"
                        onClick={() => setRemoveStudentTarget(student)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-xs font-semibold text-rose-600"
                      >
                        O'chirish
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <GroupFormModal
        open={editGroupOpen}
        onClose={() => setEditGroupOpen(false)}
        editingGroup={group}
      />

      <StudentFormModal
        open={addStudentOpen}
        onClose={() => setAddStudentOpen(false)}
        defaultGroupId={group.id}
      />

      <TransferStudentModal
        open={Boolean(transferTarget)}
        onClose={() => setTransferTarget(null)}
        student={transferTarget}
      />

      <ConfirmDialog
        open={deleteGroupOpen}
        onClose={() => setDeleteGroupOpen(false)}
        onConfirm={handleDeleteGroup}
        title="Guruhni o'chirish"
        description={\`"\${group.name}" guruhini o'chirishni tasdiqlaysizmi? Barcha tarixiy davomat yozuvlari arxivda saqlanib qoladi.\`}
        confirmLabel="Guruhni o'chirish"
      />

      <ConfirmDialog
        open={Boolean(removeStudentTarget)}
        onClose={() => setRemoveStudentTarget(null)}
        onConfirm={handleDeleteStudent}
        title="O'quvchini o'chirish"
        description={
          removeStudentTarget
            ? \`\${removeStudentTarget.lastName} \${removeStudentTarget.firstName}ni tizimdan o'chirishni tasdiqlaysizmi?\`
            : ''
        }
        confirmLabel="O'chirish"
      />
    </div>
  );
};
`;export{e as default};