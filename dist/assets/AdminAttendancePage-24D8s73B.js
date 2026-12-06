var e=`import React, { useMemo, useState } from 'react';
import { ClipboardCheck, Edit3 } from 'lucide-react';
import { AttendanceBadge } from '../../components/ui/AttendanceBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { SearchInput } from '../../components/ui/SearchInput';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { AttendanceRecord, AttendanceStatus, ExcuseReason } from '../../types';
import { formatUzDate } from '../../utils/formatters';

export const AdminAttendancePage: React.FC = () => {
  const { db, updateSingleAttendance } = useData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [teacherFilter, setTeacherFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');

  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('keldi');
  const [editReason, setEditReason] = useState<ExcuseReason>('Kasallik');
  const [editCustom, setEditCustom] = useState('');

  const filtered = useMemo(() => {
    return db.attendance
      .filter((r) => {
        if (dateFilter && r.date !== dateFilter) return false;
        if (groupFilter !== 'all' && r.groupId !== groupFilter) return false;
        if (teacherFilter !== 'all' && r.teacherId !== teacherFilter) return false;
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            r.studentNameSnapshot.toLowerCase().includes(q) ||
            r.groupNameSnapshot.toLowerCase().includes(q) ||
            r.markedByName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
  }, [db.attendance, dateFilter, groupFilter, teacherFilter, statusFilter, search]);

  const openCorrection = (rec: AttendanceRecord) => {
    setEditingRecord(rec);
    setEditStatus(rec.status);
    setEditReason(rec.excuseReason || 'Kasallik');
    setEditCustom(rec.customReason || '');
  };

  const handleSaveCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    updateSingleAttendance(editingRecord.id, {
      status: editStatus,
      excuseReason: editStatus === 'sababli' ? editReason : undefined,
      customReason: editStatus === 'sababli' ? editCustom : undefined,
    });
    showToast(
      'success',
      'Davomat tuzatildi',
      "O'zgarish saqlandi va faoliyat tarixiga yozildi."
    );
    setEditingRecord(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Davomat monitoringi</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Barcha guruhlar bo'yicha davomat yozuvlarini kuzating va zaruratda tuzating
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="O'quvchi, guruh yoki belgilagan shaxs..."
          className="lg:col-span-4"
        />
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="lg:col-span-2 min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-mono-tabular text-slate-700"
        />
        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="lg:col-span-2 min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700"
        >
          <option value="all">Barcha guruhlar</option>
          {db.groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
          className="lg:col-span-2 min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700"
        >
          <option value="all">Barcha o'qituvchilar</option>
          {db.teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.lastName} {t.firstName}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="lg:col-span-2 min-h-[44px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700"
        >
          <option value="all">Barcha holatlar</option>
          <option value="keldi">Keldi</option>
          <option value="sababli">Sababli</option>
          <option value="sababsiz">Sababsiz</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Davomat yozuvlari topilmadi"
          description="Tanlangan filtrlar bo'yicha hech qanday davomat qaydi topilmadi."
        />
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs text-slate-500 flex items-center justify-between">
            <span>Topildi: {filtered.length} ta yozuv</span>
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="text-blue-600 font-semibold"
              >
                Sanani tozalash
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {filtered.slice(0, 120).map((rec) => (
              <div
                key={rec.id}
                className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{rec.studentNameSnapshot}</p>
                    {rec.correctedByAdmin && (
                      <span className="text-[11px] font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        Admin tuzatgan
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatUzDate(rec.date)} · {rec.groupNameSnapshot} · Belgiladi:{' '}
                    {rec.markedByName}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <AttendanceBadge
                    status={rec.status}
                    reason={rec.customReason || rec.excuseReason}
                  />
                  <button
                    type="button"
                    onClick={() => openCorrection(rec)}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Tuzatish
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Admin Correction Modal */}
      <Modal
        open={Boolean(editingRecord)}
        onClose={() => setEditingRecord(null)}
        title="Davomat yozuvini tuzatish"
        subtitle={
          editingRecord
            ? \`\${editingRecord.studentNameSnapshot} · \${formatUzDate(editingRecord.date)}\`
            : ''
        }
        size="sm"
      >
        <form onSubmit={handleSaveCorrection} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Holat</label>
            <div className="grid grid-cols-3 gap-2">
              {(['keldi', 'sababli', 'sababsiz'] as AttendanceStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setEditStatus(st)}
                  className={\`min-h-[42px] rounded-xl text-xs font-semibold border capitalize \${
                    editStatus === st
                      ? 'bg-[#0B1A33] border-[#0B1A33] text-white'
                      : 'bg-white border-slate-200 text-slate-700'
                  }\`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {editStatus === 'sababli' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sabab turi
                </label>
                <select
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value as ExcuseReason)}
                  className="w-full min-h-[42px] px-3 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="Kasallik">Kasallik</option>
                  <option value="Oilaviy sabab">Oilaviy sabab</option>
                  <option value="Boshqa sabab">Boshqa sabab</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Qo'shimcha izoh
                </label>
                <input
                  type="text"
                  value={editCustom}
                  onChange={(e) => setEditCustom(e.target.value)}
                  className="w-full min-h-[42px] px-3 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            </>
          )}

          <p className="text-xs text-slate-500">
            Tuzatish faoliyat tarixiga avtomatik ravishda yoziladi.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingRecord(null)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
            >
              Saqlash
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
`;export{e as default};