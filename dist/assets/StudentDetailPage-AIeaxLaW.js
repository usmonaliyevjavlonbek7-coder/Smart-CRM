var e=`import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRightLeft, Edit3, Phone, Users } from 'lucide-react';
import { StudentFormModal } from '../../components/modals/StudentFormModal';
import { TransferStudentModal } from '../../components/modals/TransferStudentModal';
import { AttendanceBadge } from '../../components/ui/AttendanceBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { useData } from '../../context/DataContext';
import { getStudentAttendanceStats } from '../../services/analyticsService';
import { formatUzDate, getInitials } from '../../utils/formatters';

export const StudentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { db } = useData();

  const student = db.students.find((s) => s.id === id);
  const [editOpen, setEditOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);

  const history = useMemo(
    () =>
      student
        ? db.attendance
            .filter((a) => a.studentId === student.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [db.attendance, student]
  );

  const enrollments = useMemo(
    () =>
      student
        ? db.enrollments
            .filter((e) => e.studentId === student.id)
            .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt))
        : [],
    [db.enrollments, student]
  );

  const stats = useMemo(
    () => (student ? getStudentAttendanceStats(db, student.id) : null),
    [db, student]
  );

  if (!student || !stats) {
    return (
      <EmptyState
        icon={Users}
        title="O'quvchi topilmadi"
        description="So'ralgan o'quvchi tizimda mavjud emas."
        actionLabel="O'quvchilar ro'yxatiga qaytish"
        onAction={() => navigate('/admin/students')}
      />
    );
  }

  const group = db.groups.find((g) => g.id === student.groupId);
  const teacher = group ? db.teachers.find((t) => t.id === group.teacherId) : undefined;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/admin/students')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        O'quvchilar ro'yxati
      </button>

      {/* Profile Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
              {getInitials(student.firstName, student.lastName)}
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                {student.lastName} {student.firstName}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Guruh: <strong className="text-slate-800">{group?.name || 'Guruhsiz'}</strong>
                {teacher ? \` · O'qituvchi: \${teacher.lastName} \${teacher.firstName}\` : ''}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 font-mono-tabular">
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {student.phone}
                </span>
                {student.parentPhone && <span>Ota-ona: {student.parentPhone}</span>}
                <span>Qo'shilgan: {formatUzDate(student.registrationDate)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTransferOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <ArrowRightLeft className="w-4 h-4" />
              Guruhga o'tkazish
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Edit3 className="w-4 h-4" />
              Tahrirlash
            </button>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-slate-500">Davomat foizi</p>
            <p className="mt-1 text-2xl font-bold text-blue-600 tabular-nums">
              {stats.total > 0 ? \`\${stats.percentage}%\` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Kelgan kunlar</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums">{stats.keldi}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Sababli</p>
            <p className="mt-1 text-2xl font-bold text-amber-600 tabular-nums">{stats.sababli}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Sababsiz</p>
            <p className="mt-1 text-2xl font-bold text-rose-600 tabular-nums">{stats.sababsiz}</p>
          </div>
        </div>
      </div>

      {/* Attendance History + Enrollment History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-5">
          <h3 className="text-base font-bold text-slate-900 mb-4">
            To'liq davomat tarixi ({history.length})
          </h3>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Hali davomat yozuvlari mavjud emas.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.map((rec) => (
                <div
                  key={rec.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {formatUzDate(rec.date)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {rec.groupNameSnapshot} · Belgiladi: {rec.markedByName}
                    </p>
                  </div>
                  <AttendanceBadge
                    status={rec.status}
                    reason={rec.customReason || rec.excuseReason}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 h-fit">
          <h3 className="text-base font-bold text-slate-900 mb-4">Guruhlar tarixi</h3>
          {enrollments.length === 0 ? (
            <p className="text-sm text-slate-500">Yozuvlar yo'q.</p>
          ) : (
            <div className="space-y-3">
              {enrollments.map((e) => (
                <div key={e.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-sm font-semibold text-slate-900">{e.groupNameSnapshot}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Boshlagan: {formatUzDate(e.joinedAt)}
                  </p>
                  {e.leftAt && (
                    <p className="text-xs text-slate-500">Chiqgan: {formatUzDate(e.leftAt)}</p>
                  )}
                  <p className="text-[11px] font-semibold text-blue-600 mt-1">
                    {e.status === 'active'
                      ? 'Joriy guruh'
                      : e.status === 'transferred'
                        ? "Boshqa guruhga o'tgan"
                        : 'Chiqarilgan'}
                  </p>
                </div>
              ))}
            </div>
          )}
          {student.notes && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-500">Eslatma</p>
              <p className="text-sm text-slate-700 mt-1">{student.notes}</p>
            </div>
          )}
        </div>
      </div>

      <StudentFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingStudent={student}
      />

      <TransferStudentModal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        student={student}
      />
    </div>
  );
};
`;export{e as default};