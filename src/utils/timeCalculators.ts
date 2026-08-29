import { DayOfWeek, ScheduleTimeConfig, PeriodDetail } from '../types';
import { DEFAULT_SCHEDULE_CONFIG } from '../data/defaultData';

/**
 * Add minutes to "HH:mm" time string
 */
export function addMinutesToTimeString(timeStr?: string, minutesToAdd: number = 40): string {
  if (!timeStr || !timeStr.includes(':')) {
    timeStr = '07:00';
  }
  const [hours, mins] = timeStr.split(':').map(Number);
  const totalMinutes = (hours || 0) * 60 + (mins || 0) + (minutesToAdd || 0);
  const newHours = Math.floor(totalMinutes / 60) % 24;
  const newMins = totalMinutes % 60;
  return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
}

/**
 * Compare two time strings "HH:mm"
 */
export function compareTimes(t1?: string, t2?: string): number {
  if (!t1 || !t2) return 0;
  const [h1, m1] = t1.split(':').map(Number);
  const [h2, m2] = t2.split(':').map(Number);
  return ((h1 || 0) * 60 + (m1 || 0)) - ((h2 || 0) * 60 + (m2 || 0));
}

/**
 * Get difference in minutes between two "HH:mm" time strings
 */
export function getMinutesBetweenTimes(start?: string, end?: string): number {
  if (!start || !end || !start.includes(':') || !end.includes(':')) return 0;
  const [h1, m1] = start.split(':').map(Number);
  const [h2, m2] = end.split(':').map(Number);
  return ((h2 || 0) * 60 + (m2 || 0)) - ((h1 || 0) * 60 + (m1 || 0));
}

/**
 * Calculate full schedule timeline for a specific day
 */
export function getPeriodsTimelineForDay(day: DayOfWeek, config?: ScheduleTimeConfig): PeriodDetail[] {
  const safeConfig = config || DEFAULT_SCHEDULE_CONFIG;
  const periodsPerDay = safeConfig?.periodsPerDay || DEFAULT_SCHEDULE_CONFIG.periodsPerDay;
  const maxPeriods = periodsPerDay[day] || 8;
  const periods: PeriodDetail[] = [];
  let currentTime = safeConfig.dailyStartTime || '07:00';
  const defaultDuration = safeConfig.defaultJpDurationMinutes || 40;
  const rawBreakTimes = safeConfig.breakTimes || DEFAULT_SCHEDULE_CONFIG.breakTimes || [];
  const breakTimes = rawBreakTimes.filter((b) => b.enabled !== false);

  for (let p = 1; p <= maxPeriods; p++) {
    let duration = defaultDuration;
    let isSpecial = false;
    let specialType: 'UPACARA' | 'YASINAN' | 'SENAM' | 'ISTIRAHAT' | undefined = undefined;
    let title = `Jam Ke-${p}`;

    // Special Activities Check on Period 1
    if (p === 1 && safeConfig.specialActivities) {
      if (day === 'SENIN' && safeConfig.specialActivities.seninUpacara?.enabled) {
        duration = safeConfig.specialActivities.seninUpacara.durationMinutes || 45;
        isSpecial = true;
        specialType = 'UPACARA';
        title = safeConfig.specialActivities.seninUpacara.title || 'Upacara Bendera';
      } else if (day === 'JUMAT' && safeConfig.specialActivities.jumatYasinan?.enabled) {
        duration = safeConfig.specialActivities.jumatYasinan.durationMinutes || 40;
        isSpecial = true;
        specialType = 'YASINAN';
        title = safeConfig.specialActivities.jumatYasinan.title || 'Yasinan / Rohani';
      } else if (day === 'SABTU' && safeConfig.specialActivities.sabtuSenam?.enabled) {
        duration = safeConfig.specialActivities.sabtuSenam.durationMinutes || 45;
        isSpecial = true;
        specialType = 'SENAM';
        title = safeConfig.specialActivities.sabtuSenam.title || 'Senam Bersama';
      }
    }

    const startTime = currentTime;
    const endTime = addMinutesToTimeString(startTime, duration);
    currentTime = endTime;

    periods.push({
      periodNumber: p,
      startTime,
      endTime,
      isBreak: false,
      isSpecial,
      specialType,
      title,
      durationMinutes: duration,
    });

    // Check if there is a break immediately after this period (day-specific prioritized)
    const applicableBreak =
      breakTimes.find((b) => b.day === day && b.afterPeriod === p) ||
      breakTimes.find((b) => b.day === 'ALL' && b.afterPeriod === p);

    if (applicableBreak && p < maxPeriods) {
      if (applicableBreak.useCustomTime && applicableBreak.customStartTime && applicableBreak.customEndTime) {
        currentTime = applicableBreak.customEndTime;
      } else {
        const breakStart = currentTime;
        const breakEnd = addMinutesToTimeString(breakStart, applicableBreak.durationMinutes);
        currentTime = breakEnd;
      }
    }
  }

  return periods;
}

/**
 * Get accurate period start and end time string for day and period index
 */
export function getPeriodTimeString(day: DayOfWeek, periodNumber: number, config?: ScheduleTimeConfig): { start: string; end: string } {
  const safeConfig = config || DEFAULT_SCHEDULE_CONFIG;
  const timeline = getPeriodsTimelineForDay(day, safeConfig);
  const found = timeline.find((p) => p.periodNumber === periodNumber);
  if (found) {
    return { start: found.startTime, end: found.endTime };
  }
  // Fallback estimation
  const defaultDuration = safeConfig.defaultJpDurationMinutes || 40;
  const fallbackMinutes = (periodNumber - 1) * defaultDuration;
  const start = addMinutesToTimeString(safeConfig.dailyStartTime || '07:00', fallbackMinutes);
  const end = addMinutesToTimeString(start, defaultDuration);
  return { start, end };
}

/**
 * Get break details occurring immediately after a specific period
 */
export function getBreakAfterPeriod(
  day: DayOfWeek,
  periodNumber: number,
  config?: ScheduleTimeConfig
): { exists: boolean; title: string; durationMinutes: number; startTime: string; endTime: string } | null {
  const safeConfig = config || DEFAULT_SCHEDULE_CONFIG;
  const rawBreakTimes = safeConfig.breakTimes || DEFAULT_SCHEDULE_CONFIG.breakTimes || [];
  const breakTimes = rawBreakTimes.filter((b) => b.enabled !== false);

  const applicableBreak =
    breakTimes.find((b) => b.day === day && b.afterPeriod === periodNumber) ||
    breakTimes.find((b) => b.day === 'ALL' && b.afterPeriod === periodNumber);

  if (!applicableBreak) return null;

  const { end: periodEndTime } = getPeriodTimeString(day, periodNumber, safeConfig);
  let breakStartTime = periodEndTime;
  let breakEndTime = addMinutesToTimeString(breakStartTime, applicableBreak.durationMinutes);
  let duration = applicableBreak.durationMinutes;

  if (applicableBreak.useCustomTime && applicableBreak.customStartTime && applicableBreak.customEndTime) {
    breakStartTime = applicableBreak.customStartTime;
    breakEndTime = applicableBreak.customEndTime;
    const diff = getMinutesBetweenTimes(breakStartTime, breakEndTime);
    if (diff > 0) duration = diff;
  }

  return {
    exists: true,
    title: applicableBreak.title || `Istirahat Setelah Jam Ke-${periodNumber}`,
    durationMinutes: duration,
    startTime: breakStartTime,
    endTime: breakEndTime,
  };
}

/**
 * Map Indonesian Day Name from Date
 */
export function getCurrentIndonesianDay(): DayOfWeek | null {
  const dayIndex = new Date().getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  switch (dayIndex) {
    case 1:
      return 'SENIN';
    case 2:
      return 'SELASA';
    case 3:
      return 'RABU';
    case 4:
      return 'KAMIS';
    case 5:
      return 'JUMAT';
    case 6:
      return 'SABTU';
    default:
      return null; // Sunday
  }
}

/**
 * Check if a given day and period is currently happening right now
 */
export function isPeriodCurrentlyLive(day: DayOfWeek, periodNumber: number, config?: ScheduleTimeConfig): boolean {
  const currentDay = getCurrentIndonesianDay();
  if (currentDay !== day) return false;

  const now = new Date();
  const currentHhMm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const { start, end } = getPeriodTimeString(day, periodNumber, config);

  return compareTimes(currentHhMm, start) >= 0 && compareTimes(currentHhMm, end) < 0;
}

export interface TimelineEntry {
  type: 'PERIOD' | 'BREAK';
  periodNumber?: number;
  startTime: string;
  endTime: string;
  title: string;
  durationMinutes: number;
  isSpecial?: boolean;
  specialType?: 'UPACARA' | 'YASINAN' | 'SENAM' | 'ISTIRAHAT';
}

/**
 * Calculate full schedule timeline including break times in chronological order
 */
export function getFullDayTimelineWithBreaks(day: DayOfWeek, config?: ScheduleTimeConfig): TimelineEntry[] {
  const safeConfig = config || DEFAULT_SCHEDULE_CONFIG;
  const periodsPerDay = safeConfig?.periodsPerDay || DEFAULT_SCHEDULE_CONFIG.periodsPerDay;
  const maxPeriods = periodsPerDay[day] || 8;
  const timeline: TimelineEntry[] = [];
  let currentTime = safeConfig.dailyStartTime || '07:00';
  const defaultDuration = safeConfig.defaultJpDurationMinutes || 40;
  const rawBreakTimes = safeConfig.breakTimes || DEFAULT_SCHEDULE_CONFIG.breakTimes || [];
  const breakTimes = rawBreakTimes.filter((b) => b.enabled !== false);

  for (let p = 1; p <= maxPeriods; p++) {
    let duration = defaultDuration;
    let isSpecial = false;
    let specialType: 'UPACARA' | 'YASINAN' | 'SENAM' | 'ISTIRAHAT' | undefined = undefined;
    let title = `Jam Ke-${p}`;

    // Special Activities Check on Period 1
    if (p === 1 && safeConfig.specialActivities) {
      if (day === 'SENIN' && safeConfig.specialActivities.seninUpacara?.enabled) {
        duration = safeConfig.specialActivities.seninUpacara.durationMinutes || 45;
        isSpecial = true;
        specialType = 'UPACARA';
        title = safeConfig.specialActivities.seninUpacara.title || 'Upacara Bendera';
      } else if (day === 'JUMAT' && safeConfig.specialActivities.jumatYasinan?.enabled) {
        duration = safeConfig.specialActivities.jumatYasinan.durationMinutes || 40;
        isSpecial = true;
        specialType = 'YASINAN';
        title = safeConfig.specialActivities.jumatYasinan.title || 'Yasinan / Rohani';
      } else if (day === 'SABTU' && safeConfig.specialActivities.sabtuSenam?.enabled) {
        duration = safeConfig.specialActivities.sabtuSenam.durationMinutes || 45;
        isSpecial = true;
        specialType = 'SENAM';
        title = safeConfig.specialActivities.sabtuSenam.title || 'Senam Bersama';
      }
    }

    const startTime = currentTime;
    const endTime = addMinutesToTimeString(startTime, duration);
    currentTime = endTime;

    timeline.push({
      type: 'PERIOD',
      periodNumber: p,
      startTime,
      endTime,
      title,
      durationMinutes: duration,
      isSpecial,
      specialType,
    });

    // Check if there is a break immediately after this period (day-specific prioritized)
    const applicableBreaks = breakTimes.filter((b) => b.day === day && b.afterPeriod === p);
    const genericBreaks = applicableBreaks.length > 0 ? [] : breakTimes.filter((b) => b.day === 'ALL' && b.afterPeriod === p);
    const activeBreaksToApply = [...applicableBreaks, ...genericBreaks];

    for (const brk of activeBreaksToApply) {
      let breakStart = currentTime;
      let breakEnd = addMinutesToTimeString(breakStart, brk.durationMinutes);
      let durationMins = brk.durationMinutes;

      if (brk.useCustomTime && brk.customStartTime && brk.customEndTime) {
        breakStart = brk.customStartTime;
        breakEnd = brk.customEndTime;
        const diff = getMinutesBetweenTimes(breakStart, breakEnd);
        if (diff > 0) durationMins = diff;
      }
      currentTime = breakEnd;

      timeline.push({
        type: 'BREAK',
        startTime: breakStart,
        endTime: breakEnd,
        title: brk.title || `Istirahat Setelah JP ${p}`,
        durationMinutes: durationMins,
        isSpecial: true,
        specialType: 'ISTIRAHAT',
      });
    }
  }

  return timeline;
}

/**
 * Format total minutes to hours and minutes string
 */
export function formatMinutesToHuman(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} menit`;
  if (m === 0) return `${h} jam`;
  return `${h} jam ${m} menit`;
}

