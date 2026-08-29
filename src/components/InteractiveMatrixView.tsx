import React, { useState } from 'react';
import {
  Calendar,
  Filter,
  Users,
  School,
  Lock,
  Unlock,
  Edit2,
  Trash2,
  ArrowRightLeft,
  Clock,
  Radio,
  Download,
  Printer,
  Sparkles,
  Layers,
  Search,
  Plus,
} from 'lucide-react';
import {
  ScheduleSlot,
  ClassRoom,
  Teacher,
  Subject,
  ScheduleTimeConfig,
  DayOfWeek,
  DAYS_LIST,
  DAY_LABELS,
  ViewMode,
} from '../types';
import {
  getPeriodsTimelineForDay,
  isPeriodCurrentlyLive,
  getPeriodTimeString,
  getBreakAfterPeriod,
} from '../utils/timeCalculators';
import { SPECIAL_SUBJECTS } from '../data/defaultData';

interface InteractiveMatrixViewProps {
  slots: ScheduleSlot[];
  classes: ClassRoom[];
  teachers: Teacher[];
  subjects: Subject[];
  timeConfig: ScheduleTimeConfig;
  onUpdateSlot: (slot: ScheduleSlot) => void;
  onDeleteSlot: (slotId: string) => void;
  onOpenEditModal: (slot: ScheduleSlot) => void;
  onOpenSwapModal: (slot: ScheduleSlot) => void;
  onOpenAddSlot: (classId: string, day: DayOfWeek, period: number) => void;
  onOpenQuickPrint: () => void;
}

export const InteractiveMatrixView: React.FC<InteractiveMatrixViewProps> = ({
  slots,
  classes,
  teachers,
  subjects,
  timeConfig,
  onUpdateSlot,
  onDeleteSlot,
  onOpenEditModal,
  onOpenSwapModal,
  onOpenAddSlot,
  onOpenQuickPrint,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('PER_KELAS');
  const [masterLayout, setMasterLayout] = useState<'VERTICAL_DAYS_HORIZONTAL_CLASSES' | 'HORIZONTAL_DAYS_VERTICAL_CLASSES'>('VERTICAL_DAYS_HORIZONTAL_CLASSES');
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || '');
  const [gradeFilter, setGradeFilter] = useState<number | 'ALL'>('ALL');
  const [searchTeacherTerm, setSearchTeacherTerm] = useState('');

  // Lookup maps
  const subjectMap = new Map<string, Subject>(subjects.map((s) => [s.id, s]));
  const teacherMap = new Map<string, Teacher>(teachers.map((t) => [t.id, t]));
  const classMap = new Map<string, ClassRoom>(classes.map((c) => [c.id, c]));

  // Special subject lookup
  const specialMap = new Map<string, Subject>([
    [SPECIAL_SUBJECTS.UPACARA.id, SPECIAL_SUBJECTS.UPACARA],
    [SPECIAL_SUBJECTS.YASINAN.id, SPECIAL_SUBJECTS.YASINAN],
    [SPECIAL_SUBJECTS.SENAM.id, SPECIAL_SUBJECTS.SENAM],
  ]);

  const activeDays = timeConfig.schoolDaysCount === 5 ? DAYS_LIST.slice(0, 5) : DAYS_LIST;

  // Filtered classes by grade
  const filteredClasses = classes.filter((c) => gradeFilter === 'ALL' || c.grade === gradeFilter);

  // Filtered teachers by search
  const filteredTeachers = teachers.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTeacherTerm.toLowerCase()) ||
      t.code.toLowerCase().includes(searchTeacherTerm.toLowerCase())
  );

  const currentClass = classes.find((c) => c.id === selectedClassId) || classes[0];
  const currentTeacher = teachers.find((t) => t.id === selectedTeacherId) || teachers[0];

  // Helper to toggle lock state
  const handleToggleLock = (slot: ScheduleSlot) => {
    onUpdateSlot({ ...slot, isLocked: !slot.isLocked });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Top Controls: View Mode Selector & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-6 h-6 text-indigo-600" />
            Matriks Jadwal Pelajaran Interaktif SMP
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Tampilan jadwal komprehensif dengan indikator LIVE berkedip, anti-bentrok guru, dan kelola slot cepat.
          </p>
        </div>

        {/* 3 View Mode Toggle Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              id="view-btn-per-kelas"
              onClick={() => setViewMode('PER_KELAS')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'PER_KELAS'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <School className="w-3.5 h-3.5" />
              <span>Per Kelas</span>
            </button>

            <button
              id="view-btn-per-guru"
              onClick={() => setViewMode('PER_GURU')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'PER_GURU'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Per Guru</span>
            </button>

            <button
              id="view-btn-master"
              onClick={() => setViewMode('MASTER_ALL')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'MASTER_ALL'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Semua Guru & Kelas</span>
            </button>
          </div>

          <button
            onClick={onOpenQuickPrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl border border-slate-200 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Tampilan</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: PER KELAS */}
      {viewMode === 'PER_KELAS' && (
        <div className="space-y-4">
          {/* Class Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Jenjang:</span>
              <div className="flex gap-1">
                {(['ALL', 7, 8, 9] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGradeFilter(g)}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      gradeFilter === g
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {g === 'ALL' ? 'Semua Tingkat' : `Kelas ${g}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0">Pilih Rombel:</span>
              {filteredClasses.map((cls) => (
                <button
                  key={cls.id}
                  onClick={() => setSelectedClassId(cls.id)}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    selectedClassId === cls.id
                      ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-300'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Kelas {cls.name}
                </button>
              ))}
            </div>
          </div>

          {/* Timetable Matrix Grid for Selected Class */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 overflow-hidden">
            {/* Header info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-extrabold text-lg flex items-center justify-center shadow-xs">
                  {currentClass?.name}
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">Jadwal Kelas {currentClass?.name}</h3>
                  <p className="text-xs text-slate-500">
                    Wali Kelas:{' '}
                    <strong className="text-slate-800">
                      {teacherMap.get(currentClass?.homeroomTeacherId || '')?.name || '-'}
                    </strong>{' '}
                    • Ruangan: {currentClass?.roomNumber}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Durasi:</span>
                <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {timeConfig.defaultJpDurationMinutes} Menit / JP
                </span>
              </div>
            </div>

            {/* Weekly Timetable Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                    <th className="p-3 font-bold text-center border-r border-slate-200 w-24">Jam Ke / Waktu</th>
                    {activeDays.map((day) => (
                      <th key={day} className="p-3 font-bold text-center border-r border-slate-200 min-w-[160px]">
                        {DAY_LABELS[day]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => {
                    const breakInfo = getBreakAfterPeriod('SENIN', period, timeConfig);
                    return (
                      <React.Fragment key={period}>
                        <tr className="hover:bg-slate-50/50">
                          {/* Period Header */}
                          <td className="p-2.5 border-r border-slate-200 bg-slate-50/90 text-center">
                            <span className="font-bold text-slate-900 block text-xs">Ke-{period}</span>
                            <span className="text-[10px] font-mono text-indigo-700 font-semibold block">
                              {getPeriodTimeString('SENIN', period, timeConfig).start} -{' '}
                              {getPeriodTimeString('SENIN', period, timeConfig).end}
                            </span>
                          </td>

                          {/* Day Columns */}
                          {activeDays.map((day) => {
                            const maxPeriodsForDay = timeConfig?.periodsPerDay?.[day] || 8;
                            if (period > maxPeriodsForDay) {
                              return (
                                <td
                                  key={day}
                                  className="p-2 border-r border-slate-200 bg-slate-100/70 text-slate-400 text-center text-[11px]"
                                >
                                  Pulang / Selesai
                                </td>
                              );
                            }

                            const slot = slots.find(
                              (s) => s.classId === (currentClass?.id || '') && s.day === day && s.period === period
                            );

                            const isLive = isPeriodCurrentlyLive(day, period, timeConfig);
                            const sbj = slot ? subjectMap.get(slot.subjectId) : null;
                            const tch = slot ? teacherMap.get(slot.teacherId) : null;
                            const special = slot ? specialMap.get(slot.subjectId) : null;

                            return (
                              <td
                                key={day}
                                className={`p-1.5 border-r border-slate-200 relative transition-all ${
                                  isLive ? 'bg-indigo-50/80 ring-2 ring-indigo-500 inset-0' : ''
                                }`}
                              >
                                {/* Live indicator tag */}
                                {isLive && (
                                  <div className="absolute top-1 right-1 flex items-center gap-1 z-10">
                                    <span className="animate-ping absolute inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                                  </div>
                                )}

                                {slot ? (
                                  <div
                                    className={`p-2.5 rounded-xl border transition-all relative group flex flex-col justify-between min-h-[72px] shadow-2xs ${
                                      special
                                        ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                                        : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-indigo-300'
                                    }`}
                                    style={
                                      !special && sbj?.color
                                        ? { borderLeftWidth: '4px', borderLeftColor: sbj.color }
                                        : {}
                                    }
                                  >
                                    <div>
                                      <div className="flex items-start justify-between gap-1">
                                        <span className="font-bold text-slate-900 text-xs leading-tight block">
                                          {slot.customLabel || special?.name || sbj?.name}
                                        </span>
                                        {slot.isLocked && (
                                          <Lock
                                            className="w-3 h-3 text-amber-600 shrink-0 mt-0.5"
                                            title="Terkunci dari Auto-Generate"
                                          />
                                        )}
                                      </div>

                                      {!special && tch && (
                                        <div className="flex items-center gap-1.5 mt-1">
                                          <span
                                            className="w-2 h-2 rounded-full shrink-0"
                                            style={{ backgroundColor: tch.color || '#3b82f6' }}
                                          ></span>
                                          <span className="text-[11px] text-slate-600 font-medium truncate" title={tch.name}>
                                            {tch.code} • {tch.name}
                                          </span>
                                        </div>
                                      )}

                                      {slot.room && (
                                        <span className="text-[10px] text-slate-400 block mt-0.5">{slot.room}</span>
                                      )}
                                    </div>

                                    {/* Quick slot action buttons on hover */}
                                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity pt-1 border-t border-slate-100 mt-1">
                                      <button
                                        onClick={() => handleToggleLock(slot)}
                                        className="p-1 text-slate-400 hover:text-amber-600 rounded cursor-pointer"
                                        title={slot.isLocked ? 'Buka Kunci' : 'Kunci Slot'}
                                      >
                                        {slot.isLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                                      </button>
                                      <button
                                        onClick={() => onOpenSwapModal(slot)}
                                        className="p-1 text-slate-400 hover:text-indigo-600 rounded cursor-pointer"
                                        title="Tukar Slot (Swap)"
                                      >
                                        <ArrowRightLeft className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => onOpenEditModal(slot)}
                                        className="p-1 text-slate-400 hover:text-indigo-600 rounded cursor-pointer"
                                        title="Edit Slot"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => onOpenAddSlot(currentClass?.id || '', day, period)}
                                    className="w-full h-full min-h-[72px] rounded-xl border border-dashed border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 text-slate-300 hover:text-indigo-600 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                                  >
                                    <Plus className="w-4 h-4" />
                                    <span className="text-[10px] font-semibold">Isi Slot</span>
                                  </button>
                                )}
                              </td>
                            );
                          })}
                        </tr>

                        {/* Break Time Row */}
                        {breakInfo && (
                          <tr className="bg-amber-50/80 text-amber-900 border-y border-amber-200">
                            <td className="p-2 border-r border-amber-200 bg-amber-100/70 text-center font-bold text-[10px] text-amber-800 uppercase tracking-wider">
                              ☕ Istirahat
                            </td>
                            <td colSpan={activeDays.length} className="p-2 text-center text-xs font-bold text-amber-900">
                              {breakInfo.title} ({breakInfo.startTime} - {breakInfo.endTime}) • Durasi {breakInfo.durationMinutes} Menit
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: PER GURU PENGAMPU */}
      {viewMode === 'PER_GURU' && (
        <div className="space-y-4">
          {/* Teacher Selector Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cari Guru:</span>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Nama / Kode..."
                  value={searchTeacherTerm}
                  onChange={(e) => setSearchTeacherTerm(e.target.value)}
                  className="pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg bg-slate-50 w-44"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0">Pilih Guru:</span>
              {filteredTeachers.slice(0, 10).map((tch) => (
                <button
                  key={tch.id}
                  onClick={() => setSelectedTeacherId(tch.id)}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    selectedTeacherId === tch.id
                      ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-300'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tch.code} - {tch.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Teacher Timetable Grid */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 overflow-hidden">
            {/* Header info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2 mb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl text-white font-extrabold text-lg flex items-center justify-center shadow-xs"
                  style={{ backgroundColor: currentTeacher?.color || '#3b82f6' }}
                >
                  {currentTeacher?.code}
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">Jadwal Mengajar: {currentTeacher?.name}</h3>
                  <p className="text-xs text-slate-500">
                    NIP: {currentTeacher?.nip || '-'} • Beban:{' '}
                    <strong>{slots.filter((s) => s.teacherId === currentTeacher?.id).length} JP</strong> / Maks{' '}
                    {currentTeacher?.maxJpMinggu || 24} JP
                  </p>
                </div>
              </div>
            </div>

            {/* Weekly Timetable Table for Teacher */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                    <th className="p-3 font-bold text-center border-r border-slate-200 w-24">Jam Ke / Waktu</th>
                    {activeDays.map((day) => (
                      <th key={day} className="p-3 font-bold text-center border-r border-slate-200 min-w-[160px]">
                        {DAY_LABELS[day]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => {
                    const breakInfo = getBreakAfterPeriod('SENIN', period, timeConfig);
                    return (
                      <React.Fragment key={period}>
                        <tr className="hover:bg-slate-50/50">
                          <td className="p-2.5 border-r border-slate-200 bg-slate-50/90 text-center">
                            <span className="font-bold text-slate-900 block text-xs">Ke-{period}</span>
                            <span className="text-[10px] font-mono text-indigo-700 font-semibold block">
                              {getPeriodTimeString('SENIN', period, timeConfig).start} -{' '}
                              {getPeriodTimeString('SENIN', period, timeConfig).end}
                            </span>
                          </td>

                          {activeDays.map((day) => {
                            const maxPeriodsForDay = timeConfig?.periodsPerDay?.[day] || 8;
                            if (period > maxPeriodsForDay) {
                              return (
                                <td
                                  key={day}
                                  className="p-2 border-r border-slate-200 bg-slate-100/70 text-slate-400 text-center text-[11px]"
                                >
                                  Pulang
                                </td>
                              );
                            }

                            const slot = slots.find(
                              (s) => s.teacherId === (currentTeacher?.id || '') && s.day === day && s.period === period
                            );

                            const isUnavailable = currentTeacher?.unavailableSlots?.some(
                              (u) => u.day === day && u.period === period
                            );

                            const isLive = isPeriodCurrentlyLive(day, period, timeConfig);
                            const sbj = slot ? subjectMap.get(slot.subjectId) : null;
                            const cls = slot ? classMap.get(slot.classId) : null;

                            return (
                              <td
                                key={day}
                                className={`p-1.5 border-r border-slate-200 relative ${
                                  isLive ? 'bg-indigo-50/80 ring-2 ring-indigo-500' : ''
                                }`}
                              >
                                {slot ? (
                                  <div
                                    className="p-2.5 rounded-xl border border-slate-200 bg-white shadow-2xs flex flex-col justify-between min-h-[70px]"
                                    style={
                                      sbj?.color
                                        ? { borderLeftWidth: '4px', borderLeftColor: sbj.color }
                                        : {}
                                    }
                                  >
                                    <div>
                                      <span className="inline-block px-1.5 py-0.5 bg-indigo-100 text-indigo-900 font-extrabold rounded text-[11px] mb-1">
                                        Kelas {cls?.name}
                                      </span>
                                      <span className="font-bold text-slate-900 text-xs block leading-tight">
                                        {sbj?.name}
                                      </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 block mt-1">
                                      Ruang: {slot.room || cls?.roomNumber || '-'}
                                    </span>
                                  </div>
                                ) : isUnavailable ? (
                                  <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-center text-[11px] font-semibold min-h-[70px] flex items-center justify-center">
                                    TIDAK BERSEDIA (BLOK)
                                  </div>
                                ) : (
                                  <div className="p-2 rounded-xl bg-slate-50/70 border border-slate-100 text-slate-400 text-center text-[11px] min-h-[70px] flex items-center justify-center">
                                    Tidak Mengajar
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>

                        {/* Break Time Row */}
                        {breakInfo && (
                          <tr className="bg-amber-50/80 text-amber-900 border-y border-amber-200">
                            <td className="p-2 border-r border-amber-200 bg-amber-100/70 text-center font-bold text-[10px] text-amber-800 uppercase tracking-wider">
                              ☕ Istirahat
                            </td>
                            <td colSpan={activeDays.length} className="p-2 text-center text-xs font-bold text-amber-900">
                              {breakInfo.title} ({breakInfo.startTime} - {breakInfo.endTime}) • Durasi {breakInfo.durationMinutes} Menit
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: SEMUA GURU & KELAS (MASTER ALL MATRIX) */}
      {viewMode === 'MASTER_ALL' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-100 gap-3 mb-4">
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg">Matriks Master Seluruh Rombel & Guru</h3>
                <p className="text-xs text-slate-500">
                  Tabel pengawasan jadwal komprehensif seluruh rombel SMP dengan waktu jam pelajaran dan istirahat lengkap.
                </p>
              </div>
              
              {/* Layout Switcher: Hari Vertikal vs Kelas Vertikal */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                  <button
                    type="button"
                    onClick={() => setMasterLayout('VERTICAL_DAYS_HORIZONTAL_CLASSES')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      masterLayout === 'VERTICAL_DAYS_HORIZONTAL_CLASSES'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>🏢 Hari Vertikal, Kelas Horizontal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMasterLayout('HORIZONTAL_DAYS_VERTICAL_CLASSES')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      masterLayout === 'HORIZONTAL_DAYS_VERTICAL_CLASSES'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>📅 Kelas Vertikal, Hari Horizontal</span>
                  </button>
                </div>

                <span className="px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-xl text-xs font-bold shrink-0">
                  {classes.length} Rombel • {teachers.length} Guru
                </span>
              </div>
            </div>

            {/* LAYOUT 1: HARI VERTIKAL & KELAS HORIZONTAL (STANDAR DINAS & AKURAT BREAK PER HARI) */}
            {masterLayout === 'VERTICAL_DAYS_HORIZONTAL_CLASSES' && (
              <div className="space-y-6">
                {activeDays.map((day) => {
                  const maxPeriodsForDay = timeConfig?.periodsPerDay?.[day] || 8;
                  const dayPeriods = Array.from({ length: maxPeriodsForDay }, (_, i) => i + 1);

                  return (
                    <div
                      key={day}
                      className="border border-slate-300 rounded-xl overflow-hidden shadow-2xs"
                    >
                      {/* Day Header Banner */}
                      <div className="bg-indigo-900 text-white px-4 py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-indigo-300" />
                          <span className="font-extrabold text-sm uppercase tracking-wider">
                            HARI {DAY_LABELS[day]}
                          </span>
                          <span className="text-xs text-indigo-200 font-medium ml-2">
                            ({maxPeriodsForDay} Jam Pelajaran)
                          </span>
                        </div>
                        {day === 'SENIN' && (
                          <span className="px-2 py-0.5 bg-amber-400 text-amber-950 font-bold text-[10px] rounded">
                            ⭐ Istirahat Pertama Khusus (10.50 - 11.10)
                          </span>
                        )}
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                              <th className="p-2 border border-slate-300 text-center w-28 bg-slate-100 font-bold sticky left-0 z-10">
                                Jam & Waktu
                              </th>
                              {filteredClasses.map((cls) => (
                                <th
                                  key={cls.id}
                                  className="p-2 border border-slate-300 text-center font-bold min-w-[130px]"
                                >
                                  <span className="block font-black text-indigo-950">
                                    Kelas {cls.name}
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-normal block">
                                    {cls.roomNumber}
                                  </span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {dayPeriods.map((period) => {
                              const breakInfo = getBreakAfterPeriod(day, period, timeConfig);
                              const periodTime = getPeriodTimeString(day, period, timeConfig);
                              const isLive = isPeriodCurrentlyLive(day, period, timeConfig);

                              return (
                                <React.Fragment key={`${day}-${period}`}>
                                  <tr
                                    className={`border-b border-slate-300 ${
                                      isLive ? 'bg-indigo-50/70 ring-1 ring-indigo-400' : 'hover:bg-slate-50/50'
                                    }`}
                                  >
                                    <td className="p-1.5 border border-slate-300 text-center bg-slate-50 sticky left-0 z-10">
                                      <span className="font-bold text-slate-900 block text-xs">
                                        Ke-{period}
                                      </span>
                                      <span className="text-[10px] font-mono text-indigo-700 font-bold block">
                                        {periodTime.start} - {periodTime.end}
                                      </span>
                                    </td>

                                    {filteredClasses.map((cls) => {
                                      const slot = slots.find(
                                        (s) =>
                                          s.classId === cls.id &&
                                          s.day === day &&
                                          s.period === period
                                      );
                                      const sbj = slot ? subjectMap.get(slot.subjectId) : null;
                                      const tch = slot ? teacherMap.get(slot.teacherId) : null;
                                      const special = slot ? specialMap.get(slot.subjectId) : null;

                                      return (
                                        <td
                                          key={cls.id}
                                          className="p-1 border border-slate-300 text-[11px] align-middle"
                                        >
                                          {slot ? (
                                            <div
                                              className="p-1.5 rounded-lg bg-white border border-slate-200 relative group shadow-2xs"
                                              style={
                                                sbj?.color
                                                  ? { borderLeftWidth: '3px', borderLeftColor: sbj.color }
                                                  : {}
                                              }
                                            >
                                              <div className="flex items-start justify-between gap-1">
                                                <span className="font-bold text-slate-900 block truncate leading-tight">
                                                  {slot.customLabel ||
                                                    special?.name ||
                                                    sbj?.name ||
                                                    sbj?.code}
                                                </span>
                                                {slot.isLocked && (
                                                  <Lock className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                                                )}
                                              </div>
                                              {tch && (
                                                <span className="text-[10px] text-slate-600 font-mono block truncate mt-0.5">
                                                  [{tch.code}] {tch.name.split(' ')[0]}
                                                </span>
                                              )}

                                              {/* Action Buttons on Hover */}
                                              <div className="hidden group-hover:flex items-center gap-1 pt-1 mt-1 border-t border-slate-100 justify-end">
                                                <button
                                                  onClick={() => onOpenEditModal(slot)}
                                                  className="p-0.5 text-slate-400 hover:text-indigo-600 rounded"
                                                  title="Edit Slot"
                                                >
                                                  <Edit2 className="w-3 h-3" />
                                                </button>
                                                <button
                                                  onClick={() => onOpenSwapModal(slot)}
                                                  className="p-0.5 text-slate-400 hover:text-amber-600 rounded"
                                                  title="Tukar Jadwal"
                                                >
                                                  <ArrowRightLeft className="w-3 h-3" />
                                                </button>
                                                <button
                                                  onClick={() => handleToggleLock(slot)}
                                                  className="p-0.5 text-slate-400 hover:text-amber-600 rounded"
                                                  title={slot.isLocked ? 'Buka Kunci' : 'Kunci Slot'}
                                                >
                                                  {slot.isLocked ? (
                                                    <Unlock className="w-3 h-3" />
                                                  ) : (
                                                    <Lock className="w-3 h-3" />
                                                  )}
                                                </button>
                                              </div>
                                            </div>
                                          ) : (
                                            <div
                                              onClick={() => onOpenAddSlot(cls.id, day, period)}
                                              className="p-1.5 rounded-lg border border-dashed border-slate-200 text-slate-300 text-center hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50/50 transition-colors cursor-pointer"
                                              title="Klik untuk mengisi jam kosong"
                                            >
                                              <span className="text-[10px] font-semibold">+ Isi Slot</span>
                                            </div>
                                          )}
                                        </td>
                                      );
                                    })}
                                  </tr>

                                  {/* Day-specific Break Row (e.g. Senin 10.50 - 11.10) */}
                                  {breakInfo && (
                                    <tr className="bg-amber-100/80 text-amber-950 border-y-2 border-amber-300 text-center font-bold">
                                      <td className="p-1 border border-amber-300 bg-amber-200/70 text-center font-extrabold text-[10px] text-amber-900 sticky left-0 z-10">
                                        ISTIRAHAT
                                      </td>
                                      <td
                                        colSpan={filteredClasses.length}
                                        className="p-1.5 text-center text-xs font-black text-amber-950"
                                      >
                                        ☕ {breakInfo.title} ({breakInfo.startTime} - {breakInfo.endTime}) • Durasi {breakInfo.durationMinutes} Menit
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* LAYOUT 2: KELAS VERTIKAL & HARI HORIZONTAL */}
            {masterLayout === 'HORIZONTAL_DAYS_VERTICAL_CLASSES' && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-200">
                      <th className="p-2.5 font-bold border border-slate-300 sticky left-0 bg-slate-100 z-20 w-16 text-center">
                        Kelas
                      </th>
                      <th className="p-2.5 font-bold border border-slate-300 text-center w-28">Jam & Waktu</th>
                      {activeDays.map((day) => (
                        <th key={day} className="p-2.5 font-bold text-center border border-slate-300 min-w-[140px]">
                          {DAY_LABELS[day]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClasses.map((cls) => {
                      return (
                        <React.Fragment key={cls.id}>
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((period, pIdx) => {
                            const breakInfo = getBreakAfterPeriod('SENIN', period, timeConfig);
                            const periodTime = getPeriodTimeString('SENIN', period, timeConfig);

                            return (
                              <React.Fragment key={`${cls.id}-${period}`}>
                                <tr className="hover:bg-slate-50/70 border-b border-slate-200">
                                  {pIdx === 0 && (
                                    <td
                                      rowSpan={10}
                                      className="p-2 border border-slate-300 font-extrabold text-slate-900 text-center bg-indigo-50/50 sticky left-0 z-10 align-middle"
                                    >
                                      <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center mx-auto text-base font-extrabold shadow-2xs">
                                        {cls.name}
                                      </span>
                                      <span className="text-[10px] text-slate-500 font-normal block mt-1">
                                        {cls.roomNumber}
                                      </span>
                                    </td>
                                  )}

                                  <td className="p-1.5 border border-slate-300 text-center bg-slate-50">
                                    <span className="font-bold text-slate-900 block text-[11px]">Ke-{period}</span>
                                    <span className="text-[9.5px] font-mono text-indigo-700 font-semibold block">
                                      {periodTime.start}-{periodTime.end}
                                    </span>
                                  </td>

                                  {activeDays.map((day) => {
                                    const maxPeriodsForDay = timeConfig?.periodsPerDay?.[day] || 8;
                                    if (period > maxPeriodsForDay) {
                                      return (
                                        <td
                                          key={day}
                                          className="p-1 border border-slate-300 bg-slate-100 text-slate-400 text-center text-[10px]"
                                        >
                                          -
                                        </td>
                                      );
                                    }

                                    const slot = slots.find(
                                      (s) => s.classId === cls.id && s.day === day && s.period === period
                                    );
                                    const sbj = slot ? subjectMap.get(slot.subjectId) : null;
                                    const tch = slot ? teacherMap.get(slot.teacherId) : null;
                                    const special = slot ? specialMap.get(slot.subjectId) : null;

                                    return (
                                      <td key={day} className="p-1 border border-slate-300 text-[11px]">
                                        {slot ? (
                                          <div
                                            className="p-1.5 rounded-lg bg-white border border-slate-200"
                                            style={
                                              sbj?.color
                                                ? { borderLeftWidth: '3px', borderLeftColor: sbj.color }
                                                : {}
                                            }
                                          >
                                            <span className="font-bold text-slate-900 block truncate">
                                              {slot.customLabel || special?.code || sbj?.code || sbj?.name}
                                            </span>
                                            {tch && (
                                              <span className="text-[10px] text-slate-600 font-mono block truncate">
                                                [{tch.code}] {tch.name.split(' ')[0]}
                                              </span>
                                            )}
                                          </div>
                                        ) : (
                                          <span className="text-slate-300 block text-center">-</span>
                                        )}
                                      </td>
                                    );
                                  })}
                                </tr>

                                {/* Break row in Master Matrix */}
                                {breakInfo && (
                                  <tr className="bg-amber-50/90 text-amber-950 border-y border-amber-300">
                                    <td className="p-1 border border-amber-300 bg-amber-100/80 text-center font-bold text-[9.5px] text-amber-900">
                                      ISTIRAHAT
                                    </td>
                                    <td
                                      colSpan={activeDays.length}
                                      className="p-1 text-center text-[11px] font-bold text-amber-950"
                                    >
                                      ☕ {breakInfo.title} ({breakInfo.startTime} - {breakInfo.endTime})
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
