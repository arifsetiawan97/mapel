import React, { useState } from 'react';
import { ScheduleSlot, Subject, Teacher, ClassRoom, DayOfWeek, DAYS_LIST, DAY_LABELS, ScheduleTimeConfig } from '../types';
import { validateSlotSwap } from '../services/scheduleGenerator';
import { X, ArrowRightLeft, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';

interface SlotSwapModalProps {
  sourceSlot: ScheduleSlot | null;
  allSlots: ScheduleSlot[];
  classes: ClassRoom[];
  subjects: Subject[];
  teachers: Teacher[];
  timeConfig: ScheduleTimeConfig;
  onConfirmSwap: (slotAId: string, slotBId: string) => void;
  onClose: () => void;
}

export const SlotSwapModal: React.FC<SlotSwapModalProps> = ({
  sourceSlot,
  allSlots,
  classes,
  subjects,
  teachers,
  timeConfig,
  onConfirmSwap,
  onClose,
}) => {
  if (!sourceSlot) return null;

  const subjectMap = new Map<string, Subject>(subjects.map((s) => [s.id, s]));
  const teacherMap = new Map<string, Teacher>(teachers.map((t) => [t.id, t]));
  const classMap = new Map<string, ClassRoom>(classes.map((c) => [c.id, c]));

  // Candidates to swap with (same class, different day/period, not locked)
  const candidateSlots = allSlots.filter(
    (s) => s.classId === sourceSlot.classId && s.id !== sourceSlot.id && !s.isLocked
  );

  const [selectedTargetId, setSelectedTargetId] = useState<string>(candidateSlots[0]?.id || '');

  const sourceClass = classMap.get(sourceSlot.classId);
  const sourceSubject = subjectMap.get(sourceSlot.subjectId);
  const sourceTeacher = teacherMap.get(sourceSlot.teacherId);

  const targetSlot = allSlots.find((s) => s.id === selectedTargetId);
  const targetSubject = targetSlot ? subjectMap.get(targetSlot.subjectId) : null;
  const targetTeacher = targetSlot ? teacherMap.get(targetSlot.teacherId) : null;

  // Validation
  const validation = targetSlot
    ? validateSlotSwap(sourceSlot, targetSlot, allSlots, teachers)
    : { canSwap: false, conflictReason: 'Pilih slot target terlebih dahulu' };

  const handleSwap = () => {
    if (!validation.canSwap || !targetSlot) return;
    onConfirmSwap(sourceSlot.id, targetSlot.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Tukar Slot Jadwal (Smart Swap)</h3>
              <p className="text-xs text-slate-500">Kelas {sourceClass?.name} • Validasi Otomatis Anti-Bentrok</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* Source Slot Card */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Slot Asal (A)
            </span>
            <div className="flex justify-between items-center">
              <div>
                <span className="font-bold text-slate-900 text-sm block">
                  {sourceSlot.customLabel || sourceSubject?.name}
                </span>
                <span className="text-slate-500">
                  Guru: <strong>{sourceTeacher?.name || '-'}</strong>
                </span>
              </div>
              <div className="text-right">
                <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded font-bold">
                  {DAY_LABELS[sourceSlot.day]}
                </span>
                <span className="text-slate-500 block text-[11px] mt-0.5">Jam Ke-{sourceSlot.period}</span>
              </div>
            </div>
          </div>

          {/* Target Slot Selector */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Pilih Slot Target yang Ingin Ditukar (B)</label>
            <select
              value={selectedTargetId}
              onChange={(e) => setSelectedTargetId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
            >
              {candidateSlots.map((c) => {
                const s = subjectMap.get(c.subjectId);
                const t = teacherMap.get(c.teacherId);
                return (
                  <option key={c.id} value={c.id}>
                    {DAY_LABELS[c.day]} Jam Ke-{c.period} : {c.customLabel || s?.name} ({t?.code || '-'})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Target Slot Preview */}
          {targetSlot && (
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Slot Target (B)
              </span>
              <div className="flex justify-between items-center">
                <div>
                  <span className="font-bold text-slate-900 text-sm block">
                    {targetSlot.customLabel || targetSubject?.name}
                  </span>
                  <span className="text-slate-500">
                    Guru: <strong>{targetTeacher?.name || '-'}</strong>
                  </span>
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold">
                    {DAY_LABELS[targetSlot.day]}
                  </span>
                  <span className="text-slate-500 block text-[11px] mt-0.5">Jam Ke-{targetSlot.period}</span>
                </div>
              </div>
            </div>
          )}

          {/* Real-time Collision Check Badge */}
          {validation.canSwap ? (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">Aman: Tidak ada bentrok guru atau ruang pada kedua posisi ini.</span>
            </div>
          ) : (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Peringatan Bentrok:</span>
                <span>{validation.conflictReason}</span>
              </div>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 font-medium"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!validation.canSwap}
              onClick={handleSwap}
              className={`px-5 py-1.5 rounded-xl font-bold text-white shadow-xs transition-all ${
                validation.canSwap
                  ? 'bg-indigo-600 hover:bg-indigo-700 cursor-pointer'
                  : 'bg-slate-300 cursor-not-allowed text-slate-500'
              }`}
            >
              Tukar Sekarang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
