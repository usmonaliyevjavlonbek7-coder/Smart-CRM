var e=`import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCheck,
  CheckCircle2,
  Clock,
  History,
  Save,
  XCircle,
} from 'lucide-react';
import { AttendanceBadge } from '../ui/AttendanceBadge';
import { SearchInput } from '../ui/SearchInput';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { calculateAttendanceSummary } from '../../services/analyticsService';
import { AttendanceStatus, ExcuseReason, Group, Student } from '../../types';
import {
  formatUzDate,
  formatUzShortDate,
  getOffsetDateISO,
  getTodayISO,
} from '../../utils/formatters';

interface DraftAttendance {
  status: AttendanceStatus;
  excuseReason: ExcuseReason;
  customReason: string;
}

interface GroupAttendanceWorkspaceProps {
  group: Group;
  students: Student[];
}

export const GroupAttendanceWorkspace: React.FC<GroupAttendanceWorkspaceProps> = ({
  group,
  students,
}) => {
  const { db, saveGroupAttendance } = useData();
  const { showToast } = useToast();

  const todayISO = getTodayISO();
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [subTab, setSubTab] = useState<'mark' | 'history'>('mark');
  const [historyRange, setHistoryRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');
  const [drafts, setDrafts] = useState<Record<string, DraftAttendance>>({});
  const [dirty, setDirty] = useState(false);

  const quickDates = useMemo(() => {
    const arr: string[] = [];
    for (let i = 4; i >= 0; i--) {
      arr.push(getOffsetDateISO(-i, todayISO));
    }
    return arr;
  }, [todayISO]);

  // Existing attendance records for group & selected date
  const existingForDate = useMemo(
    () => db.attendance.filter((a) => a.groupId === group.id && a.date === selectedDate),
    [db.attendance, group.id, selectedDate]
  );

  // Sync draft state whenever date, group, or saved records change
  useEffect(() => {
    const initial: Record<string, DraftAttendance> = {};
    students.forEach((student) => {
      const existing = existingForDate.find((r) => r.studentId === student.id);
      initial[student.id] = {
        status: existing?.status || 'keldi',
        excuseReason: existing?.excuseReason || 'Kasallik',
        customReason: existing?.customReason || '',
      };
    });
    setDrafts(initial);
    setDirty(false);
  }, [students, existingForDate, selectedDate, group.id]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: {
        status,
        excuseReason: prev[studentId]?.excuseReason || 'Kasallik',
        customReason: prev[studentId]?.customReason || '',
      },
    }));
    setDirty(true);
  };

  const setStudentReason = (
    studentId: string,
    excuseReason: ExcuseReason,
    customReason?: string
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status: 'sababli',
        excuseReason,
        customReason: customReason !== undefined ? customReason : prev[studentId]?.customReason || '',
      },
    }));
    setDirty(true);
  };

  const markAllPresent = () => {
    const next: Record<string, DraftAttendance> = {};
    students.forEach((s) => {
      next[s.id] = {
        status: 'keldi',
        excuseReason: 'Kasallik',
        customReason: '',
      };
    });
    setDrafts(next);
    setDirty(true);
    showToast('info', "Barcha o'quvchilar 'Keldi' etib belgilandi", 'Saqlash tugmasini bosing.');
  };

  const handleSave = () => {
    if (students.length === 0) return;
    try {
      const entries = students.map((s) => {
        const d = drafts[s.id] || { status: 'keldi', excuseReason: 'Kasallik', customReason: '' };
        return {
          studentId: s.id,
          status: d.status,
          excuseReason: d.status === 'sababli' ? d.excuseReason : undefined,
          customReason: d.status === 'sababli' ? d.customReason : undefined,
        };
      });
      saveGroupAttendance(group.id, selectedDate, entries);
      setDirty(false);
      showToast(
        'success',
        'Davomat saqlandi!',
        \`\${group.name} (\${formatUzDate(selectedDate)}) uchun \${entries.length} nafar o'quvchi qayd etildi.\`
      );
    } catch (err) {
      showToast('error', 'Saqlashda xatolik', err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const currentStatus = drafts[s.id]?.status || 'keldi';
      if (statusFilter !== 'all' && currentStatus !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          \`\${s.lastName} \${s.firstName}\`.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, drafts, statusFilter, search]);

  const draftSummary = useMemo(() => {
    let keldi = 0;
    let sababli = 0;
    let sababsiz = 0;
    students.forEach((s) => {
      const st = drafts[s.id]?.status || 'keldi';
      if (st === 'keldi') keldi++;
      else if (st === 'sababli') sababli++;
      else sababsiz++;
    });
    return { keldi, sababli, sababsiz };
  }, [students, drafts]);

  // History calculations
  const groupRecords = useMemo(
    () => db.attendance.filter((a) => a.groupId === group.id),
    [db.attendance, group.id]
  );

  const groupedByDate = useMemo(() => {
    const map = new Map<string, typeof groupRecords>();
    groupRecords.forEach((r) => {
      const arr = map.get(r.date) || [];
      arr.push(r);
      map.set(r.date, arr);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .filter(([date]) => {
        if (historyRange === 'weekly') return date >= getOffsetDateISO(-7, todayISO);
        if (historyRange === 'monthly') return date >= getOffsetDateISO(-30, todayISO);
        return true;
      });
  }, [groupRecords, historyRange, todayISO]);

  const hasSavedForSelectedDate = existingForDate.length > 0;

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('mark')}
            className={\`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors \${
              subTab === 'mark' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }\`}
          >
            Davomat olish
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={\`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5 \${
              subTab === 'history' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }\`}
          >
            <History className="w-3.5 h-3.5" />
            Davomat tarixi ({groupedByDate.length})
          </button>
        </div>

        {subTab === 'mark' && (
          <div className="text-xs font-medium">
            {hasSavedForSelectedDate ? (
              <span className="text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                Bu sana uchun saqlangan (tahrirlash mumkin)
              </span>
            ) : (
              <span className="text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg">
                Bu sana uchun hali saqlanmagan
              </span>
            )}
          </div>
        )}
      </div>

      {subTab === 'mark' ? (
        <>
          {/* Date Scroller + Calendar Input */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {quickDates.map((d) => {
                  const isSel = d === selectedDate;
                  const isSaved = db.attendance.some((a) => a.groupId === group.id && a.date === d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDate(d)}
                      className={\`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 border transition-colors \${
                        isSel
                          ? 'bg-[#0B1A33] border-[#0B1A33] text-white'
                          : isSaved
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 hover:bg-emerald-100/70'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }\`}
                    >
                      {d === todayISO ? 'Bugun' : formatUzShortDate(d)}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Calendar className="w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={selectedDate}
                  max={todayISO}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="min-h-[40px] px-3 py-1.5 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Search, Filter & Mark All Present */}
            <div className="flex flex-col md:flex-row gap-2.5 pt-2 border-t border-slate-100">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="O'quvchini qidirish..."
                className="flex-1"
              />
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
                  {[
                    { id: 'all', label: \`Barchasi (\${students.length})\` },
                    { id: 'keldi', label: \`Keldi (\${draftSummary.keldi})\` },
                    { id: 'sababli', label: \`Sababli (\${draftSummary.sababli})\` },
                    { id: 'sababsiz', label: \`Sababsiz (\${draftSummary.sababsiz})\` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
                      className={\`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap \${
                        statusFilter === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }\`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={markAllPresent}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <CheckCheck className="w-4 h-4" />
                  Barchasini "Keldi" belgilash
                </button>
              </div>
            </div>
          </div>

          {/* Student Attendance Cards (Mobile-first ergonomic tap controls) */}
          {students.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              Ushbu guruhda hali o'quvchilar mavjud emas.
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              Qidiruv yoki filtr bo'yicha o'quvchi topilmadi.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredStudents.map((student, idx) => {
                const draft = drafts[student.id] || {
                  status: 'keldi',
                  excuseReason: 'Kasallik',
                  customReason: '',
                };

                return (
                  <div
                    key={student.id}
                    className="bg-white border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 text-xs font-mono-tabular font-semibold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                            {student.lastName} {student.firstName}
                          </p>
                          <p className="text-xs text-slate-500 font-mono-tabular">
                            {student.phone}
                          </p>
                        </div>
                      </div>

                      {/* 3 Large One-Handed Tap Status Buttons */}
                      <div className="grid grid-cols-3 gap-2 sm:w-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => setStudentStatus(student.id, 'keldi')}
                          className={\`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer \${
                            draft.status === 'keldi'
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-emerald-50'
                          }\`}
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Keldi</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStudentStatus(student.id, 'sababli')}
                          className={\`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer \${
                            draft.status === 'sababli'
                              ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-amber-50'
                          }\`}
                        >
                          <Clock className="w-4 h-4 shrink-0" />
                          <span>Sababli</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStudentStatus(student.id, 'sababsiz')}
                          className={\`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer \${
                            draft.status === 'sababsiz'
                              ? 'bg-rose-600 border-rose-600 text-white shadow-sm'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-rose-50'
                          }\`}
                        >
                          <XCircle className="w-4 h-4 shrink-0" />
                          <span>Sababsiz</span>
                        </button>
                      </div>
                    </div>

                    {/* Sababli Reason Picker */}
                    {draft.status === 'sababli' && (
                      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2.5">
                        <span className="text-xs font-semibold text-slate-600 shrink-0">
                          Sabab turi:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {(['Kasallik', 'Oilaviy sabab', 'Boshqa sabab'] as ExcuseReason[]).map(
                            (reason) => (
                              <button
                                key={reason}
                                type="button"
                                onClick={() => setStudentReason(student.id, reason)}
                                className={\`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors \${
                                  draft.excuseReason === reason
                                    ? 'bg-amber-100 border-amber-400 text-amber-900'
                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                }\`}
                              >
                                {reason}
                              </button>
                            )
                          )}
                        </div>
                        <input
                          type="text"
                          value={draft.customReason}
                          onChange={(e) =>
                            setStudentReason(student.id, draft.excuseReason, e.target.value)
                          }
                          placeholder="Qo'shimcha izoh (ixtiyoriy)..."
                          className="flex-1 min-h-[38px] px-3 py-1.5 border border-slate-200 rounded-xl text-xs focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Desktop Save Bar */}
          {students.length > 0 && (
            <div className="hidden lg:flex items-center justify-between bg-white border border-slate-200 rounded-2xl p-4">
              <div className="flex items-center gap-4 text-sm">
                <span className="font-semibold text-emerald-700 tabular-nums">
                  Keldi: {draftSummary.keldi}
                </span>
                <span className="text-slate-300">·</span>
                <span className="font-semibold text-amber-700 tabular-nums">
                  Sababli: {draftSummary.sababli}
                </span>
                <span className="text-slate-300">·</span>
                <span className="font-semibold text-rose-700 tabular-nums">
                  Sababsiz: {draftSummary.sababsiz}
                </span>
              </div>
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <Save className="w-4 h-4" />
                {hasSavedForSelectedDate ? 'Davomatni yangilash' : 'Davomatni saqlash'}
              </button>
            </div>
          )}

          {/* Mobile Sticky Bottom Save CTA */}
          {students.length > 0 && (
            <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2.5 pb-safe">
              <div className="flex items-center justify-between gap-3">
                <div className="text-[11px] font-semibold text-slate-600 tabular-nums leading-tight">
                  <span className="text-emerald-700">{draftSummary.keldi} keldi</span>
                  <span className="mx-1">·</span>
                  <span className="text-amber-700">{draftSummary.sababli} sababli</span>
                  <span className="mx-1">·</span>
                  <span className="text-rose-700">{draftSummary.sababsiz} sababsiz</span>
                </div>
                <button
                  type="button"
                  onClick={handleSave}
                  className={\`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 shrink-0 transition-colors \${
                    dirty ? 'bg-blue-600 hover:bg-blue-700' : 'bg-[#0B1A33] hover:bg-blue-700'
                  }\`}
                >
                  <Save className="w-4 h-4" />
                  Saqlash
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        /* History Tab */
        <div className="space-y-4">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
            {[
              { id: 'daily', label: 'Barcha kunlar' },
              { id: 'weekly', label: 'Haftalik (7 kun)' },
              { id: 'monthly', label: 'Oylik (30 kun)' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setHistoryRange(r.id as typeof historyRange)}
                className={\`px-3 py-1.5 rounded-lg text-xs font-semibold \${
                  historyRange === r.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }\`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {groupedByDate.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              Tanlangan davr uchun davomat tarixi topilmadi.
            </div>
          ) : (
            <div className="space-y-3">
              {groupedByDate.map(([date, recs]) => {
                const summary = calculateAttendanceSummary(recs);
                return (
                  <div
                    key={date}
                    className="bg-white border border-slate-200/90 rounded-2xl p-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{formatUzDate(date)}</p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {summary.keldi} keldi · {summary.sababli} sababli · {summary.sababsiz} sababsiz ({summary.percentage}%)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDate(date);
                          setSubTab('mark');
                        }}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-blue-600 self-start sm:self-auto"
                      >
                        Tahrirlash
                      </button>
                    </div>
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {recs.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50/80 text-xs"
                        >
                          <span className="font-medium text-slate-800 truncate">
                            {r.studentNameSnapshot}
                          </span>
                          <AttendanceBadge
                            status={r.status}
                            reason={r.customReason || r.excuseReason}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
`;export{e as default};