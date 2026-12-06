var e=`import React, { useEffect, useState } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { AccountStatus, Teacher } from '../../types';
import { isValidUzPhone, normalizeUzPhoneInput } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

interface TeacherFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTeacher?: Teacher | null;
  onCreated?: (teacher: Teacher) => void;
}

export const TeacherFormModal: React.FC<TeacherFormModalProps> = ({
  open,
  onClose,
  editingTeacher,
  onCreated,
}) => {
  const { createTeacher, updateTeacher, isFirebaseMode } = useData();
  const { showToast } = useToast();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [specialization, setSpecialization] = useState('');
  const [status, setStatus] = useState<AccountStatus>('active');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTeacher) {
      setFirstName(editingTeacher.firstName);
      setLastName(editingTeacher.lastName);
      setUsername(editingTeacher.username);
      setEmail(editingTeacher.email || '');
      setPassword('');
      setPhone(editingTeacher.phone);
      setSpecialization(editingTeacher.specialization);
      setStatus(editingTeacher.status);
    } else {
      setFirstName('');
      setLastName('');
      setUsername('');
      setEmail('');
      setPassword('');
      setPhone('+998 ');
      setSpecialization('');
      setStatus('active');
    }
  }, [open, editingTeacher]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!firstName.trim() || !lastName.trim()) {
      setError('Ism va familiya kiritilishi shart.');
      return;
    }
    if (!username.trim() || username.trim().length < 3) {
      setError("Login kamida 3 ta belgidan iborat bo'lishi kerak.");
      return;
    }
    if (email.trim() && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.trim())) {
      setError("Google Gmail manzilini to'g'ri formatda kiriting.");
      return;
    }
    if (!editingTeacher && !isFirebaseMode && password.length < 4) {
      setError("Parol kamida 4 ta belgidan iborat bo'lishi kerak.");
      return;
    }
    if (!isValidUzPhone(phone)) {
      setError("Telefon raqamini to'g'ri formatda kiriting (+998 90 123 45 67).");
      return;
    }
    if (!specialization.trim()) {
      setError("Mutaxassislik yoki fan nomini kiriting.");
      return;
    }

    try {
      if (editingTeacher) {
        updateTeacher(editingTeacher.id, {
          firstName,
          lastName,
          username,
          email: email.trim(),
          phone,
          specialization,
          status,
        });
        showToast('success', "O'qituvchi yangilandi", \`\${lastName} \${firstName} ma'lumotlari saqlandi.\`);
        onClose();
      } else {
        const created = createTeacher({
          firstName,
          lastName,
          username,
          password: password || 'google_auth',
          email: email.trim(),
          phone,
          specialization,
          status,
        });
        showToast(
          'success',
          "O'qituvchi yaratildi",
          \`\${created.lastName} \${created.firstName} (@\${created.username}) tizimga qo'shildi.\`
        );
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
      title={editingTeacher ? "O'qituvchini tahrirlash" : "Yangi o'qituvchi qo'shish"}
      subtitle={
        editingTeacher
          ? "O'qituvchi profil ma'lumotlarini yangilang"
          : "O'qituvchi uchun profil va tizimga kirish hisobi yaratiladi"
      }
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
              placeholder="Masalan: Javlonbek"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Familiya *</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Masalan: Usmonaliyev"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Login (Username) *</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\\s/g, ''))}
              placeholder="Masalan: ustoz_alisher"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
            />
          </div>

          {!editingTeacher && !isFirebaseMode ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Parol *</label>
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kamida 4 belgi"
                className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Holat</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AccountStatus)}
                className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:border-blue-500 focus:outline-none"
              >
                <option value="active">Faol</option>
                <option value="inactive">Faol emas</option>
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Google Email (Gmail — Firebase bulut kirishi uchun)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Masalan: ustoz@gmail.com"
            className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            O'qituvchi ushbu Gmail bilan "Google bilan kirish" tugmasi orqali o'z guruhlariga kira oladi.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Telefon raqam *</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(normalizeUzPhoneInput(e.target.value))}
              placeholder="+998 90 123 45 67"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Fan / Mutaxassislik *</label>
            <input
              type="text"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              placeholder="Masalan: Frontend & React"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {!editingTeacher && !isFirebaseMode && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hisob holati</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AccountStatus)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:border-blue-500 focus:outline-none"
            >
              <option value="active">Faol (tizimga kira oladi)</option>
              <option value="inactive">Faol emas (vaqtincha bloklangan)</option>
            </select>
          </div>
        )}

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
            {editingTeacher ? 'Saqlash' : "O'qituvchini yaratish"}
          </button>
        </div>
      </form>
    </Modal>
  );
};
`;export{e as default};