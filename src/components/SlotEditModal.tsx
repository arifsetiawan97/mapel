import React, { useState } from 'react';
import { ScheduleSlot, Subject, Teacher, ClassRoom, DayOfWeek, DAYS_LIST, DAY_LABELS } from '../types';
import { X, Lock, Unlock, Trash2, Save, ArrowRightLeft, Sparkles } from 'lucide-react';

interface SlotEditModalProps {
  slot: ScheduleSlot | null;
  classes: ClassRoom[];
  subjects: Subject[];
  teachers: Teacher[];
  onSaveSlot: (updatedSlot: ScheduleSlot) => void;
  onDeleteSlot: (slotId: string) => void;
  onOpenSwapModal: (slot: ScheduleSlot) => void;
  onClose: () => void;
}

export const SlotEditModal: React.FC<SlotEditModalProps> = ({
  slot,
  classes,
  subjects,
  teachers,
  onSaveSlot,
  onDeleteSlot,
  onOpenSwapModal,
  onClose,
}) => {
  if (!slot) return null;

  const [formData, setFormData] = useState<ScheduleSlot>({ ...slot });

  const currentClass = classes.find((c) => c.id === slot.classId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSlot(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Kelola Slot Pelajaran</h3>
            <p className="text-xs text-slate-500">
              Kelas {currentClass?.name} • {DAY_LABELS[slot.day]} Jam Ke-{slot.period}
            </p>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
            <select
              value={formData.subjectId}
              onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-semibold"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Guru Pengampu</label>
            <select
              value={formData.teacherId}
              onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
            >
              <option value="">-- Tanpa Guru --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ruangan / Lokasi</label>
            <input
              type="text"
              placeholder="Contoh: R. 7.1 / Lab IPA"
              value={formData.room || ''}
              onChange={(e) => setFormData({ ...formData, room: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2">
              {formData.isLocked ? (
                <Lock className="w-4 h-4 text-amber-600" />
              ) : (
                <Unlock className="w-4 h-4 text-slate-400" />
              )}
              <div>
                <span className="font-bold text-slate-800 block">Kunci Slot (Lock)</span>
                <span className="text-[10px] text-slate-500">Slot yang dikunci tidak akan diubah saat auto-generate</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, isLocked: !formData.isLocked })}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                formData.isLocked
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-white text-slate-700 border border-slate-300'
              }`}
            >
              {formData.isLocked ? 'Terkunci' : 'Bebas'}
            </button>
          </div>

          {/* Quick Swap Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSwapModal(slot);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl border border-indigo-200 font-semibold transition-colors cursor-pointer"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Tukar Posisi Slot (Swap Anti-Bentrok)</span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                onDeleteSlot(slot.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-rose-600 hover:bg-rose-50 rounded-xl font-semibold cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hapus Slot</span>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs"
              >
                Simpan
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
