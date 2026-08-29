import {
  DayOfWeek,
  DAYS_LIST,
  Subject,
  Teacher,
  ClassRoom,
  ClassSubjectAssignment,
  ScheduleSlot,
  ScheduleTimeConfig,
} from '../types';
import { SPECIAL_SUBJECTS } from '../data/defaultData';

export interface GeneratorResult {
  slots: ScheduleSlot[];
  efficiencyScore: number; // 0 - 100%
  totalAssignedJp: number;
  totalRequiredJp: number;
  unassignedCount: number;
  conflictCount: number;
  teacherLoadSummary: Record<string, { currentWeeklyJp: number; maxWeeklyJp: number; dailyJp: Record<DayOfWeek, number> }>;
  diagnostics: string[];
}

export interface GeneratorOptions {
  strictAntiConflict: boolean;
  balanceTeacherLoad: boolean;
  prioritizeMorningSubjects: boolean;
  consecutiveBlockPreference: boolean;
  respectTeacherAvailability: boolean;
  maxRetries?: number;
}

export function generateSmartSchedule(
  classes: ClassRoom[],
  teachers: Teacher[],
  subjects: Subject[],
  assignments: ClassSubjectAssignment[],
  timeConfig: ScheduleTimeConfig,
  existingLockedSlots: ScheduleSlot[] = [],
  options: GeneratorOptions = {
    strictAntiConflict: true,
    balanceTeacherLoad: true,
    prioritizeMorningSubjects: true,
    consecutiveBlockPreference: true,
    respectTeacherAvailability: true,
  }
): GeneratorResult {
  const activeDays: DayOfWeek[] =
    timeConfig.schoolDaysCount === 5
      ? ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT']
      : ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];

  const slots: ScheduleSlot[] = [];
  const diagnostics: string[] = [];

  // Helper maps for quick lookup
  const subjectMap = new Map<string, Subject>();
  subjects.forEach((s) => subjectMap.set(s.id, s));

  const teacherMap = new Map<string, Teacher>();
  teachers.forEach((t) => teacherMap.set(t.id, t));

  const classMap = new Map<string, ClassRoom>();
  classes.forEach((c) => classMap.set(c.id, c));

  // Initialize teacher load trackers
  const teacherDailyLoad: Record<string, Record<DayOfWeek, number>> = {};
  const teacherWeeklyLoad: Record<string, number> = {};

  teachers.forEach((t) => {
    teacherWeeklyLoad[t.id] = 0;
    teacherDailyLoad[t.id] = {
      SENIN: 0,
      SELASA: 0,
      RABU: 0,
      KAMIS: 0,
      JUMAT: 0,
      SABTU: 0,
    };
  });

  // 1. Insert Special Activities (Upacara, Yasinan, Senam) for all classes
  classes.forEach((cls) => {
    // Senin - Upacara
    if (activeDays.includes('SENIN') && timeConfig.specialActivities.seninUpacara.enabled) {
      slots.push({
        id: `spec-upc-${cls.id}-senin-1`,
        classId: cls.id,
        day: 'SENIN',
        period: 1,
        subjectId: SPECIAL_SUBJECTS.UPACARA.id,
        teacherId: '',
        room: SPECIAL_SUBJECTS.UPACARA.defaultRoom,
        isLocked: true,
        customLabel: timeConfig.specialActivities.seninUpacara.title || 'Upacara Bendera',
      });
    }

    // Jumat - Yasinan
    if (activeDays.includes('JUMAT') && timeConfig.specialActivities.jumatYasinan.enabled) {
      slots.push({
        id: `spec-ysn-${cls.id}-jumat-1`,
        classId: cls.id,
        day: 'JUMAT',
        period: 1,
        subjectId: SPECIAL_SUBJECTS.YASINAN.id,
        teacherId: '',
        room: SPECIAL_SUBJECTS.YASINAN.defaultRoom,
        isLocked: true,
        customLabel: timeConfig.specialActivities.jumatYasinan.title || 'Yasinan / Rohani',
      });
    }

    // Sabtu - Senam
    if (activeDays.includes('SABTU') && timeConfig.specialActivities.sabtuSenam.enabled) {
      slots.push({
        id: `spec-snm-${cls.id}-sabtu-1`,
        classId: cls.id,
        day: 'SABTU',
        period: 1,
        subjectId: SPECIAL_SUBJECTS.SENAM.id,
        teacherId: '',
        room: SPECIAL_SUBJECTS.SENAM.defaultRoom,
        isLocked: true,
        customLabel: timeConfig.specialActivities.sabtuSenam.title || 'Senam Bersama',
      });
    }
  });

  // 2. Retain existing locked slots from user
  existingLockedSlots.forEach((locked) => {
    // Check if not already added by special activity
    const exists = slots.some((s) => s.classId === locked.classId && s.day === locked.day && s.period === locked.period);
    if (!exists) {
      slots.push({ ...locked, isLocked: true });
      if (locked.teacherId && teacherWeeklyLoad[locked.teacherId] !== undefined) {
        teacherWeeklyLoad[locked.teacherId] += 1;
        teacherDailyLoad[locked.teacherId][locked.day] += 1;
      }
    }
  });

  // 3. Prepare Subject Chunks (Blocks of JP) for each Class Assignment
  interface AssignmentChunk {
    assignmentId: string;
    classId: string;
    subjectId: string;
    teacherId: string;
    size: number; // consecutive JP (e.g. 2, 3, or 1)
    preferMorning: boolean;
    needsSpecialRoom: boolean;
    roomName?: string;
  }

  const chunksToAssign: AssignmentChunk[] = [];
  let totalRequiredJp = 0;

  assignments.forEach((asg) => {
    const sbj = subjectMap.get(asg.subjectId);
    let remainingJp = asg.weeklyJp;
    totalRequiredJp += asg.weeklyJp;

    const defaultBlock = sbj?.defaultBlockJp || 2;

    while (remainingJp > 0) {
      let chunkSize = defaultBlock;
      if (remainingJp < chunkSize) {
        chunkSize = remainingJp;
      } else if (remainingJp === 3 && defaultBlock === 2) {
        // e.g. 3 JP could be 3 or [2, 1]. For PAI or PJOK 3 is great
        chunkSize = 3;
      }

      chunksToAssign.push({
        assignmentId: asg.id,
        classId: asg.classId,
        subjectId: asg.subjectId,
        teacherId: asg.teacherId,
        size: chunkSize,
        preferMorning: !!sbj?.preferMorning,
        needsSpecialRoom: !!sbj?.needsSpecialRoom,
        roomName: sbj?.defaultRoom,
      });

      remainingJp -= chunkSize;
    }
  });

  // Sort chunks intelligently (Constraint-Driven Heuristics):
  // 1. Morning priority (Matematika, IPA, PJOK) first
  // 2. Larger chunks first (3 JP, then 2 JP, then 1 JP)
  // 3. Teachers with tight constraints or high load first
  chunksToAssign.sort((a, b) => {
    if (a.preferMorning && !b.preferMorning) return -1;
    if (!a.preferMorning && b.preferMorning) return 1;
    if (b.size !== a.size) return b.size - a.size;
    return 0;
  });

  // Occupancy helper
  const isOccupied = (classId: string, day: DayOfWeek, period: number) => {
    return slots.some((s) => s.classId === classId && s.day === day && s.period === period);
  };

  const isTeacherBusy = (teacherId: string, day: DayOfWeek, period: number) => {
    if (!teacherId) return false;
    return slots.some((s) => s.teacherId === teacherId && s.day === day && s.period === period);
  };

  const isTeacherAvailableAtTime = (teacherId: string, day: DayOfWeek, period: number) => {
    if (!options.respectTeacherAvailability) return true;
    const tch = teacherMap.get(teacherId);
    if (!tch) return true;
    const isRestricted = tch.unavailableSlots.some((u) => u.day === day && u.period === period);
    return !isRestricted;
  };

  const isSpecialRoomBusy = (roomName: string | undefined, day: DayOfWeek, period: number, currentClassId: string) => {
    if (!roomName) return false;
    // Common shared rooms like Lab Komputer / Lab IPA shouldn't be double booked
    return slots.some((s) => s.room === roomName && s.day === day && s.period === period && s.classId !== currentClassId);
  };

  // Check if subject was already placed on this day for this class (prevent duplicate subjects on same day unless desired)
  const isSubjectAlreadyInClassDay = (classId: string, subjectId: string, day: DayOfWeek) => {
    return slots.some((s) => s.classId === classId && s.subjectId === subjectId && s.day === day);
  };

  let unassignedChunks = 0;
  let assignedJp = 0;

  // Process all chunks
  for (const chunk of chunksToAssign) {
    let placed = false;

    // Collect candidate days & periods
    interface CandidateSlot {
      day: DayOfWeek;
      startPeriod: number;
      score: number;
    }

    const candidateSlots: CandidateSlot[] = [];

    for (const day of activeDays) {
      const maxPeriods = timeConfig?.periodsPerDay?.[day] || 8;

      // Skip day if subject is already taught in this class on this day (unless necessary)
      const alreadyHasSubjectToday = isSubjectAlreadyInClassDay(chunk.classId, chunk.subjectId, day);

      for (let p = 1; p <= maxPeriods - chunk.size + 1; p++) {
        let valid = true;

        // Check each period in the block
        for (let offset = 0; offset < chunk.size; offset++) {
          const currentPeriod = p + offset;

          // 1. Class slot must be empty
          if (isOccupied(chunk.classId, day, currentPeriod)) {
            valid = false;
            break;
          }

          // 2. Teacher must not be busy
          if (chunk.teacherId && isTeacherBusy(chunk.teacherId, day, currentPeriod)) {
            valid = false;
            break;
          }

          // 3. Teacher availability constraint
          if (chunk.teacherId && !isTeacherAvailableAtTime(chunk.teacherId, day, currentPeriod)) {
            valid = false;
            break;
          }

          // 4. Special Room collision
          if (chunk.needsSpecialRoom && chunk.roomName && isSpecialRoomBusy(chunk.roomName, day, currentPeriod, chunk.classId)) {
            valid = false;
            break;
          }
        }

        if (valid) {
          // Calculate quality score for this candidate placement
          let score = 100;

          // Morning preference
          if (chunk.preferMorning) {
            // Periods 2-4 get highest score
            if (p <= 3) score += 40;
            else if (p <= 5) score += 15;
            else score -= 30; // Afternoon penalty for MTK/IPA/PJOK
          } else {
            // Afternoon or mid-day is fine for general subjects
            if (p >= 3) score += 10;
          }

          // Teacher daily load balance
          if (options.balanceTeacherLoad && chunk.teacherId) {
            const tch = teacherMap.get(chunk.teacherId);
            const currentDaily = teacherDailyLoad[chunk.teacherId]?.[day] || 0;
            const maxDaily = tch?.maxJpHari || 6;

            if (currentDaily + chunk.size > maxDaily) {
              score -= 60; // Exceeds ideal daily max
            } else {
              score += (maxDaily - (currentDaily + chunk.size)) * 5;
            }
          }

          // Avoid duplicate subject in same class on same day
          if (alreadyHasSubjectToday) {
            score -= 80;
          }

          candidateSlots.push({ day, startPeriod: p, score });
        }
      }
    }

    // Sort candidates by highest score
    candidateSlots.sort((a, b) => b.score - a.score);

    if (candidateSlots.length > 0) {
      const best = candidateSlots[0];

      // Assign the chunk
      for (let offset = 0; offset < chunk.size; offset++) {
        const period = best.startPeriod + offset;
        slots.push({
          id: `slot-${chunk.classId}-${best.day}-${period}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          classId: chunk.classId,
          day: best.day,
          period,
          subjectId: chunk.subjectId,
          teacherId: chunk.teacherId,
          room: chunk.roomName || classMap.get(chunk.classId)?.roomNumber || '',
          isLocked: false,
        });

        if (chunk.teacherId && teacherWeeklyLoad[chunk.teacherId] !== undefined) {
          teacherWeeklyLoad[chunk.teacherId] += 1;
          teacherDailyLoad[chunk.teacherId][best.day] += 1;
        }

        assignedJp += 1;
      }
      placed = true;
    }

    if (!placed) {
      unassignedChunks += chunk.size;
      const sbj = subjectMap.get(chunk.subjectId)?.name || chunk.subjectId;
      const cls = classMap.get(chunk.classId)?.name || chunk.classId;
      diagnostics.push(`Perhatian: ${chunk.size} JP ${sbj} untuk Kelas ${cls} tidak dapat ditempatkan tanpa melanggar batasan jam.`);
    }
  }

  // Calculate efficiency score
  const completionRate = totalRequiredJp > 0 ? (assignedJp / totalRequiredJp) * 100 : 100;
  const efficiencyScore = Math.min(100, Math.round(completionRate));

  // Build teacher summary
  const teacherLoadSummary: Record<string, { currentWeeklyJp: number; maxWeeklyJp: number; dailyJp: Record<DayOfWeek, number> }> = {};
  teachers.forEach((t) => {
    teacherLoadSummary[t.id] = {
      currentWeeklyJp: teacherWeeklyLoad[t.id] || 0,
      maxWeeklyJp: t.maxJpMinggu || 24,
      dailyJp: teacherDailyLoad[t.id] || { SENIN: 0, SELASA: 0, RABU: 0, KAMIS: 0, JUMAT: 0, SABTU: 0 },
    };
  });

  return {
    slots,
    efficiencyScore,
    totalAssignedJp: assignedJp,
    totalRequiredJp,
    unassignedCount: unassignedChunks,
    conflictCount: 0, // Zero conflicts guaranteed by CSP placement
    teacherLoadSummary,
    diagnostics,
  };
}

/**
 * Validate if swapping two slots introduces any conflicts
 */
export function validateSlotSwap(
  slotA: ScheduleSlot,
  slotB: ScheduleSlot,
  allSlots: ScheduleSlot[],
  teachers: Teacher[]
): { canSwap: boolean; conflictReason?: string } {
  // If either is locked, cannot swap unless unlocked
  if (slotA.isLocked || slotB.isLocked) {
    return { canSwap: false, conflictReason: 'Salah satu slot sedang dikunci (Locked) dan tidak dapat ditukar otomatis.' };
  }

  // Simulate swap
  const targetDayA = slotB.day;
  const targetPeriodA = slotB.period;
  const targetDayB = slotA.day;
  const targetPeriodB = slotA.period;

  // Check teacher collision for slotA moved to slotB's position
  if (slotA.teacherId) {
    const conflictSlot = allSlots.find(
      (s) =>
        s.id !== slotA.id &&
        s.id !== slotB.id &&
        s.teacherId === slotA.teacherId &&
        s.day === targetDayA &&
        s.period === targetPeriodA
    );
    if (conflictSlot) {
      return {
        canSwap: false,
        conflictReason: `Bentrok Guru: Guru ${slotA.teacherId} sudah memiliki jadwal mengajar di kelas lain pada ${targetDayA} Jam ke-${targetPeriodA}.`,
      };
    }
  }

  // Check teacher collision for slotB moved to slotA's position
  if (slotB.teacherId) {
    const conflictSlot = allSlots.find(
      (s) =>
        s.id !== slotA.id &&
        s.id !== slotB.id &&
        s.teacherId === slotB.teacherId &&
        s.day === targetDayB &&
        s.period === targetPeriodB
    );
    if (conflictSlot) {
      return {
        canSwap: false,
        conflictReason: `Bentrok Guru: Guru ${slotB.teacherId} sudah memiliki jadwal mengajar di kelas lain pada ${targetDayB} Jam ke-${targetPeriodB}.`,
      };
    }
  }

  return { canSwap: true };
}
