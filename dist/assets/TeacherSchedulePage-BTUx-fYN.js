var e=`import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Clock } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { getAllScheduleSlots } from '../../services/storageService';
import { UZ_DAYS } from '../../utils/formatters';

export const TeacherSchedulePage: React.FC = () => {
  const { db, session } = useData();
  const navigate = useNavigate();
  const teacherId = session?.teacherId || '';

  const mySlots = useMemo(
    () =>
      getAllScheduleSlots(db).filter(
        (s) => s.teacherId === teacherId && s.status === 'active'
      ),
    [db, teacherId]
  );

  const weekDays = UZ_DAYS.slice(0, 6);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Dars jadvalim</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Sizga biriktirilgan guruhlarning haftalik dars jadvali
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {weekDays.map((day) => {
          const daySlots = mySlots.filter((s) => s.day === day);
          return (
            <div
              key={day}
              className="bg-white border border-slate-200/90 rounded-2xl p-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-blue-600" />
                  {day}
                </h3>
                <span className="text-xs font-mono-tabular text-slate-500">
                  {daySlots.length} dars
                </span>
              </div>

              {daySlots.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">Dars yo'q</p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {daySlots.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => navigate(\`/teacher/groups/\${slot.groupId}\`)}
                      className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-100 hover:border-blue-300 transition-colors cursor-pointer"
                    >
                      <p className="text-sm font-bold text-slate-900">{slot.groupName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{slot.course}</p>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-slate-500">{slot.room}</span>
                        <span className="font-mono-tabular font-semibold text-blue-600 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {slot.startTime}–{slot.endTime}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
`;export{e as default};