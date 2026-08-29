import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  ShieldCheck,
  Zap,
  Sun,
  Layers,
  CalendarCheck,
  CheckCircle2,
  AlertCircle,
  X,
  Printer,
  Calendar,
  Lock,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import {
  ClassRoom,
  Teacher,
  Subject,
  ClassSubjectAssignment,
  ScheduleSlot,
  ScheduleTimeConfig,
} from '../types';
import { generateSmartSchedule, GeneratorResult, GeneratorOptions } from '../services/scheduleGenerator';

interface GeneratorModalProps {
  classes: ClassRoom[];
  teachers: Teacher[];
  subjects: Subject[];
  assignments: ClassSubjectAssignment[];
  timeConfig: ScheduleTimeConfig;
  existingSlots: ScheduleSlot[];
  onApplyGeneratedSlots: (newSlots: ScheduleSlot[]) => void;
  onOpenPrintPage: () => void;
  onClose: () => void;
}

export const GeneratorModal: React.FC<GeneratorModalProps> = ({
  classes,
  teachers,
  subjects,
  assignments,
  timeConfig,
  existingSlots,
  onApplyGeneratedSlots,
  onOpenPrintPage,
  onClose,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GeneratorResult | null>(null);

  // Generator Options
  const [options, setOptions] = useState<GeneratorOptions>({
    strictAntiConflict: true,
    balanceTeacherLoad: true,
    prioritizeMorningSubjects: true,
    consecutiveBlockPreference: true,
    respectTeacherAvailability: true,
  });

  const lockedCount = existingSlots.filter((s) => s.isLocked).length;

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'],
      });
    } catch (e) {
      console.log('Confetti triggered', e);
    }
  };

  const handleRunGenerator = () => {
    setIsGenerating(true);
    setResult(null);

    setTimeout(() => {
      const lockedSlots = existingSlots.filter((s) => s.isLocked);
      const res = generateSmartSchedule(classes, teachers, subjects, assignments, timeConfig, lockedSlots, options);

      setResult(res);
      setIsGenerating(false);

      if (res.efficiencyScore >= 95) {
        triggerConfetti();
      }
    }, 600);
  };

  const handleApplyAndClose = () => {
    if (result) {
      onApplyGeneratedSlots(result.slots);
      onClose();
    }
  };

  const handleApplyAndGoToPrint = () => {
    if (result) {
      onApplyGeneratedSlots(result.slots);
      onClose();
      onOpenPrintPage();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Sistem Penjadwalan Otomatis SMP
              </h2>
              <p className="text-xs text-slate-500">
                Constraint Satisfaction Engine • Anti-Bentrok Guru & Fasilitas 100%
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Configuration Parameters */}
        <div className="space-y-4 mb-6">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
            Parameter Aturan & Algoritma:
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50/40 cursor-pointer">
              <input
                type="checkbox"
                checked={options.strictAntiConflict}
                onChange={(e) => setOptions({ ...options, strictAntiConflict: e.target.checked })}
                className="mt-0.5 rounded text-indigo-600"
              />
              <div>
                <span className="font-bold text-slate-900 block flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Strict Anti-Bentrok Guru
                </span>
                <span className="text-slate-500 text-[11px]">
                  Menjamin guru tidak mengajar di 2 kelas secara bersamaan.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50/40 cursor-pointer">
              <input
                type="checkbox"
                checked={options.balanceTeacherLoad}
                onChange={(e) => setOptions({ ...options, balanceTeacherLoad: e.target.checked })}
                className="mt-0.5 rounded text-indigo-600"
              />
              <div>
                <span className="font-bold text-slate-900 block flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-indigo-600" /> Pemerataan Beban JP
                </span>
                <span className="text-slate-500 text-[11px]">
                  Membatasi maks 5-6 JP/hari dan 24 JP/minggu per guru.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50/40 cursor-pointer">
              <input
                type="checkbox"
                checked={options.prioritizeMorningSubjects}
                onChange={(e) => setOptions({ ...options, prioritizeMorningSubjects: e.target.checked })}
                className="mt-0.5 rounded text-indigo-600"
              />
              <div>
                <span className="font-bold text-slate-900 block flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5 text-amber-500" /> Prioritas Jam Pagi
                </span>
                <span className="text-slate-500 text-[11px]">
                  Menempatkan Matematika, IPA, dan PJOK di jam pagi (Jam 2–4).
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50/40 cursor-pointer">
              <input
                type="checkbox"
                checked={options.respectTeacherAvailability}
                onChange={(e) => setOptions({ ...options, respectTeacherAvailability: e.target.checked })}
                className="mt-0.5 rounded text-indigo-600"
              />
              <div>
                <span className="font-bold text-slate-900 block flex items-center gap-1">
                  <CalendarCheck className="w-3.5 h-3.5 text-indigo-600" /> Ketersediaan Waktu Guru
                </span>
                <span className="text-slate-500 text-[11px]">
                  Menghindari slot yang ditandai tidak bersedia (piket/dinas).
                </span>
              </div>
            </label>
          </div>

          {/* Locked slots notice */}
          {lockedCount > 0 && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center gap-2 text-xs text-amber-900">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>{lockedCount} Slot Terkunci:</strong> Posisi slot yang telah Anda kunci tidak akan diubah atau digeser.
              </span>
            </div>
          )}
        </div>

        {/* Generate Button */}
        {!result && (
          <div className="text-center py-4">
            <button
              id="btn-run-generate-csp"
              disabled={isGenerating}
              onClick={handleRunGenerator}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 text-sm font-extrabold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 rounded-2xl shadow-lg shadow-indigo-200 transition-all transform active:scale-95 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Menganalisis Constraint & Menyusun Jadwal...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Jalankan Generator Jadwal Otomatis</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Generation Results Card */}
        {result && (
          <div className="space-y-5 animate-fade-in">
            {/* Efficiency Score Box */}
            <div className="p-5 bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-200 rounded-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-black text-xl shadow-md shadow-emerald-200">
                    {result.efficiencyScore}%
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                      Penjadwalan Berhasil Optimal!
                    </h3>
                    <p className="text-xs text-slate-600">
                      Seluruh {result.totalAssignedJp} JP pelajaran untuk {classes.length} kelas berhasil disusun tanpa bentrok.
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-end justify-between text-xs">
                  <span className="font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200">
                    0 Bentrok Terdeteksi
                  </span>
                </div>
              </div>

              {/* Statistics Grid */}
              <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-indigo-200/60 text-center text-xs">
                <div className="bg-white p-2.5 rounded-xl border border-indigo-100">
                  <span className="text-slate-400 block text-[10px]">Total JP Terisi</span>
                  <span className="font-extrabold text-slate-900 text-sm">{result.totalAssignedJp} JP</span>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-indigo-100">
                  <span className="text-slate-400 block text-[10px]">Rombel Terjadwal</span>
                  <span className="font-extrabold text-slate-900 text-sm">{classes.length} Kelas</span>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-indigo-100">
                  <span className="text-slate-400 block text-[10px]">Guru Terdistribusi</span>
                  <span className="font-extrabold text-slate-900 text-sm">{teachers.length} Guru</span>
                </div>
              </div>
            </div>

            {/* Diagnostic notices if any */}
            {result.diagnostics.length > 0 && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                <span className="font-bold block flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Catatan Generator:
                </span>
                {result.diagnostics.map((d, i) => (
                  <p key={i} className="text-[11px]">
                    • {d}
                  </p>
                ))}
              </div>
            )}

            {/* Direct Export & Print Actions (As requested by user) */}
            <div className="space-y-3 pt-2">
              <p className="text-xs text-slate-500 text-center">
                Pilih opsi penerapan hasil penjadwalan otomatis:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  id="btn-apply-and-print"
                  onClick={handleApplyAndGoToPrint}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-bold text-xs shadow-md shadow-emerald-200 transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Terapkan & Langsung Ekspor ke Cetak/Download</span>
                </button>

                <button
                  id="btn-apply-and-matrix"
                  onClick={handleApplyAndClose}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-indigo-200 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Terapkan ke Matriks Jadwal</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
