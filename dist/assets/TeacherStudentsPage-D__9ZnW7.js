var e=`import React, { useMemo, useState } from 'react';
import { Phone, Users } from 'lucide-react';
import { AttendanceBadge } from '../../components/ui/AttendanceBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { SearchInput } from '../../components/ui/SearchInput';
import { useData } from '../../context/DataContext';
import { getStudentAttendanceStats } from '../../services/analyticsService';
import { Student } from '../../types';
import { formatUzDate } from '../../utils/formatters';

export const TeacherStudentsPage: React.FC = () => {
  const { db, session } = useData();
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const teacherId = session?.teacherId || '';
  const myGroups = useMemo(
    () => db.groups.filter((g) => g.teacherId === teacherId),
    [db.groups, teacherId]
  );

  const myStudents = useMemo(() => {
    const myGroupIds = new Set(myGroups.map((g) => g.id));
    return db.students
      .filter((s) => myGroupIds.has(s.groupId))
      .filter((s) => {
        if (groupFilter !== 'all' && s.groupId !== groupFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            \`\${s.lastName} \${s.firstName}\`.toLowerCase().includes(q) ||
            s.phone.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.lastName.localeCompare(b.lastName));
  }, [db.students, myGroups, groupFilter, search]);

  const selectedStudentHistory = useMemo(() => {
    if (!selectedStudent) return [];
    const myGroupIds = new Set(myGroups.map((g) => g.id));
    return db.attendance
      .filter((a) => a.studentId === selectedStudent.id && myGroupIds.has(a.groupId))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.attendance, selectedStudent, myGroups]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">O'quvchilarim</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Faqat sizga biriktirilgan guruhlardagi o'quvchilar ({myStudents.length} nafar)
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="O'quvchi ismi yoki telefon..."
          className="flex-1"
        />
        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700"
        >
          <option value="all">Barcha guruhlarim</option>
          {myGroups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {myStudents.length === 0 ? (
        <EmptyState
          icon={Users}
          title="O'quvchilar topilmadi"
          description="Sizning guruhlaringizda o'quvchilar mavjud emas yoki qidiruv natija bermadi."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {myStudents.map((student) => {
            const grp = myGroups.find((g) => g.id === student.groupId);
            const stats = getStudentAttendanceStats(db, student.id);
            return (
              <button
                key={student.id}
                type="button"
                onClick={() => setSelectedStudent(student)}
                className="text-left bg-white border border-slate-200/90 hover:border-blue-300 rounded-2xl p-4 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      {student.lastName} {student.firstName}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{grp?.name}</p>
                  </div>
                  <span className="text-xs font-mono-tabular font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-lg shrink-0">
                    {stats.total > 0 ? \`\${stats.percentage}%\` : '—'}
                  </span>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span className="font-mono-tabular inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {student.phone}
                  </span>
                  <span className="tabular-nums text-slate-500">
                    {stats.keldi}/{stats.total} dars
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={
          selectedStudent
            ? \`\${selectedStudent.lastName} \${selectedStudent.firstName}\`
            : ''
        }
        subtitle={
          selectedStudent
            ? \`\${myGroups.find((g) => g.id === selectedStudent.groupId)?.name || ''} · \${selectedStudent.phone}\`
            : ''
        }
        size="md"
      >
        {selectedStudent && (
          <div className="space-y-4">
            <h4 className="text-xs font-semibold text-slate-500">
              Davomat tarixi ({selectedStudentHistory.length})
            </h4>
            {selectedStudentHistory.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                Hali davomat yozuvlari yo'q.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {selectedStudentHistory.map((rec) => (
                  <div
                    key={rec.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900">
                        {formatUzDate(rec.date)}
                      </p>
                      <p className="text-xs text-slate-500">{rec.groupNameSnapshot}</p>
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
        )}
      </Modal>
    </div>
  );
};
`;export{e as default};