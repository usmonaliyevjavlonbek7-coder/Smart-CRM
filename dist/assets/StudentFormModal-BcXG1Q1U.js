var e=`import React, { useEffect, useState } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Student, StudentStatus } from '../../types';
import { getTodayISO, isValidUzPhone, normalizeUzPhoneInput } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

interface StudentFormModalProps {
  open: boolean;
  onClose: () => void;
  editingStudent?: Student | null;
  defaultGroupId?: string;
}

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  open,
  onClose,
  editingStudent,
  defaultGroupId,
}) => {
  const { db, createStudent, updateStudent } = useData();
  const { showToast } = useToast();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [parentPhone, setParentPhone] = useState('');
  const [groupId, setGroupId] = useState('');
  const [registrationDate, setRegistrationDate] = useState(getTodayISO());
  const [status, setStatus] = useState<StudentStatus>('active');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingStudent) {
      setFirstName(editingStudent.firstName);
      setLastName(editingStudent.lastName);
      setPhone(editingStudent.phone);
      setParentPhone(editingStudent.parentPhone || '');
      setGroupId(editingStudent.groupId);
      setRegistrationDate(editingStudent.registrationDate);
      setStatus(editingStudent.status);
      setNotes(editingStudent.notes || '');
    } else {
      setFirstName('');
      setLastName('');
      setPhone('+998 ');
      setParentPhone('');
      setGroupId(defaultGroupId || db.groups[0]?.id || '');
      setRegistrationDate(getTodayISO());
      setStatus('active');
      setNotes('');
    }
  }, [open, editingStudent, defaultGroupId, db.groups]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!firstName.trim() || !lastName.trim()) {
      setError("O'quvchining ismi va familiyasi kiritilishi shart.");
      return;
    }
    if (!isValidUzPhone(phone)) {
      setError("Telefon raqamini to'g'ri formatda kiriting (+998 90 123 45 67).");
      return;
    }
    if (parentPhone.trim() && !isValidUzPhone(parentPhone)) {
      setError("Ota-ona telefon raqami noto'g'ri formatda.");
      return;
    }

    try {
      const payload = {
        firstName,
        lastName,
        phone,
        parentPhone,
        groupId,
        registrationDate,
        status,
        notes,
      };
      if (editingStudent) {
        updateStudent(editingStudent.id, payload);
        showToast('success', "O'quvchi yangilandi", \`\${lastName} \${firstName} ma'lumotlari saqlandi.\`);
      } else {
        const created = createStudent(payload);
        showToast('success', "O'quvchi qo'shildi", \`\${created.lastName} \${created.firstName} ro'yxatga olindi.\`);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingStudent ? "O'quvchini tahrirlash" : "Yangi o'quvchi qo'shish"}
      subtitle="O'quvchi ma'lumotlari va guruh biriktiruvi"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ism *</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Masalan: Sardorbek"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Familiya *</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Masalan: Abdullayev"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Telefon raqami *</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(normalizeUzPhoneInput(e.target.value))}
              placeholder="+998 90 123 45 67"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ota-ona telefoni (ixtiyoriy)
            </label>
            <input
              type="tel"
              value={parentPhone}
              onChange={(e) =>
                setParentPhone(e.target.value ? normalizeUzPhoneInput(e.target.value) : '')
              }
              placeholder="+998 90 000 00 00"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Guruh</label>
          <select
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:border-blue-500 focus:outline-none"
          >
            <option value="">Guruh tanlanmagan</option>
            {db.groups.map((g) => {
              const teacher = db.teachers.find((t) => t.id === g.teacherId);
              return (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.course})
                  {teacher ? \` — \${teacher.lastName} \${teacher.firstName}\` : ''}
                </option>
              );
            })}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ro'yxatdan o'tgan sana
            </label>
            <input
              type="date"
              value={registrationDate}
              onChange={(e) => setRegistrationDate(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Holat</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as StudentStatus)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:border-blue-500 focus:outline-none"
            >
              <option value="active">Faol</option>
              <option value="paused">To'xtatilgan</option>
              <option value="graduated">Bitirgan</option>
              <option value="inactive">Faol emas</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Izoh (ixtiyoriy)</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Qo'shimcha eslatmalar..."
            className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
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
            {editingStudent ? 'Saqlash' : "O'quvchini qo'shish"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
`;export{e as default};