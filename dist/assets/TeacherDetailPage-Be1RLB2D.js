var e=`import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Edit3,
  KeyRound,
  Phone,
  Plus,
  Power,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { GroupFormModal } from '../../components/modals/GroupFormModal';
import { StudentFormModal } from '../../components/modals/StudentFormModal';
import { TeacherFormModal } from '../../components/modals/TeacherFormModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  getGroupAttendanceStats,
  getTeacherAttendanceStats,
} from '../../services/analyticsService';
import { formatUzDateTime, getInitials } from '../../utils/formatters';

export const TeacherDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    db,
    toggleTeacherStatus,
    changeTeacherPassword,
    deleteTeacherWithReassignment,
    updateGroup,
  } = useData();
  const { showToast } = useToast();

  const teacher = db.teachers.find((t) => t.id === id);

  const [editOpen, setEditOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [assignExistingOpen, setAssignExistingOpen] = useState(false);
  const [selectedExistingGroupId, setSelectedExistingGroupId] = useState('');
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [reassignTeacherId, setReassignTeacherId] = useState('');

  const assignedGroups = useMemo(
    () => (teacher ? db.groups.filter((g) => g.teacherId === teacher.id) : []),
    [db.groups, teacher]
  );

  const unassignedOrOtherGroups = useMemo(
    () => (teacher ? db.groups.filter((g) => g.teacherId !== teacher.id) : []),
    [db.groups, teacher]
  );

  const teacherStudents = useMemo(() => {
    const ids = new Set(assignedGroups.map((g) => g.id));
    return db.students.filter((s) => ids.has(s.groupId));
  }, [db.students, assignedGroups]);

  const teacherStats = useMemo(
    () => (teacher ? getTeacherAttendanceStats(db, teacher.id) : null),
    [db, teacher]
  );

  const recentLogs = useMemo(() => {
    if (!teacher) return [];
    const groupIds = new Set(assignedGroups.map((g) => g.id));
    return db.activityLogs
      .filter(
        (l) =>
          l.targetId === teacher.id ||
          l.userId === teacher.userId ||
          groupIds.has(l.targetId)
      )
      .slice(0, 8);
  }, [db.activityLogs, teacher, assignedGroups]);

  if (!teacher || !teacherStats) {
    return (
      <EmptyState
        icon={Users}
        title="O'qituvchi topilmadi"
        description="So'ralgan o'qituvchi mavjud emas yoki tizimdan o'chirilgan."
        actionLabel="O'qituvchilar ro'yxatiga qaytish"
        onAction={() => navigate('/admin/teachers')}
      />
    );
  }

  const otherTeachers = db.teachers.filter((t) => t.id !== teacher.id);

  const handleToggleStatus = () => {
    toggleTeacherStatus(teacher.id);
    showToast(
      'info',
      'Holat yangilandi',
      teacher.status === 'active'
        ? \`\${teacher.lastName} \${teacher.firstName} faolsizlantirildi.\`
        : \`\${teacher.lastName} \${teacher.firstName} faollashtirildi.\`
    );
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      changeTeacherPassword(teacher.id, newPassword);
      showToast('success', 'Parol yangilandi', "O'qituvchi uchun yangi parol saqlandi.");
      setNewPassword('');
      setPasswordModalOpen(false);
    } catch (err) {
      showToast('error', 'Xatolik', err instanceof Error ? err.message : 'Xatolik yuz berdi');
    }
  };

  const handleAssignExistingGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const grp = db.groups.find((g) => g.id === selectedExistingGroupId);
    if (!grp) return;
    updateGroup(grp.id, {
      name: grp.name,
      teacherId: teacher.id,
      course: grp.course,
      lessonDays: grp.lessonDays,
      startTime: grp.startTime,
      endTime: grp.endTime,
      startDate: grp.startDate,
      room: grp.room,
      description: grp.description,
      status: grp.status,
    });
    showToast(
      'success',
      'Guruh biriktirildi',
      \`"\${grp.name}" guruhi \${teacher.lastName} \${teacher.firstName}ga o'tkazildi.\`
    );
    setAssignExistingOpen(false);
    setSelectedExistingGroupId('');
  };

  const handleDeleteConfirm = () => {
    try {
      deleteTeacherWithReassignment(teacher.id, reassignTeacherId || null);
      showToast(
        'success',
        "O'qituvchi o'chirildi",
        assignedGroups.length > 0
          ? 'Guruhlar va tarixiy ma’lumotlar xavfsiz qayta biriktirildi.'
          : "O'qituvchi tizimdan o'chirildi."
      );
      setDeleteDialogOpen(false);
      navigate('/admin/teachers', { replace: true });
    } catch (err) {
      showToast('error', 'Xatolik', err instanceof Error ? err.message : 'Xatolik');
    }
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/admin/teachers')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        O'qituvchilar ro'yxati
      </button>

      {/* Profile Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#0B1A33] text-white font-bold text-xl flex items-center justify-center shrink-0">
              {getInitials(teacher.firstName, teacher.lastName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {teacher.lastName} {teacher.firstName}
                </h2>
                <span
                  className={\`text-xs font-semibold px-2.5 py-1 rounded-lg \${
                    teacher.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }\`}
                >
                  {teacher.status === 'active' ? 'Faol' : 'Faol emas'}
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                @{teacher.username} · {teacher.specialization}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <p className="text-xs sm:text-sm text-slate-600 font-mono-tabular flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {teacher.phone}
                </p>
                {teacher.email && (
                  <span className="text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md font-medium">
                    Google: {teacher.email}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <Edit3 className="w-4 h-4" />
              Tahrirlash
            </button>
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <KeyRound className="w-4 h-4" />
              Parol
            </button>
            <button
              type="button"
              onClick={handleToggleStatus}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <Power className="w-4 h-4" />
              {teacher.status === 'active' ? 'Faolsizlantirish' : 'Faollashtirish'}
            </button>
            <button
              type="button"
              onClick={() => {
                setReassignTeacherId(otherTeachers[0]?.id || '');
                setDeleteDialogOpen(true);
              }}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              O'chirish
            </button>
          </div>
        </div>

        {/* Teacher Metrics */}
        <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-slate-500">Biriktirilgan guruhlar</p>
            <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {assignedGroups.length} ta
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Jami o'quvchilar</p>
            <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {teacherStudents.length} nafar
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">O'rtacha davomat</p>
            <p className="mt-1 text-xl font-bold text-emerald-600 tabular-nums">
              {teacherStats.total > 0 ? \`\${teacherStats.percentage}%\` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Jami qaydlar</p>
            <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {teacherStats.total} ta
            </p>
          </div>
        </div>
      </div>

      {/* Assigned Groups */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Biriktirilgan guruhlar</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              O'qituvchi tizimga kirganida aynan shu guruhlarni ko'radi
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {unassignedOrOtherGroups.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedExistingGroupId(unassignedOrOtherGroups[0].id);
                  setAssignExistingOpen(true);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                Mavjud guruhni biriktirish
              </button>
            )}
            <button
              type="button"
              onClick={() => setGroupModalOpen(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Yangi guruh yaratish
            </button>
          </div>
        </div>

        {assignedGroups.length === 0 ? (
          <div className="py-8 text-center">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="mt-2 text-sm text-slate-500">
              Ushbu o'qituvchiga hali guruh biriktirilmagan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {assignedGroups.map((group) => {
              const count = db.students.filter((s) => s.groupId === group.id).length;
              const stats = getGroupAttendanceStats(db, group.id);
              return (
                <div
                  key={group.id}
                  onClick={() => navigate(\`/admin/groups/\${group.id}\`)}
                  className="p-4 rounded-xl border border-slate-200 hover:border-blue-400 cursor-pointer transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{group.name}</h4>
                    <span className="text-xs font-mono-tabular font-semibold text-blue-600">
                      {stats.total > 0 ? \`\${stats.percentage}%\` : '—'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{group.course}</p>
                  <p className="text-xs text-slate-600 mt-2">
                    {group.lessonDays.join(', ')} · {group.startTime}–{group.endTime}
                  </p>
                  <p className="text-xs font-semibold text-slate-800 mt-2 tabular-nums">
                    {count} nafar o'quvchi
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Students & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">
              O'qituvchi o'quvchilari ({teacherStudents.length})
            </h3>
            {assignedGroups.length > 0 && (
              <button
                type="button"
                onClick={() => setStudentModalOpen(true)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                O'quvchi qo'shish
              </button>
            )}
          </div>
          {teacherStudents.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              O'quvchilar ro'yxati bo'sh.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {teacherStudents.map((s) => {
                const grp = assignedGroups.find((g) => g.id === s.groupId);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigate(\`/admin/students/\${s.id}\`)}
                    className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 -mx-2 rounded-lg"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {s.lastName} {s.firstName}
                      </p>
                      <p className="text-xs text-slate-500">{grp?.name}</p>
                    </div>
                    <span className="text-xs font-mono-tabular text-slate-500">{s.phone}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-900 mb-4">So'nggi harakatlar</h3>
          {recentLogs.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">Faoliyat yozuvlari yo'q.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentLogs.map((l) => (
                <div key={l.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-xs sm:text-sm text-slate-800">{l.description}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {formatUzDateTime(l.timestamp)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <TeacherFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingTeacher={teacher}
      />

      <GroupFormModal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        defaultTeacherId={teacher.id}
      />

      <StudentFormModal
        open={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        defaultGroupId={assignedGroups[0]?.id}
      />

      <Modal
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="O'qituvchi parolini o'zgartirish"
        subtitle={\`\${teacher.lastName} \${teacher.firstName} (@\${teacher.username})\`}
        size="sm"
      >
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Yangi parol *</label>
            <input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Kamida 4 ta belgi"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Parolni saqlash
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={assignExistingOpen}
        onClose={() => setAssignExistingOpen(false)}
        title="Mavjud guruhni biriktirish"
        subtitle={\`\${teacher.lastName} \${teacher.firstName}ga guruh o'tkazish\`}
        size="sm"
      >
        <form onSubmit={handleAssignExistingGroup} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Guruhni tanlang
            </label>
            <select
              value={selectedExistingGroupId}
              onChange={(e) => setSelectedExistingGroupId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
            >
              {unassignedOrOtherGroups.map((g) => {
                const owner = db.teachers.find((t) => t.id === g.teacherId);
                return (
                  <option key={g.id} value={g.id}>
                    {g.name} ({owner ? \`\${owner.lastName} \${owner.firstName}\` : 'Biriktirilmagan'})
                  </option>
                );
              })}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAssignExistingOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Biriktirish
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="O'qituvchini o'chirish"
        description={\`\${teacher.lastName} \${teacher.firstName} hisobini o'chirishni tasdiqlaysizmi? Guruhlar va o'quvchilar o'chirilmaydi.\`}
        confirmLabel="O'chirishni tasdiqlash"
      >
        {assignedGroups.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
            <p className="text-xs font-semibold text-amber-900">
              Ushbu o'qituvchiga {assignedGroups.length} ta guruh biriktirilgan. Guruhlarni kimga o'tkazamiz?
            </p>
            <select
              value={reassignTeacherId}
              onChange={(e) => setReassignTeacherId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs sm:text-sm"
            >
              <option value="">O'qituvchisiz qoldirish (keyin biriktirish)</option>
              {otherTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.lastName} {t.firstName} — {t.specialization}
                </option>
              ))}
            </select>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
};
`;export{e as default};