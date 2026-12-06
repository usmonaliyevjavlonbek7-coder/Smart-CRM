var e=`import React, { useEffect, useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Student } from '../../types';
import { Modal } from '../ui/Modal';

interface TransferStudentModalProps {
  open: boolean;
  onClose: () => void;
  student: Student | null;
}

export const TransferStudentModal: React.FC<TransferStudentModalProps> = ({
  open,
  onClose,
  student,
}) => {
  const { db, transferStudent } = useData();
  const { showToast } = useToast();
  const [targetGroupId, setTargetGroupId] = useState('');

  useEffect(() => {
    if (open && student) {
      const other = db.groups.find((g) => g.id !== student.groupId && g.status === 'active');
      setTargetGroupId(other?.id || '');
    }
  }, [open, student, db.groups]);

  if (!student) return null;

  const currentGroup = db.groups.find((g) => g.id === student.groupId);

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetGroupId) return;
    transferStudent(student.id, targetGroupId);
    const nextGroup = db.groups.find((g) => g.id === targetGroupId);
    showToast(
      'success',
      "O'quvchi ko'chirildi",
      \`\${student.lastName} \${student.firstName} "\${nextGroup?.name || ''}" guruhiga o'tkazildi.\`
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="O'quvchini boshqa guruhga o'tkazish"
      subtitle={\`\${student.lastName} \${student.firstName}\`}
      size="sm"
    >
      <form onSubmit={handleTransfer} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm">
          <p className="text-slate-500">Hozirgi guruh:</p>
          <p className="font-semibold text-slate-900 mt-0.5">
            {currentGroup ? currentGroup.name : 'Guruh biriktirilmagan'}
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Yangi guruhni tanlang *
          </label>
          <select
            value={targetGroupId}
            onChange={(e) => setTargetGroupId(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:border-blue-500 focus:outline-none"
          >
            <option value="">Guruh tanlang...</option>
            {db.groups
              .filter((g) => g.id !== student.groupId)
              .map((g) => {
                const t = db.teachers.find((tch) => tch.id === g.teacherId);
                return (
                  <option key={g.id} value={g.id}>
                    {g.name} ({t ? \`\${t.lastName} \${t.firstName}\` : 'O‘qituvchisiz'})
                  </option>
                );
              })}
          </select>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          Avvalgi guruhdagi barcha tarixiy davomat yozuvlari o'quvchi profilida to'liq saqlanib qoladi.
        </p>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Bekor qilish
          </button>
          <button
            type="submit"
            disabled={!targetGroupId}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <ArrowRightLeft className="w-4 h-4" />
            Guruhga o'tkazish
          </button>
        </div>
      </form>
    </Modal>
  );
};
`;export{e as default};