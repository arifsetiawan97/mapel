import { ScheduleSlot, ClassRoom, Teacher, Subject, ScheduleTimeConfig, DayOfWeek } from '../types';
import { getPeriodTimeString } from '../utils/timeCalculators';

// Helper to format date for iCal (YYYYMMDDTHHMMSS)
function formatIcalDateTime(date: Date, timeStr: string): string {
  const [hours, mins] = timeStr.split(':').map(Number);
  const d = new Date(date);
  d.setHours(hours, mins, 0, 0);

  const pad = (n: number) => String(n).padStart(2, '0');
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hh = pad(d.getHours());
  const mm = pad(d.getMinutes());
  const ss = pad(d.getSeconds());

  return `${year}${month}${day}T${hh}${mm}${ss}`;
}

// Find next upcoming date for a given day of week
function getNextDateForDay(day: DayOfWeek): Date {
  const dayMap: Record<DayOfWeek, number> = {
    SENIN: 1,
    SELASA: 2,
    RABU: 3,
    KAMIS: 4,
    JUMAT: 5,
    SABTU: 6,
  };

  const targetDayNum = dayMap[day];
  const now = new Date();
  const currentDayNum = now.getDay(); // 0 is Sun, 1 is Mon...

  let distance = targetDayNum - currentDayNum;
  if (distance <= 0) {
    distance += 7; // Next week's instance
  }

  const result = new Date(now);
  result.setDate(now.getDate() + distance);
  return result;
}

const ICAL_DAY_MAP: Record<DayOfWeek, string> = {
  SENIN: 'MO',
  SELASA: 'TU',
  RABU: 'WE',
  KAMIS: 'TH',
  JUMAT: 'FR',
  SABTU: 'SA',
};

/**
 * Generate standard iCalendar (.ics) string for schedule slots
 */
export function generateIcsCalendar(
  slots: ScheduleSlot[],
  classes: ClassRoom[],
  teachers: Teacher[],
  subjects: Subject[],
  timeConfig: ScheduleTimeConfig,
  calendarTitle: string = 'Jadwal Pelajaran SMP'
): string {
  const classMap = new Map<string, ClassRoom>();
  classes.forEach((c) => classMap.set(c.id, c));

  const teacherMap = new Map<string, Teacher>();
  teachers.forEach((t) => teacherMap.set(t.id, t));

  const subjectMap = new Map<string, Subject>();
  subjects.forEach((s) => subjectMap.set(s.id, s));

  let ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Jadwal Pintar SMP//Indonesian Junior High School Timetable//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${calendarTitle}`,
    'X-WR-TIMEZONE:Asia/Jakarta',
  ];

  slots.forEach((slot) => {
    const cls = classMap.get(slot.classId);
    const tch = teacherMap.get(slot.teacherId);
    const sbj = subjectMap.get(slot.subjectId);

    const subjectName = slot.customLabel || sbj?.name || 'Mata Pelajaran';
    const teacherName = tch?.name || 'Guru Pengampu';
    const className = cls?.name || 'Kelas';
    const roomName = slot.room || cls?.roomNumber || 'Ruang Kelas';

    const { start: startTimeStr, end: endTimeStr } = getPeriodTimeString(slot.day, slot.period, timeConfig);
    const baseDate = getNextDateForDay(slot.day);
    const dtStart = formatIcalDateTime(baseDate, startTimeStr);
    const dtEnd = formatIcalDateTime(baseDate, endTimeStr);
    const icalDayCode = ICAL_DAY_MAP[slot.day];

    const uid = `jadwal-smp-${slot.id}-${dtStart}@jadwalpintarsmp.sch.id`;

    ics.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${formatIcalDateTime(new Date(), '00:00')}`,
      `DTSTART;TZID=Asia/Jakarta:${dtStart}`,
      `DTEND;TZID=Asia/Jakarta:${dtEnd}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${icalDayCode}`,
      `SUMMARY:${subjectName} - Kelas ${className} (Jam Ke-${slot.period})`,
      `DESCRIPTION:Mata Pelajaran: ${subjectName}\\nKelas: ${className}\\nGuru: ${teacherName}\\nRuangan: ${roomName}\\nPukul: ${startTimeStr} - ${endTimeStr} WIB`,
      `LOCATION:${roomName}`,
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'END:VEVENT'
    );
  });

  ics.push('END:VCALENDAR');
  return ics.join('\r\n');
}

/**
 * Trigger browser file download
 */
export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
