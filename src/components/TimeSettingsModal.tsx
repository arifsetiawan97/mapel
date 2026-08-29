import React, { useState } from 'react';
import {
  Clock,
  Calendar,
  Coffee,
  CheckCircle2,
  AlertCircle,
  Save,
  Plus,
  Trash2,
  Edit2,
  RotateCcw,
  Sparkles,
  Info,
  Settings,
  ChevronRight,
  Sun,
  Moon,
  HelpCircle,
  X,
} from 'lucide-react';
import { ScheduleTimeConfig, DayOfWeek, DAYS_LIST, DAY_LABELS, BreakTimeConfig } from '../types';
import {
  getPeriodsTimelineForDay,
  getFullDayTimelineWithBreaks,
  formatMinutesToHuman,
  addMinutesToTimeString,
} from '../utils/timeCalculators';
import { DEFAULT_SCHEDULE_CONFIG } from '../data/defaultData';

interface TimeSettingsModalProps {
  config: ScheduleTimeConfig;
  onSaveConfig: (updatedConfig: ScheduleTimeConfig) => void;
  onClose?: () => void;
}

export const TimeSettingsModal: React.FC<TimeSettingsModalProps> = ({
  config,
  onSaveConfig,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'DURASI_JP' | 'ISTIRAHAT' | 'KEGIATAN_KHUSUS'>('ISTIRAHAT');
  const [timeConfig, setTimeConfig] = useState<ScheduleTimeConfig>({
    ...config,
    breakTimes: config.breakTimes || DEFAULT_SCHEDULE_CONFIG.breakTimes || [],
    periodsPerDay: config.periodsPerDay || DEFAULT_SCHEDULE_CONFIG.periodsPerDay,
    specialActivities: config.specialActivities || DEFAULT_SCHEDULE_CONFIG.specialActivities,
  });

  const [previewDay, setPreviewDay] = useState<DayOfWeek>('SENIN');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Break Time Form Modal State
  const [isBreakModalOpen, setIsBreakModalOpen] = useState(false);
  const [editingBreakIndex, setEditingBreakIndex] = useState<number | null>(null);
  const [breakFormData, setBreakFormData] = useState<BreakTimeConfig>({
    day: 'ALL',
    afterPeriod: 4,
    durationMinutes: 20,
    title: 'Istirahat Pagi',
    enabled: true,
    useCustomTime: false,
    customStartTime: '10:50',
    customEndTime: '11:10',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSave = () => {
    onSaveConfig(timeConfig);
    showToast('Konfigurasi Waktu, Durasi JP & Jam Istirahat berhasil disimpan!');
    if (onClose) {
      setTimeout(onClose, 800);
    }
  };

  const handleResetToDefault = () => {
    setTimeConfig({ ...DEFAULT_SCHEDULE_CONFIG });
    showToast('Pengaturan waktu telah dikembalikan ke default SMP.');
  };

  // Toggle Single Break Active/Inactive
  const handleToggleBreakEnabled = (index: number) => {
    const currentBreaks = [...(timeConfig.breakTimes || [])];
    const item = currentBreaks[index];
    if (!item) return;
    const newStatus = item.enabled === false ? true : false;
    currentBreaks[index] = { ...item, enabled: newStatus };
    setTimeConfig((prev) => ({
      ...prev,
      breakTimes: currentBreaks,
    }));
    showToast(`Istirahat "${item.title}" sekarang ${newStatus ? 'AKTIF' : 'NONAKTIF'}.`);
  };

  // Toggle All Breaks Active/Inactive
  const handleToggleAllBreaks = (enableAll: boolean) => {
    const currentBreaks = (timeConfig.breakTimes || []).map((b) => ({
      ...b,
      enabled: enableAll,
    }));
    setTimeConfig((prev) => ({
      ...prev,
      breakTimes: currentBreaks,
    }));
    showToast(`Semua jam istirahat berhasil di-${enableAll ? 'aktifkan' : 'nonaktifkan'}.`);
  };

  // Open Create Break Modal
  const handleStartCreateBreak = () => {
    setEditingBreakIndex(null);
    setBreakFormData({
      day: 'ALL',
      afterPeriod: 4,
      durationMinutes: 20,
      title: 'Istirahat Pagi',
      enabled: true,
      useCustomTime: false,
      customStartTime: '10:50',
      customEndTime: '11:10',
    });
    setIsBreakModalOpen(true);
  };

  // Open Edit Break Modal
  const handleStartEditBreak = (index: number) => {
    const item = (timeConfig.breakTimes || [])[index];
    if (!item) return;
    setEditingBreakIndex(index);
    setBreakFormData({
      ...item,
      enabled: item.enabled !== false,
      useCustomTime: !!item.useCustomTime,
      customStartTime: item.customStartTime || '10:50',
      customEndTime: item.customEndTime || '11:10',
    });
    setIsBreakModalOpen(true);
  };

  // Save Break Time
  const handleSaveBreakForm = (e: React.FormEvent) => {
    e.preventDefault();
    const currentBreaks = [...(timeConfig.breakTimes || [])];
    
    let duration = Number(breakFormData.durationMinutes) || 20;
    if (breakFormData.useCustomTime && breakFormData.customStartTime && breakFormData.customEndTime) {
      const [h1, m1] = breakFormData.customStartTime.split(':').map(Number);
      const [h2, m2] = breakFormData.customEndTime.split(':').map(Number);
      const diff = ((h2 || 0) * 60 + (m2 || 0)) - ((h1 || 0) * 60 + (m1 || 0));
      if (diff > 0) duration = diff;
    }

    const newBreak: BreakTimeConfig = {
      day: breakFormData.day,
      afterPeriod: Number(breakFormData.afterPeriod) || 4,
      durationMinutes: duration,
      title: breakFormData.title?.trim() || `Istirahat Setelah JP ${breakFormData.afterPeriod}`,
      enabled: breakFormData.enabled !== false,
      useCustomTime: !!breakFormData.useCustomTime,
      customStartTime: breakFormData.customStartTime || undefined,
      customEndTime: breakFormData.customEndTime || undefined,
    };

    if (editingBreakIndex !== null && editingBreakIndex >= 0) {
      currentBreaks[editingBreakIndex] = newBreak;
    } else {
      currentBreaks.push(newBreak);
    }

    setTimeConfig((prev) => ({
      ...prev,
      breakTimes: currentBreaks,
    }));

    setIsBreakModalOpen(false);
    showToast(`Waktu istirahat "${newBreak.title}" berhasil disimpan!`);
  };

  // Delete Break Time
  const handleDeleteBreak = (index: number) => {
    const currentBreaks = [...(timeConfig.breakTimes || [])];
    const removed = currentBreaks.splice(index, 1);
    setTimeConfig((prev) => ({
      ...prev,
      breakTimes: currentBreaks,
    }));
    showToast(`Waktu istirahat "${removed[0]?.title || ''}" telah dihapus.`);
  };

  // Preset quick applicator for break times
  const handleApplyBreakPreset = (presetType: 'SENIN_SPECIAL' | 'SINGLE' | 'DOUBLE' | 'JUMAT_SPECIAL') => {
    let newBreaks: BreakTimeConfig[] = [];

    if (presetType === 'SENIN_SPECIAL') {
      // Senin istirahat pertama 10.50 - 11.10 (setelah Upacara dan JP 4/5), hari lain standar
      newBreaks = [
        {
          id: 'brk-senin-1',
          day: 'SENIN',
          afterPeriod: 4,
          durationMinutes: 20,
          title: 'Istirahat 1 Senin (10.50 - 11.10)',
          enabled: true,
          useCustomTime: true,
          customStartTime: '10:50',
          customEndTime: '11:10',
        },
        {
          id: 'brk-regular-1',
          day: 'ALL',
          afterPeriod: 4,
          durationMinutes: 20,
          title: 'Istirahat 1 (Pagi - Selasa s.d. Sabtu)',
          enabled: true,
        },
        {
          id: 'brk-regular-2',
          day: 'ALL',
          afterPeriod: 6,
          durationMinutes: 30,
          title: 'Istirahat 2 (Dhuhur & Makan)',
          enabled: true,
        },
      ];
    } else if (presetType === 'SINGLE') {
      newBreaks = [
        {
          id: 'brk-single',
          day: 'ALL',
          afterPeriod: 4,
          durationMinutes: 25,
          title: 'Istirahat Pagi (Setelah JP 4)',
          enabled: true,
        },
      ];
    } else if (presetType === 'DOUBLE') {
      newBreaks = [
        {
          id: 'brk-d1',
          day: 'ALL',
          afterPeriod: 4,
          durationMinutes: 20,
          title: 'Istirahat 1 (Pagi - Setelah JP 4)',
          enabled: true,
        },
        {
          id: 'brk-d2',
          day: 'ALL',
          afterPeriod: 6,
          durationMinutes: 35,
          title: 'Istirahat 2 (Sholat & Makan - Setelah JP 6)',
          enabled: true,
        },
      ];
    } else if (presetType === 'JUMAT_SPECIAL') {
      newBreaks = [
        ...(timeConfig.breakTimes || []).filter((b) => b.day !== 'JUMAT'),
        {
          id: 'brk-jumat',
          day: 'JUMAT',
          afterPeriod: 4,
          durationMinutes: 60,
          title: 'Istirahat Sholat Jumat (Setelah JP 4)',
          enabled: true,
        },
      ];
    }

    setTimeConfig((prev) => ({
      ...prev,
      breakTimes: newBreaks,
    }));
    showToast('Preset waktu istirahat berhasil diterapkan!');
  };

  const activeDays = timeConfig.schoolDaysCount === 5 ? DAYS_LIST.slice(0, 5) : DAYS_LIST;
  const previewTimeline = getFullDayTimelineWithBreaks(previewDay, timeConfig);

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-2.5 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-6 h-6 text-indigo-600" />
            Pengaturan Durasi JP, Jam Masuk & Waktu Istirahat
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Sesuaikan jam mulai KBM, durasi 1 Jam Pelajaran (JP), konfigurasi manual jam istirahat per JP, dan kegiatan pembiasaan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleResetToDefault}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            title="Kembalikan ke setting default SMP"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Default SMP</span>
          </button>
          <button
            id="btn-save-time-config"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Pengaturan</span>
          </button>
        </div>
      </div>

      {/* Grid Layout: Config Columns (Left) + Live Simulation Timeline (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form Settings (8 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Navigation Tabs */}
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            <button
              onClick={() => setActiveTab('ISTIRAHAT')}
              className={`flex-1 py-2 font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'ISTIRAHAT' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Coffee className="w-4 h-4 text-amber-600" />
              <span>Waktu Istirahat ({timeConfig.breakTimes?.length || 0})</span>
            </button>
            <button
              onClick={() => setActiveTab('DURASI_JP')}
              className={`flex-1 py-2 font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'DURASI_JP' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>Durasi & Jumlah JP</span>
            </button>
            <button
              onClick={() => setActiveTab('KEGIATAN_KHUSUS')}
              className={`flex-1 py-2 font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'KEGIATAN_KHUSUS' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sun className="w-4 h-4 text-amber-500" />
              <span>Upacara / Rohani / Senam</span>
            </button>
          </div>

          {/* TAB 1: MANAJEMEN WAKTU ISTIRAHAT (MANUAL & FLEKSIBEL) */}
          {activeTab === 'ISTIRAHAT' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Coffee className="w-5 h-5 text-amber-600" />
                    Daftar Jam Istirahat Sekolah
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tentukan secara manual JP ke berapa saja istirahat dilaksanakan beserta durasinya (menit).
                  </p>
                </div>
                <button
                  onClick={handleStartCreateBreak}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Jam Istirahat</span>
                </button>
              </div>

              {/* Quick Presets */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    Preset Standar & Pengecualian Cepat:
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleAllBreaks(true)}
                      className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                    >
                      Aktifkan Semua
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={() => handleToggleAllBreaks(false)}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                    >
                      Nonaktifkan Semua
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyBreakPreset('SENIN_SPECIAL')}
                    className="p-2.5 bg-indigo-50/80 hover:bg-indigo-100/80 text-indigo-950 border border-indigo-200 rounded-xl font-bold transition-all cursor-pointer text-left flex items-start gap-2 shadow-2xs"
                  >
                    <span className="p-1 rounded-md bg-indigo-600 text-white text-[10px] shrink-0 font-mono">
                      SENIN
                    </span>
                    <div>
                      <span className="block text-xs font-bold text-indigo-950">
                        Khusus Senin (10.50 - 11.10)
                      </span>
                      <span className="text-[10px] text-indigo-700 block font-medium">
                        Istirahat 1 Senin jam 10:50-11:10 (setelah JP 4/upacara) + Hari lain standar
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleApplyBreakPreset('DOUBLE')}
                    className="p-2.5 bg-white hover:bg-amber-50/80 hover:border-amber-300 text-slate-800 border border-slate-200 rounded-xl font-semibold transition-all cursor-pointer text-left flex items-start gap-2"
                  >
                    <span className="p-1 rounded-md bg-amber-500 text-white text-[10px] shrink-0 font-mono">
                      2x
                    </span>
                    <div>
                      <span className="block text-xs font-bold text-slate-900">
                        2x Istirahat Standar (Semua Hari)
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        JP 4 (20 Mnt) + JP 6 Dhuhur (35 Mnt)
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleApplyBreakPreset('SINGLE')}
                    className="p-2.5 bg-white hover:bg-amber-50/80 hover:border-amber-300 text-slate-800 border border-slate-200 rounded-xl font-semibold transition-all cursor-pointer text-left flex items-start gap-2"
                  >
                    <span className="p-1 rounded-md bg-slate-600 text-white text-[10px] shrink-0 font-mono">
                      1x
                    </span>
                    <div>
                      <span className="block text-xs font-bold text-slate-900">
                        1x Istirahat Tunggal
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Setelah JP 4 @ 25 Menit
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleApplyBreakPreset('JUMAT_SPECIAL')}
                    className="p-2.5 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-800 border border-slate-200 rounded-xl font-semibold transition-all cursor-pointer text-left flex items-start gap-2"
                  >
                    <span className="p-1 rounded-md bg-emerald-600 text-white text-[10px] shrink-0 font-mono">
                      JUMAT
                    </span>
                    <div>
                      <span className="block text-xs font-bold text-slate-900">
                        + Istirahat Sholat Jumat (60 Menit)
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Setelah JP 4 khusus hari Jumat
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Break Times List with Enabled/Disabled Toggle */}
              <div className="space-y-3">
                {(!timeConfig.breakTimes || timeConfig.breakTimes.length === 0) && (
                  <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <Coffee className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-xs font-semibold">Belum ada waktu istirahat yang ditambahkan.</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Klik tombol "+ Tambah Jam Istirahat" atau pilih salah satu preset di atas.
                    </p>
                  </div>
                )}

                {timeConfig.breakTimes?.map((brk, idx) => {
                  const isEnabled = brk.enabled !== false;
                  return (
                    <div
                      key={idx}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border transition-all gap-3 ${
                        isEnabled
                          ? 'border-amber-200/80 bg-amber-50/40 hover:bg-amber-50/70 shadow-2xs'
                          : 'border-slate-200 bg-slate-50/60 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shadow-xs shrink-0 ${
                            isEnabled ? 'bg-amber-500 text-white' : 'bg-slate-300 text-slate-600'
                          }`}
                        >
                          <Coffee className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4
                              className={`font-bold text-sm ${
                                isEnabled ? 'text-slate-900' : 'text-slate-500 line-through'
                              }`}
                            >
                              {brk.title}
                            </h4>
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold rounded-md border ${
                                brk.day === 'SENIN'
                                  ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
                                  : brk.day === 'ALL'
                                  ? 'bg-amber-100 text-amber-800 border-amber-200'
                                  : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              }`}
                            >
                              {brk.day === 'ALL'
                                ? 'Semua Hari (Senin - Sabtu)'
                                : `Hanya Hari ${DAY_LABELS[brk.day]} (Khusus)`}
                            </span>
                            {brk.useCustomTime && (
                              <span className="px-1.5 py-0.5 text-[9.5px] font-mono font-bold bg-purple-100 text-purple-800 rounded border border-purple-200">
                                ⏱️ {brk.customStartTime} - {brk.customEndTime}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {brk.useCustomTime ? (
                              <span>
                                Waktu Khusus:{' '}
                                <strong className="text-indigo-900 font-mono font-bold">
                                  {brk.customStartTime} - {brk.customEndTime}
                                </strong>{' '}
                                (Setelah JP {brk.afterPeriod}) • Durasi:{' '}
                                <strong className="text-amber-900 font-bold">
                                  {brk.durationMinutes} Menit
                                </strong>
                              </span>
                            ) : (
                              <span>
                                Terjadi tepat{' '}
                                <strong className="text-indigo-900">
                                  setelah Jam Pelajaran (JP) Ke-{brk.afterPeriod}
                                </strong>{' '}
                                • Durasi:{' '}
                                <strong className="text-amber-900 font-bold">
                                  {brk.durationMinutes} Menit
                                </strong>
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60">
                        {/* Enable/Disable Quick Toggle Button */}
                        <button
                          type="button"
                          onClick={() => handleToggleBreakEnabled(idx)}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors cursor-pointer flex items-center gap-1.5 ${
                            isEnabled
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          }`}
                          title="Klik untuk mengaktifkan atau menonaktifkan jam istirahat ini"
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isEnabled ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          <span>{isEnabled ? 'Aktif' : 'Nonaktif'}</span>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleStartEditBreak(idx)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Jam Istirahat"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteBreak(idx)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Jam Istirahat"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: DURASI JP & JUMLAH JP HARIAN */}
          {activeTab === 'DURASI_JP' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
              <h3 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-600" />
                Durasi 1 JP & Jam Masuk Sekolah
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jam Mulai KBM Sekolah (WIB)</label>
                  <input
                    type="time"
                    value={timeConfig.dailyStartTime || '07:00'}
                    onChange={(e) => setTimeConfig({ ...timeConfig, dailyStartTime: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Standar SMP masuk pukul 07:00 WIB</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Durasi 1 JP (Jam Pelajaran)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={30}
                      max={60}
                      value={timeConfig.defaultJpDurationMinutes || 40}
                      onChange={(e) =>
                        setTimeConfig({ ...timeConfig, defaultJpDurationMinutes: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold text-sm focus:ring-2 focus:ring-indigo-500"
                    />
                    <span className="font-bold text-slate-600 whitespace-nowrap">Menit</span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 block">Standar SMP Nasional: 40 Menit per JP</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sistem Hari Sekolah</label>
                  <select
                    value={timeConfig.schoolDaysCount || 6}
                    onChange={(e) =>
                      setTimeConfig({ ...timeConfig, schoolDaysCount: Number(e.target.value) as 5 | 6 })
                    }
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-semibold text-sm focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={6}>6 Hari Sekolah (Senin - Sabtu)</option>
                    <option value={5}>5 Hari Sekolah (Senin - Jumat)</option>
                  </select>
                </div>
              </div>

              {/* Number of Periods per Day */}
              <div className="pt-4 border-t border-slate-100">
                <label className="block font-bold text-slate-800 text-xs mb-2">
                  Jumlah Jam Pelajaran (JP) Maksimal Per Hari:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  {activeDays.map((day) => (
                    <div key={day} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="font-bold text-slate-800 block mb-1.5">{DAY_LABELS[day]}</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={4}
                          max={10}
                          value={timeConfig.periodsPerDay?.[day] || 8}
                          onChange={(e) =>
                            setTimeConfig({
                              ...timeConfig,
                              periodsPerDay: {
                                ...timeConfig.periodsPerDay,
                                [day]: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-center"
                        />
                        <span className="font-semibold text-slate-500">JP</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: KEGIATAN KHUSUS (PEMBIASAAN PAGI) */}
          {activeTab === 'KEGIATAN_KHUSUS' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
                <Sun className="w-5 h-5 text-amber-500" />
                Kegiatan Pembiasaan Pagi (JP 1)
              </h3>
              <p className="text-xs text-slate-500">
                Kegiatan ini mengunci JP 1 pada hari terkait agar tidak ditempati mata pelajaran umum.
              </p>

              <div className="space-y-3.5 text-xs">
                {/* Senin Upacara */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-900 text-sm">
                      <input
                        type="checkbox"
                        checked={!!timeConfig.specialActivities?.seninUpacara?.enabled}
                        onChange={(e) =>
                          setTimeConfig({
                            ...timeConfig,
                            specialActivities: {
                              ...timeConfig.specialActivities,
                              seninUpacara: {
                                ...timeConfig.specialActivities?.seninUpacara,
                                enabled: e.target.checked,
                                title: timeConfig.specialActivities?.seninUpacara?.title || 'Upacara Bendera',
                                durationMinutes: timeConfig.specialActivities?.seninUpacara?.durationMinutes || 45,
                              },
                            },
                          })
                        }
                        className="rounded text-indigo-600"
                      />
                      <span>Senin: Upacara Bendera</span>
                    </label>
                  </div>
                  {timeConfig.specialActivities?.seninUpacara?.enabled && (
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                      <div>
                        <label className="text-[11px] text-slate-500 block mb-1">Judul Kegiatan</label>
                        <input
                          type="text"
                          value={timeConfig.specialActivities.seninUpacara.title}
                          onChange={(e) =>
                            setTimeConfig({
                              ...timeConfig,
                              specialActivities: {
                                ...timeConfig.specialActivities,
                                seninUpacara: { ...timeConfig.specialActivities.seninUpacara, title: e.target.value },
                              },
                            })
                          }
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-500 block mb-1">Durasi (Menit)</label>
                        <input
                          type="number"
                          value={timeConfig.specialActivities.seninUpacara.durationMinutes}
                          onChange={(e) =>
                            setTimeConfig({
                              ...timeConfig,
                              specialActivities: {
                                ...timeConfig.specialActivities,
                                seninUpacara: {
                                  ...timeConfig.specialActivities.seninUpacara,
                                  durationMinutes: Number(e.target.value),
                                },
                              },
                            })
                          }
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Jumat Yasinan */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-900 text-sm">
                      <input
                        type="checkbox"
                        checked={!!timeConfig.specialActivities?.jumatYasinan?.enabled}
                        onChange={(e) =>
                          setTimeConfig({
                            ...timeConfig,
                            specialActivities: {
                              ...timeConfig.specialActivities,
                              jumatYasinan: {
                                ...timeConfig.specialActivities?.jumatYasinan,
                                enabled: e.target.checked,
                                title: timeConfig.specialActivities?.jumatYasinan?.title || 'Yasinan & Pembinaan Rohani',
                                durationMinutes: timeConfig.specialActivities?.jumatYasinan?.durationMinutes || 40,
                              },
                            },
                          })
                        }
                        className="rounded text-indigo-600"
                      />
                      <span>Jumat: Yasinan / Pembinaan Rohani</span>
                    </label>
                  </div>
                  {timeConfig.specialActivities?.jumatYasinan?.enabled && (
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                      <div>
                        <label className="text-[11px] text-slate-500 block mb-1">Judul Kegiatan</label>
                        <input
                          type="text"
                          value={timeConfig.specialActivities.jumatYasinan.title}
                          onChange={(e) =>
                            setTimeConfig({
                              ...timeConfig,
                              specialActivities: {
                                ...timeConfig.specialActivities,
                                jumatYasinan: { ...timeConfig.specialActivities.jumatYasinan, title: e.target.value },
                              },
                            })
                          }
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-500 block mb-1">Durasi (Menit)</label>
                        <input
                          type="number"
                          value={timeConfig.specialActivities.jumatYasinan.durationMinutes}
                          onChange={(e) =>
                            setTimeConfig({
                              ...timeConfig,
                              specialActivities: {
                                ...timeConfig.specialActivities,
                                jumatYasinan: {
                                  ...timeConfig.specialActivities.jumatYasinan,
                                  durationMinutes: Number(e.target.value),
                                },
                              },
                            })
                          }
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Sabtu Senam */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-900 text-sm">
                      <input
                        type="checkbox"
                        checked={!!timeConfig.specialActivities?.sabtuSenam?.enabled}
                        onChange={(e) =>
                          setTimeConfig({
                            ...timeConfig,
                            specialActivities: {
                              ...timeConfig.specialActivities,
                              sabtuSenam: {
                                ...timeConfig.specialActivities?.sabtuSenam,
                                enabled: e.target.checked,
                                title: timeConfig.specialActivities?.sabtuSenam?.title || 'Senam Bersama / Literasi',
                                durationMinutes: timeConfig.specialActivities?.sabtuSenam?.durationMinutes || 45,
                              },
                            },
                          })
                        }
                        className="rounded text-indigo-600"
                      />
                      <span>Sabtu: Senam Pagi / Literasi</span>
                    </label>
                  </div>
                  {timeConfig.specialActivities?.sabtuSenam?.enabled && (
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                      <div>
                        <label className="text-[11px] text-slate-500 block mb-1">Judul Kegiatan</label>
                        <input
                          type="text"
                          value={timeConfig.specialActivities.sabtuSenam.title}
                          onChange={(e) =>
                            setTimeConfig({
                              ...timeConfig,
                              specialActivities: {
                                ...timeConfig.specialActivities,
                                sabtuSenam: { ...timeConfig.specialActivities.sabtuSenam, title: e.target.value },
                              },
                            })
                          }
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-500 block mb-1">Durasi (Menit)</label>
                        <input
                          type="number"
                          value={timeConfig.specialActivities.sabtuSenam.durationMinutes}
                          onChange={(e) =>
                            setTimeConfig({
                              ...timeConfig,
                              specialActivities: {
                                ...timeConfig.specialActivities,
                                sabtuSenam: {
                                  ...timeConfig.specialActivities.sabtuSenam,
                                  durationMinutes: Number(e.target.value),
                                },
                              },
                            })
                          }
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live Simulation Timeline (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Simulasi Timeline Jam Harian
                </h3>
                <span className="text-[11px] text-slate-400">Pratinjau struktur JP dan Jam Istirahat</span>
              </div>

              {/* Day Selector */}
              <select
                value={previewDay}
                onChange={(e) => setPreviewDay(e.target.value as DayOfWeek)}
                className="text-xs font-bold bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-slate-800"
              >
                {activeDays.map((d) => (
                  <option key={d} value={d}>
                    Hari {DAY_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>

            {/* Timeline Stream */}
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {previewTimeline.map((item, idx) => {
                if (item.type === 'BREAK') {
                  return (
                    <div
                      key={`break-${idx}`}
                      className="p-3 bg-amber-500 text-white rounded-xl shadow-xs flex items-center justify-between border border-amber-600"
                    >
                      <div className="flex items-center gap-2.5">
                        <Coffee className="w-4 h-4 text-amber-100 shrink-0" />
                        <div>
                          <span className="font-extrabold text-xs block">{item.title}</span>
                          <span className="text-[10px] text-amber-100 font-medium">
                            Durasi {item.durationMinutes} Menit
                          </span>
                        </div>
                      </div>
                      <div className="text-right font-mono font-bold text-xs bg-amber-600/60 px-2 py-1 rounded-lg">
                        {item.startTime} - {item.endTime}
                      </div>
                    </div>
                  );
                }

                if (item.isSpecial) {
                  return (
                    <div
                      key={`special-${idx}`}
                      className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <Sun className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div>
                          <span className="font-bold text-indigo-950 text-xs block">{item.title}</span>
                          <span className="text-[10px] text-indigo-700 font-semibold">
                            Kegiatan Pembiasaan (JP 1)
                          </span>
                        </div>
                      </div>
                      <div className="text-right font-mono font-bold text-xs text-indigo-900">
                        {item.startTime} - {item.endTime}
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={`period-${idx}`}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between hover:bg-slate-100/70 transition-colors text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                        {item.periodNumber}
                      </div>
                      <span className="font-semibold text-slate-800">{item.title}</span>
                    </div>
                    <div className="text-right font-mono text-slate-600 font-semibold">
                      {item.startTime} - {item.endTime}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: ADD / EDIT MANUAL BREAK TIME */}
      {isBreakModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Coffee className="w-5 h-5 text-amber-600" />
                {editingBreakIndex !== null ? 'Edit Jam Istirahat' : 'Tambah Jam Istirahat Manual'}
              </h3>
              <button onClick={() => setIsBreakModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBreakForm} className="space-y-4 text-xs">
              {/* Enabled toggle in modal */}
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <span className="font-bold text-slate-800 block">Status Jam Istirahat</span>
                  <span className="text-[11px] text-slate-500">
                    {breakFormData.enabled !== false
                      ? 'Aktif (Akan tampil pada jadwal dan dihitung pada jam pelajaran)'
                      : 'Nonaktif (Disimpan namun tidak dimasukkan ke dalam jadwal)'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setBreakFormData({
                      ...breakFormData,
                      enabled: breakFormData.enabled === false ? true : false,
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                    breakFormData.enabled !== false
                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                      : 'bg-slate-200 text-slate-700 border-slate-300'
                  }`}
                >
                  {breakFormData.enabled !== false ? '✓ AKTIF' : 'NONAKTIF'}
                </button>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Judul / Nama Istirahat *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Istirahat 1 (Pagi) / Istirahat Khusus Senin"
                  value={breakFormData.title}
                  onChange={(e) => setBreakFormData({ ...breakFormData, title: e.target.value })}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Berlaku Pada Hari</label>
                <select
                  value={breakFormData.day}
                  onChange={(e) =>
                    setBreakFormData({ ...breakFormData, day: e.target.value as DayOfWeek | 'ALL' })
                  }
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="ALL">Semua Hari (Senin s.d. Sabtu)</option>
                  <option value="SENIN">Hanya Hari SENIN (Khusus Pengecualian)</option>
                  {DAYS_LIST.filter((d) => d !== 'SENIN').map((d) => (
                    <option key={d} value={d}>
                      Hanya Hari {DAY_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Setelah Jam Pelajaran (JP) Ke-Berapa *</label>
                <select
                  value={breakFormData.afterPeriod}
                  onChange={(e) =>
                    setBreakFormData({ ...breakFormData, afterPeriod: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold focus:ring-2 focus:ring-indigo-500"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                    <option key={p} value={p}>
                      Setelah JP Ke-{p}
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom manual time window toggle (e.g. 10.50 - 11.10) */}
              <div className="p-3.5 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!breakFormData.useCustomTime}
                    onChange={(e) =>
                      setBreakFormData({
                        ...breakFormData,
                        useCustomTime: e.target.checked,
                        customStartTime: breakFormData.customStartTime || '10:50',
                        customEndTime: breakFormData.customEndTime || '11:10',
                      })
                    }
                    className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                  />
                  <span className="font-bold text-slate-800">
                    Gunakan Jam Mulai & Selesai Khusus (Contoh: 10.50 - 11.10)
                  </span>
                </label>

                {breakFormData.useCustomTime ? (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Jam Mulai</label>
                      <input
                        type="time"
                        value={breakFormData.customStartTime || '10:50'}
                        onChange={(e) =>
                          setBreakFormData({ ...breakFormData, customStartTime: e.target.value })
                        }
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-xl font-mono font-bold text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Jam Selesai</label>
                      <input
                        type="time"
                        value={breakFormData.customEndTime || '11:10'}
                        onChange={(e) =>
                          setBreakFormData({ ...breakFormData, customEndTime: e.target.value })
                        }
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-xl font-mono font-bold text-sm bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Durasi Istirahat (Menit) *</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={5}
                        max={90}
                        required
                        value={breakFormData.durationMinutes}
                        onChange={(e) =>
                          setBreakFormData({
                            ...breakFormData,
                            durationMinutes: Number(e.target.value),
                          })
                        }
                        className="w-full px-3.5 py-2 border border-slate-300 rounded-xl font-bold bg-white focus:ring-2 focus:ring-indigo-500"
                      />
                      <span className="font-bold text-slate-600 whitespace-nowrap">Menit</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsBreakModalOpen(false)}
                  className="px-3.5 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Istirahat</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
