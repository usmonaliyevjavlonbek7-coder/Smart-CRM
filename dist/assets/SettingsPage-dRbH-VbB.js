var e=`import React, { useEffect, useState } from 'react';
import { Cloud, Database, Download, KeyRound, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { FIREBASE_PROJECT_ID } from '../../lib/firebase';
import { getTodayISO } from '../../utils/formatters';
import { downloadProjectZip } from '../../utils/zipExport';

export const SettingsPage: React.FC = () => {
  const { db, isFirebaseMode, updateCenterSettings, updateAdminPassword, resetDemoData } = useData();
  const { showToast } = useToast();

  const [centerName, setCenterName] = useState(db.settings.centerName);
  const [city, setCity] = useState(db.settings.city);
  const [address, setAddress] = useState(db.settings.address);
  const [phone, setPhone] = useState(db.settings.phone);
  const [workingHours, setWorkingHours] = useState(db.settings.workingHours);
  const [academicTerm, setAcademicTerm] = useState(db.settings.academicTerm);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);

  useEffect(() => {
    setCenterName(db.settings.centerName);
    setCity(db.settings.city);
    setAddress(db.settings.address);
    setPhone(db.settings.phone);
    setWorkingHours(db.settings.workingHours);
    setAcademicTerm(db.settings.academicTerm);
  }, [db.settings]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateCenterSettings({
      centerName,
      city,
      address,
      phone,
      workingHours,
      academicTerm,
    });
    showToast('success', 'Sozlamalar saqlandi', 'Markaz ma’lumotlari yangilandi.');
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 4) {
      showToast('error', 'Xatolik', "Parol kamida 4 ta belgidan iborat bo'lishi kerak.");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('error', 'Xatolik', 'Parollar bir xil emas.');
      return;
    }
    try {
      updateAdminPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      showToast('success', 'Parol yangilandi', 'Administrator paroli muvaffaqiyatli almashtirildi.');
    } catch (err) {
      showToast('error', 'Xatolik', err instanceof Error ? err.message : 'Xatolik yuz berdi.');
    }
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = \`smartmiz_backup_\${getTodayISO()}.json\`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('success', 'Zaxira nusxa yuklandi', 'JSON ma’lumotlar bazasi saqlandi.');
  };

  const handleDownloadZip = async () => {
    setZipLoading(true);
    try {
      await downloadProjectZip();
      showToast(
        'success',
        'ZIP arxiv yuklab olindi',
        'smartmiz-education-system.zip faylini ochib ishlatishingiz mumkin.'
      );
    } catch {
      showToast('error', 'Yuklashda xatolik', 'ZIP faylni yaratishda xatolik yuz berdi.');
    } finally {
      setZipLoading(false);
    }
  };

  const handleResetDemo = () => {
    resetDemoData();
    setResetOpen(false);
    showToast('info', 'Demo ma’lumotlar tiklandi', 'Boshlang‘ich demo ma’lumotlar qayta yuklandi.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Tizim sozlamalari</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          O'quv markazi profili, xavfsizlik va ma'lumotlar bazasi boshqaruvi
        </p>
      </div>

      {/* Center Info Form */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <h3 className="text-base font-bold text-slate-900">Ta'lim markazi ma'lumotlari</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Markaz nomi</label>
            <input
              type="text"
              value={centerName}
              onChange={(e) => setCenterName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Shahar / Hudud</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Manzil</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Aloqa telefoni</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ish vaqti</label>
            <input
              type="text"
              value={workingHours}
              onChange={(e) => setWorkingHours(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">O'quv davri</label>
            <input
              type="text"
              value={academicTerm}
              onChange={(e) => setAcademicTerm(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>
        </div>
        <div className="pt-2">
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Sozlamalarni saqlash
          </button>
        </div>
      </form>

      {/* Admin Password */}
      <form
        onSubmit={handleUpdatePassword}
        className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-blue-600" />
          Administrator parolini yangilash
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Yangi parol</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Kamida 4 belgi"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Parolni tasdiqlang
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Qayta kiriting"
              className="w-full min-h-[44px] px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0B1A33] hover:bg-blue-700 text-white text-sm font-semibold"
        >
          Parolni almashtirish
        </button>
      </form>

      {/* Database & Backup */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Ma'lumotlar bazasi holati</h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
              {isFirebaseMode ? (
                <>
                  <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Firebase Cloud Firestore ulangan ({FIREBASE_PROJECT_ID}) — real vaqtda sinxronizatsiya faol
                  </span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    Mahalliy Demo Rejimi faol (bulut sinxronizatsiyasi uchun Google bilan kiring)
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            disabled={zipLoading}
            onClick={handleDownloadZip}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B1A33] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {zipLoading ? 'ZIP tayyorlanmoqda...' : 'Loyihani ZIP yuklab olish'}
          </button>
          <button
            type="button"
            onClick={handleExportBackup}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-blue-600" />
            Zaxira nusxani yuklash (JSON)
          </button>
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm font-semibold inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Demo ma'lumotlarni tiklash
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleResetDemo}
        title="Demo ma'lumotlarni tiklash"
        description="Barcha kiritilgan o'zgarishlar o'chirilib, tizim boshlang'ich demo holatiga qaytariladi. Davom etasizmi?"
        confirmLabel="Tiklash"
      />
    </div>
  );
};
`;export{e as default};