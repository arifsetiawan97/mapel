export type DayOfWeek = 'SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT' | 'SABTU';

export const DAYS_LIST: DayOfWeek[] = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];

export const DAY_LABELS: Record<DayOfWeek, string> = {
  SENIN: 'Senin',
  SELASA: 'Selasa',
  RABU: 'Rabu',
  KAMIS: 'Kamis',
  JUMAT: 'Jumat',
  SABTU: 'Sabtu',
};

export type SubjectCategory = 'UMUM' | 'AGAMA' | 'IPA_MAT' | 'BAHASA' | 'SENI_PRAKARYA' | 'PJOK' | 'INFORMATIKA' | 'MULOK_BK';

export interface Subject {
  id: string;
  name: string;
  code: string;
  color: string;
  category: SubjectCategory;
  preferMorning: boolean;
  defaultBlockJp: number; // e.g. 2 or 3 JP per meeting
  needsSpecialRoom: boolean;
  defaultRoom?: string;
}

export interface Teacher {
  id: string;
  name: string;
  nip: string;
  nuptk?: string;
  code: string;
  gender: 'L' | 'P';
  phone?: string;
  color: string;
  maxJpHari: number; // default 6 JP/hari
  maxJpMinggu: number; // default 24 JP/minggu
  unavailableSlots: Array<{
    day: DayOfWeek;
    period: number;
    reason: string;
  }>;
}

export interface ClassRoom {
  id: string;
  name: string; // "7A", "7B", "8A", "9A"
  grade: 7 | 8 | 9;
  academicYear: string;
  homeroomTeacherId: string;
  roomNumber: string;
}

export interface ClassSubjectAssignment {
  id: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  weeklyJp: number; // Total JP required per week, e.g., 4 JP
}

export interface ScheduleSlot {
  id: string;
  classId: string;
  day: DayOfWeek;
  period: number; // 1-indexed (1 to maxPeriods)
  subjectId: string; // Can be a regular subject ID or SPECIAL_ID
  teacherId: string;
  room?: string;
  isLocked: boolean; // Locked slots will not be moved by auto-generator
  customLabel?: string;
}

export interface SpecialActivityRule {
  enabled: boolean;
  period: number; // typically 1
  title: string;
  durationMinutes: number;
  customStartTime?: string;
}

export interface BreakTimeConfig {
  id?: string;
  day: DayOfWeek | 'ALL';
  afterPeriod: number; // e.g. after period 4
  durationMinutes: number; // e.g. 20 or 40 mins (Dhuhur)
  title: string;
  enabled?: boolean; // Aktif / Nonaktifkan jam istirahat
  useCustomTime?: boolean; // Pengecualian jam manual (misal 10.50 - 11.10)
  customStartTime?: string; // e.g. "10:50"
  customEndTime?: string; // e.g. "11:10"
}

export interface ScheduleTimeConfig {
  schoolDaysCount: 5 | 6; // 6-Day School default, or 5-Day School
  defaultJpDurationMinutes: number; // Default 40 minutes for SMP (Customizable)
  dailyStartTime: string; // e.g. "07:00"
  periodsPerDay: Record<DayOfWeek, number>; // e.g. { SENIN: 8, SELASA: 8, RABU: 8, KAMIS: 8, JUMAT: 5, SABTU: 6 }
  specialActivities: {
    seninUpacara: SpecialActivityRule;
    jumatYasinan: SpecialActivityRule;
    sabtuSenam: SpecialActivityRule;
  };
  breakTimes: BreakTimeConfig[];
  customDismissalTimes: Record<DayOfWeek, string>; // Special manual dismissal time adjustments
}

export interface SchoolIdentityConfig {
  dinasPemerintah: string;
  namaSekolah: string;
  npsn: string;
  nss: string;
  akreditasi: string;
  alamat: string;
  kelurahanKecamatan: string;
  kabupatenKota: string;
  provinsi: string;
  kodePos: string;
  telepon: string;
  email: string;
  website: string;
  logoLeftUrl: string;
  logoRightUrl: string;
  tahunAjaran: string;
  semester: 'Ganjil' | 'Genap';
  titimangsaKota: string;
  titimangsaTanggal: string;
  kepalaSekolahNama: string;
  kepalaSekolahNip: string;
  kepalaSekolahPangkat: string;
  wakaKurikulumNama: string;
  wakaKurikulumNip: string;
  tampilkanTtd: boolean;
  tampilkanStempel: boolean;
  stempelUrl?: string;
  ttdKepsekUrl?: string;
  ttdWakaUrl?: string;
}

export interface PeriodDetail {
  periodNumber: number;
  startTime: string;
  endTime: string;
  isBreak: boolean;
  isSpecial: boolean;
  specialType?: 'UPACARA' | 'YASINAN' | 'SENAM' | 'ISTIRAHAT';
  title: string;
  durationMinutes: number;
}

export type ViewMode = 'PER_KELAS' | 'PER_GURU' | 'MASTER_ALL';
export type TabType = 'MATRIKS' | 'GURU' | 'KELAS_MAPEL' | 'WAKTU_JP' | 'KOP_PENGESAHAN' | 'CETAK_DOKUMEN';
export type AppTab = TabType;
