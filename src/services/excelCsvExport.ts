import { ScheduleSlot, ClassRoom, Teacher, Subject, ScheduleTimeConfig, DayOfWeek, DAYS_LIST, DAY_LABELS } from '../types';
import { getPeriodTimeString } from '../utils/timeCalculators';
import { downloadFile } from './icsExport';

export function exportScheduleToCsv(
  slots: ScheduleSlot[],
  classes: ClassRoom[],
  teachers: Teacher[],
  subjects: Subject[],
  timeConfig: ScheduleTimeConfig,
  viewMode: 'PER_KELAS' | 'PER_GURU' | 'MASTER' = 'MASTER'
) {
  const classMap = new Map<string, ClassRoom>();
  classes.forEach((c) => classMap.set(c.id, c));

  const teacherMap = new Map<string, Teacher>();
  teachers.forEach((t) => teacherMap.set(t.id, t));

  const subjectMap = new Map<string, Subject>();
  subjects.forEach((s) => subjectMap.set(s.id, s));

  const activeDays = timeConfig.schoolDaysCount === 5 ? DAYS_LIST.slice(0, 5) : DAYS_LIST;

  const rows: string[][] = [];

  // Header
  rows.push(['JADWAL PELAJARAN SMP']);
  rows.push(['Tahun Ajaran', '2025/2026', 'Durasi JP', `${timeConfig.defaultJpDurationMinutes} Menit`]);
  rows.push([]);

  if (viewMode === 'PER_KELAS') {
    classes.forEach((cls) => {
      rows.push([`=== KELAS ${cls.name} (Wali Kelas: ${teacherMap.get(cls.homeroomTeacherId)?.name || '-'}, Ruang: ${cls.roomNumber}) ===`]);
      const headerRow = ['Jam Ke', 'Waktu', ...activeDays.map((d) => DAY_LABELS[d])];
      rows.push(headerRow);

      const maxPeriods = Math.max(...activeDays.map((d) => timeConfig?.periodsPerDay?.[d] || 8));
      for (let p = 1; p <= maxPeriods; p++) {
        const timeStr = getPeriodTimeString('SENIN', p, timeConfig);
        const rowData = [
          `Jam ${p}`,
          `${timeStr.start} - ${timeStr.end}`,
          ...activeDays.map((day) => {
            if (p > (timeConfig?.periodsPerDay?.[day] || 8)) return '-';
            const slot = slots.find((s) => s.classId === cls.id && s.day === day && s.period === p);
            if (!slot) return 'Kosong';
            const sbj = subjectMap.get(slot.subjectId);
            const tch = teacherMap.get(slot.teacherId);
            return slot.customLabel || `${sbj?.code || sbj?.name || slot.subjectId} (${tch?.code || tch?.name || '-'})`;
          }),
        ];
        rows.push(rowData);
      }
      rows.push([]);
    });
  } else if (viewMode === 'PER_GURU') {
    teachers.forEach((tch) => {
      rows.push([`=== JADWAL MENGAJAR: ${tch.name} (NIP: ${tch.nip || '-'}, Kode: ${tch.code}) ===`]);
      const headerRow = ['Jam Ke', 'Waktu', ...activeDays.map((d) => DAY_LABELS[d])];
      rows.push(headerRow);

      const maxPeriods = Math.max(...activeDays.map((d) => timeConfig?.periodsPerDay?.[d] || 8));
      for (let p = 1; p <= maxPeriods; p++) {
        const timeStr = getPeriodTimeString('SENIN', p, timeConfig);
        const rowData = [
          `Jam ${p}`,
          `${timeStr.start} - ${timeStr.end}`,
          ...activeDays.map((day) => {
            if (p > (timeConfig?.periodsPerDay?.[day] || 8)) return '-';
            const slot = slots.find((s) => s.teacherId === tch.id && s.day === day && s.period === p);
            if (!slot) return '-';
            const cls = classMap.get(slot.classId);
            const sbj = subjectMap.get(slot.subjectId);
            return `Kls ${cls?.name || '-'}: ${sbj?.code || sbj?.name || ''}`;
          }),
        ];
        rows.push(rowData);
      }
      rows.push([]);
    });
  } else {
    // Master Matrix (Rows: Class + Period, Columns: Days)
    rows.push(['Kelas', 'Jam Ke', 'Waktu', ...activeDays.map((d) => DAY_LABELS[d])]);
    classes.forEach((cls) => {
      const maxPeriods = Math.max(...activeDays.map((d) => timeConfig?.periodsPerDay?.[d] || 8));
      for (let p = 1; p <= maxPeriods; p++) {
        const timeStr = getPeriodTimeString('SENIN', p, timeConfig);
        const rowData = [
          cls.name,
          `Jam ${p}`,
          `${timeStr.start} - ${timeStr.end}`,
          ...activeDays.map((day) => {
            if (p > (timeConfig?.periodsPerDay?.[day] || 8)) return '-';
            const slot = slots.find((s) => s.classId === cls.id && s.day === day && s.period === p);
            if (!slot) return '-';
            const sbj = subjectMap.get(slot.subjectId);
            const tch = teacherMap.get(slot.teacherId);
            return slot.customLabel || `${sbj?.code || sbj?.name} [${tch?.code || '-'}]`;
          }),
        ];
        rows.push(rowData);
      }
    });
  }

  // Convert to CSV
  const csvContent = rows
    .map((row) =>
      row
        .map((cell) => {
          const clean = (cell || '').replace(/"/g, '""');
          return `"${clean}"`;
        })
        .join(',')
    )
    .join('\r\n');

  downloadFile(csvContent, `Jadwal_Pelajaran_SMP_${viewMode.toLowerCase()}.csv`, 'text/csv;charset=utf-8;');
}
