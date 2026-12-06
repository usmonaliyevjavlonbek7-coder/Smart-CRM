var e=`import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CalendarDays, Clock, Edit3, Plus } from 'lucide-react';
import { GroupFormModal } from '../../components/modals/GroupFormModal';
import { useData } from '../../context/DataContext';
import { detectScheduleConflicts, getAllScheduleSlots } from '../../services/storageService';
import { Group } from '../../types';
import { UZ_DAYS } from '../../utils/formatters';

export const SchedulePage: React.FC = () => {
  const { db } = useData();
  const navigate = useNavigate();

  const [teacherFilter, setTeacherFilter] = useState('all');
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);

  const slots = useMemo(() => {
    return getAllScheduleSlots(db).filter((slot) => {
      if (slot.status !== 'active') return false;
      if (teacherFilter !== 'all' && slot.teacherId !== teacherFilter) return false;
      return true;
    });
  }, [db, teacherFilter]);

  const allConflicts = useMemo(() => {
    const found: Array<{ groupName: string; conflictWith: string; day: string; time: string }> = [];
    db.groups
      .filter((g) => g.status === 'active')
      .forEach((g) => {
        const c = detectScheduleConflicts(db, {
          teacherId: g.teacherId,
          lessonDays: g.lessonDays,
          startTime: g.startTime,
          endTime: g.endTime,
          room: g.room,
          excludeGroupId: g.id,
        });
        c.forEach((item) => {
          found.push({
            groupName: g.name,
            conflictWith: item.conflictingGroupName,
            day: item.day,
            time: item.timeRange,
          });
        });
      });
    return found;
  }, [db]);

  const weekDays = UZ_DAYS.slice(0, 6);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Dars jadvali</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Markaz bo'yicha haftalik dars jadvali va to'qnashuvlar nazorati
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="min-h-[42px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700"
          >
            <option value="all">Barcha o'qituvchilar</option>
            {db.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.lastName} {t.firstName}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setEditingGroup(null);
              setGroupModalOpen(true);
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Jadvalga dars qo'shish
          </button>
        </div>
      </div>

      {allConflicts.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900">
            <p className="font-bold">Jadvalda vaqt to'qnashuvi mavjud:</p>
            <ul className="mt-1 list-disc list-inside space-y-0.5">
              {allConflicts.slice(0, 4).map((c, i) => (
                <li key={i}>
                  {c.day} ({c.time}): "{c.groupName}" va "{c.conflictWith}"
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Weekly 6-day Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {weekDays.map((day) => {
          const daySlots = slots.filter((s) => s.day === day);
          return (
            <div
              key={day}
              className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-blue-600" />
                  {day}
                </h3>
                <span className="text-xs font-mono-tabular text-slate-500">
                  {daySlots.length} ta dars
                </span>
              </div>

              {daySlots.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">Darslar belgilanmagan</p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {daySlots.map((slot) => {
                    const groupObj = db.groups.find((g) => g.id === slot.groupId);
                    return (
                      <div
                        key={slot.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-blue-300 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(\`/admin/groups/\${slot.groupId}\`)}
                            className="text-left font-bold text-sm text-slate-900 hover:text-blue-600"
                          >
                            {slot.groupName}
                          </button>
                          {groupObj && (
                            <button
                              type="button"
                              title="Jadvalni tahrirlash"
                              onClick={() => {
                                setEditingGroup(groupObj);
                                setGroupModalOpen(true);
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-white"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{slot.course}</p>
                        <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                          <span className="truncate">{slot.teacherName}</span>
                          <span className="font-mono-tabular font-semibold text-slate-900 inline-flex items-center gap-1 shrink-0">
                            <Clock className="w-3 h-3 text-blue-600" />
                            {slot.startTime}–{slot.endTime}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{slot.room}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <GroupFormModal
        open={groupModalOpen}
        onClose={() => {
          setGroupModalOpen(false);
          setEditingGroup(null);
        }}
        editingGroup={editingGroup}
      />
    </div>
  );
};
`;export{e as default};