var e=`import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { detectScheduleConflicts } from '../../services/storageService';
import { AccountStatus, DayOfWeek, Group } from '../../types';
import { getTodayISO, timeToMinutes, UZ_DAYS, UZ_WEEKDAYS_SHORT } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

interface GroupFormModalProps {
  open: boolean;
  onClose: () => void;
  editingGroup?: Group | null;
  defaultTeacherId?: string;
  onCreated?: (group: Group) => void;
}

export const GroupFormModal: React.FC<GroupFormModalProps> = ({
  open,
  onClose,
  editingGroup,
  defaultTeacherId,
  onCreated,
}) => {
  const { db, createGroup, updateGroup } = useData();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [course, setCourse] = useState('');
  const [lessonDays, setLessonDays] = useState<DayOfWeek[]>(['Dushanba', 'Chorshanba', 'Juma']);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [room, setRoom] = useState('201-xona');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<AccountStatus>('active');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingGroup) {
      setName(editingGroup.name);
      setTeacherId(editingGroup.teacherId);
      setCourse(editingGroup.course);
      setLessonDays(editingGroup.lessonDays);
      setStartTime(editingGroup.startTime);
      setEndTime(editingGroup.endTime);
      setStartDate(editingGroup.startDate);
      setRoom(editingGroup.room || '201-xona');
      setDescription(editingGroup.description || '');
      setStatus(editingGroup.status);
    } else {
      setName('');
      setTeacherId(defaultTeacherId || db.teachers[0]?.id || '');
      setCourse('');
      setLessonDays(['Dushanba', 'Chorshanba', 'Juma']);
      setStartTime('09:00');
      setEndTime('11:00');
      setStartDate(getTodayISO());
      setRoom('201-xona');
      setDescription('');
      setStatus('active');
    }
  }, [open, editingGroup, defaultTeacherId, db.teachers]);

  const conflicts = useMemo(() => {
    return detectScheduleConflicts(db, {
      teacherId,
      lessonDays,
      startTime,
      endTime,
      room,
      excludeGroupId: editingGroup?.id,
    });
  }, [db, teacherId, lessonDays, startTime, endTime, room, editingGroup?.id]);

  const toggleDay = (day: DayOfWeek) => {
    setLessonDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Guruh nomini kiriting.');
      return;
    }
    if (!teacherId) {
      setError("O'qituvchini tanlang.");
      return;
    }
    if (!course.trim()) {
      setError("Kurs yoki fan nomini kiriting.");
      return;
    }
    if (lessonDays.length === 0) {
      setError('Kamida bitta dars kunini tanlang.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError("Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak.");
      return;
    }

    try {
      const payload = {
        name,
        teacherId,
        course,
        lessonDays,
        startTime,
        endTime,
        startDate,
        room,
        description,
        status,
      };
      if (editingGroup) {
        updateGroup(editingGroup.id, payload);
        showToast('success', 'Guruh yangilandi', \`\${name} ma'lumotlari saqlandi.\`);
        onClose();
      } else {
        const created = createGroup(payload);
        showToast('success', 'Yangi guruh yaratildi', \`\${created.name} muvaffaqiyatli yaratildi.\`);
        onClose();
        if (onCreated) onCreated(created);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingGroup ? 'Guruhni tahrirlash' : 'Yangi guruh yaratish'}
      subtitle={
        editingGroup
          ? "Guruh jadvali va o'qituvchisini yangilang"
          : "Guruh avtomatik ravishda tanlangan o'qituvchi panelida ko'rinadi"
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
            {error}
          </div>
        )}

        {conflicts.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-semibold">Dars jadvalida to'qnashuv aniqlandi:</p>
              <ul className="mt-1 space-y-0.5 list-disc list-inside text-xs">
                {conflicts.slice(0, 3).map((c, idx) => (
                  <li key={idx}>
                    {c.day} ({c.timeRange}) — "{c.conflictingGroupName}" (
                    {c.reason === 'teacher' ? "bir xil o'qituvchi" : 'bir xil xona'})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Guruh nomi *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masalan: Python Backend #1"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">O'qituvchi *</label>
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:border-blue-500 focus:outline-none"
            >
              <option value="">O'qituvchini tanlang...</option>
              {db.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.lastName} {t.firstName} — {t.specialization}
                  {t.status !== 'active' ? ' (Faol emas)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kurs / Yo'nalish *</label>
            <input
              type="text"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              placeholder="Masalan: React.js & TypeScript"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Xona</label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Masalan: 201-xona"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">Dars kunlari *</label>
          <div className="flex flex-wrap gap-2">
            {UZ_DAYS.slice(0, 6).map((day) => {
              const selected = lessonDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={\`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors \${
                    selected
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }\`}
                >
                  <span className="sm:hidden">{UZ_WEEKDAYS_SHORT[day]}</span>
                  <span className="hidden sm:inline">{day}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Boshlanish *</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tugash *</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Boshlanish sanasi</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Holat</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AccountStatus)}
              className="w-full min-h-[44px] px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:border-blue-500 focus:outline-none"
            >
              <option value="active">Faol</option>
              <option value="inactive">Faol emas</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Izoh (ixtiyoriy)</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Guruh haqida qisqacha ma'lumot..."
            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Bekor qilish
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            {editingGroup ? 'O‘zgarishlarni saqlash' : 'Guruhni yaratish'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
`;export{e as default};