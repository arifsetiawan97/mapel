import React, { useState, useRef } from 'react';
import {
  Printer,
  Download,
  Calendar,
  FileSpreadsheet,
  FileText,
  School,
  Users,
  CheckCircle2,
  Share2,
  ChevronDown,
  Layers,
  Sparkles,
  Info,
  Loader2,
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';
import {
  ScheduleSlot,
  ClassRoom,
  Teacher,
  Subject,
  ScheduleTimeConfig,
  SchoolIdentityConfig,
  DayOfWeek,
  DAYS_LIST,
  DAY_LABELS,
} from '../types';
import { getPeriodTimeString, getBreakAfterPeriod } from '../utils/timeCalculators';
import { generateIcsCalendar, downloadFile } from '../services/icsExport';
import { exportScheduleToCsv } from '../services/excelCsvExport';
import { SPECIAL_SUBJECTS } from '../data/defaultData';

interface PrintAndExportPageProps {
  slots: ScheduleSlot[];
  classes: ClassRoom[];
  teachers: Teacher[];
  subjects: Subject[];
  timeConfig: ScheduleTimeConfig;
  schoolIdentity: SchoolIdentityConfig;
  onOpenGenerator: () => void;
}

export type PrintDocType = 'PER_KELAS' | 'PER_GURU' | 'MASTER' | 'REKAP_BEBAN_GURU';

export const PrintAndExportPage: React.FC<PrintAndExportPageProps> = ({
  slots,
  classes,
  teachers,
  subjects,
  timeConfig,
  schoolIdentity,
  onOpenGenerator,
}) => {
  const [docType, setDocType] = useState<PrintDocType>('PER_KELAS');
  const [masterPrintLayout, setMasterPrintLayout] = useState<'VERTICAL_DAYS_HORIZONTAL_CLASSES' | 'HORIZONTAL_DAYS_VERTICAL_CLASSES'>('VERTICAL_DAYS_HORIZONTAL_CLASSES');
  const [classPrintLayout, setClassPrintLayout] = useState<'VERTICAL_DAYS_HORIZONTAL_PERIODS' | 'HORIZONTAL_DAYS_VERTICAL_PERIODS'>('VERTICAL_DAYS_HORIZONTAL_PERIODS');
  const [teacherPrintLayout, setTeacherPrintLayout] = useState<'VERTICAL_DAYS_HORIZONTAL_PERIODS' | 'HORIZONTAL_DAYS_VERTICAL_PERIODS'>('VERTICAL_DAYS_HORIZONTAL_PERIODS');
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || '');
  const [exportedNotice, setExportedNotice] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const printDocRef = useRef<HTMLDivElement>(null);

  // Maps
  const classMap = new Map<string, ClassRoom>(classes.map((c) => [c.id, c]));
  const teacherMap = new Map<string, Teacher>(teachers.map((t) => [t.id, t]));
  const subjectMap = new Map<string, Subject>(subjects.map((s) => [s.id, s]));

  const specialMap = new Map<string, Subject>([
    [SPECIAL_SUBJECTS.UPACARA.id, SPECIAL_SUBJECTS.UPACARA],
    [SPECIAL_SUBJECTS.YASINAN.id, SPECIAL_SUBJECTS.YASINAN],
    [SPECIAL_SUBJECTS.SENAM.id, SPECIAL_SUBJECTS.SENAM],
  ]);

  const activeDays = timeConfig.schoolDaysCount === 5 ? DAYS_LIST.slice(0, 5) : DAYS_LIST;

  const currentClass = classes.find((c) => c.id === selectedClassId) || classes[0];
  const currentTeacher = teachers.find((t) => t.id === selectedTeacherId) || teachers[0];

  // Print Browser Trigger
  const handlePrintDocument = () => {
    window.print();
  };

  // Direct PDF Download Generation
  const handleDownloadPdf = async () => {
    if (!printDocRef.current || isGeneratingPdf) return;
    setIsGeneratingPdf(true);

    try {
      const docElement = printDocRef.current;
      const canvas = await html2canvas(docElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const isLandscape = docType === 'MASTER' || docType === 'REKAP_BEBAN_GURU';
      const pdf = new jsPDF({
        orientation: isLandscape ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const imgWidth = pageWidth - margin * 2;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      if (imgHeight <= pageHeight - margin * 2) {
        pdf.addImage(imgData, 'JPEG', margin, margin, imgWidth, imgHeight);
      } else {
        let heightLeft = imgHeight;
        let position = margin;

        pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
        heightLeft -= pageHeight - margin * 2;

        while (heightLeft > 0) {
          position = heightLeft - imgHeight + margin;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }
      }

      const cleanTitle =
        docType === 'PER_KELAS'
          ? `Jadwal_Kelas_${currentClass?.name || 'SMP'}`
          : docType === 'PER_GURU'
          ? `Jadwal_Guru_${currentTeacher?.code || 'Guru'}`
          : docType === 'MASTER'
          ? `Master_Jadwal_SMP`
          : `Rekap_Beban_Guru`;

      const safeYear = (schoolIdentity.tahunAjaran || '2024-2025').replace(/[\/\\]/g, '-');
      pdf.save(`${cleanTitle}_${safeYear}.pdf`);
      setExportedNotice('Dokumen PDF berhasil di-generate dan diunduh ke perangkat Anda!');
      setTimeout(() => setExportedNotice(null), 4500);
    } catch (err) {
      console.error('Error generating PDF:', err);
      setExportedNotice('Gagal generate PDF langsung. Silakan gunakan tombol "Cetak Langsung" lalu pilih "Simpan sebagai PDF".');
      setTimeout(() => setExportedNotice(null), 6000);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Export iCal .ics
  const handleExportIcs = () => {
    const calendarTitle =
      docType === 'PER_KELAS'
        ? `Jadwal Pelajaran Kelas ${currentClass?.name || 'SMP'}`
        : docType === 'PER_GURU'
        ? `Jadwal Mengajar ${currentTeacher?.name || 'Guru'}`
        : 'Jadwal Pelajaran Lengkap SMP';

    const slotsToExport =
      docType === 'PER_KELAS'
        ? slots.filter((s) => s.classId === currentClass?.id)
        : docType === 'PER_GURU'
        ? slots.filter((s) => s.teacherId === currentTeacher?.id)
        : slots;

    const icsContent = generateIcsCalendar(slotsToExport, classes, teachers, subjects, timeConfig, calendarTitle);
    const fileName = `Jadwal_SMP_${docType.toLowerCase()}_${Date.now()}.ics`;

    downloadFile(icsContent, fileName, 'text/calendar;charset=utf-8;');
    setExportedNotice(`Berhasil mengekspor kalender iCalendar (.ics)! Siap disinkronkan dengan Google Calendar.`);
    setTimeout(() => setExportedNotice(null), 4000);
  };

  // Export CSV
  const handleExportCsv = () => {
    const mode = docType === 'PER_GURU' ? 'PER_GURU' : docType === 'PER_KELAS' ? 'PER_KELAS' : 'MASTER';
    exportScheduleToCsv(slots, classes, teachers, subjects, timeConfig, mode);
    setExportedNotice(`Berhasil mengekspor format Spreadsheet CSV untuk Excel!`);
    setTimeout(() => setExportedNotice(null), 4000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Top Banner & Export Actions (No Print) */}
      <div className="no-print bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Printer className="w-6 h-6 text-indigo-600" />
              Halaman Cetak Dokumen & Download PDF Resmi
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Pratinjau dokumen cetak berstandar dinas dengan Kop Surat, lembar pengesahan tanda tangan & stempel, unduh PDF langsung, dan ekspor ke format iCal / Excel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-download-pdf"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs shadow-md shadow-rose-200 transition-all cursor-pointer"
            >
              {isGeneratingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{isGeneratingPdf ? 'Memproses PDF...' : 'Download PDF (A4)'}</span>
            </button>

            <button
              id="btn-print-doc-now"
              onClick={handlePrintDocument}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-indigo-200 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Langsung</span>
            </button>

            <button
              id="btn-export-ical"
              onClick={handleExportIcs}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>Ekspor iCal (.ics)</span>
            </button>

            <button
              id="btn-export-csv"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-700 hover:bg-slate-800 text-white rounded-xl font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Ekspor Excel/CSV</span>
            </button>
          </div>
        </div>

        {/* Export notification alert */}
        {exportedNotice && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{exportedNotice}</span>
          </div>
        )}

        {/* Document Type Selector Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setDocType('PER_KELAS')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                docType === 'PER_KELAS' ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Jadwal Per Kelas
            </button>
            <button
              onClick={() => setDocType('PER_GURU')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                docType === 'PER_GURU' ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Jadwal Per Guru
            </button>
            <button
              onClick={() => setDocType('MASTER')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                docType === 'MASTER' ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Master Jadwal Seluruh Sekolah
            </button>
            <button
              onClick={() => setDocType('REKAP_BEBAN_GURU')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                docType === 'REKAP_BEBAN_GURU' ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rekap Beban Mengajar Guru
            </button>
          </div>

          {/* Sub Selector according to Doc Type */}
          {docType === 'PER_KELAS' && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-semibold">Pilih Kelas:</span>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-bold text-slate-800"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      Kelas {c.name} (Tingkat {c.grade})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-semibold">Format:</span>
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setClassPrintLayout('VERTICAL_DAYS_HORIZONTAL_PERIODS')}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                      classPrintLayout === 'VERTICAL_DAYS_HORIZONTAL_PERIODS'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Hari Vertikal, Jam Horizontal
                  </button>
                  <button
                    type="button"
                    onClick={() => setClassPrintLayout('HORIZONTAL_DAYS_VERTICAL_PERIODS')}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                      classPrintLayout === 'HORIZONTAL_DAYS_VERTICAL_PERIODS'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Jam Vertikal, Hari Horizontal
                  </button>
                </div>
              </div>
            </div>
          )}

          {docType === 'PER_GURU' && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-semibold">Pilih Guru:</span>
                <select
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-bold text-slate-800 max-w-xs"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-semibold">Format:</span>
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setTeacherPrintLayout('VERTICAL_DAYS_HORIZONTAL_PERIODS')}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                      teacherPrintLayout === 'VERTICAL_DAYS_HORIZONTAL_PERIODS'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Hari Vertikal, Jam Horizontal
                  </button>
                  <button
                    type="button"
                    onClick={() => setTeacherPrintLayout('HORIZONTAL_DAYS_VERTICAL_PERIODS')}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                      teacherPrintLayout === 'HORIZONTAL_DAYS_VERTICAL_PERIODS'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Jam Vertikal, Hari Horizontal
                  </button>
                </div>
              </div>
            </div>
          )}

          {docType === 'MASTER' && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-semibold">Format Cetak:</span>
              <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setMasterPrintLayout('VERTICAL_DAYS_HORIZONTAL_CLASSES')}
                  className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                    masterPrintLayout === 'VERTICAL_DAYS_HORIZONTAL_CLASSES'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Hari Vertikal, Kelas Horizontal (Dinas)
                </button>
                <button
                  type="button"
                  onClick={() => setMasterPrintLayout('HORIZONTAL_DAYS_VERTICAL_CLASSES')}
                  className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                    masterPrintLayout === 'HORIZONTAL_DAYS_VERTICAL_CLASSES'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Kelas Vertikal, Hari Horizontal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* DOCUMENT PREVIEW CONTAINER (Designed for A4 Printing & Direct PDF generation) */}
      <div
        id="printable-document"
        ref={printDocRef}
        className="bg-white rounded-2xl border border-slate-300 p-6 sm:p-10 shadow-lg text-black print:p-0 print:border-none print:shadow-none"
      >
        {/* KOP SURAT RESMI */}
        <div className="border-b-2 border-black pb-3 mb-6 text-center">
          <div className="flex items-center justify-between gap-4">
            {/* Logo Pemda / Logo Kiri */}
            <div className="w-16 h-16 shrink-0 flex items-center justify-center border border-slate-300 rounded-lg p-1 bg-slate-50">
              <img
                src={schoolIdentity.logoLeftUrl}
                alt="Logo Pemda"
                className="max-h-full max-w-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Middle Identity Text */}
            <div className="flex-1 text-center">
              <p className="text-xs sm:text-sm font-bold text-black uppercase whitespace-pre-line tracking-wider leading-tight font-sans">
                {schoolIdentity.dinasPemerintah}
              </p>
              <h1 className="text-lg sm:text-xl font-black text-black tracking-wide my-1 uppercase font-sans">
                {schoolIdentity.namaSekolah}
              </h1>
              <p className="text-[11px] text-black font-medium">
                NPSN: {schoolIdentity.npsn} | NSS: {schoolIdentity.nss} | Akreditasi: {schoolIdentity.akreditasi}
              </p>
              <p className="text-[10px] text-slate-800">
                {schoolIdentity.alamat}, {schoolIdentity.kelurahanKecamatan}, {schoolIdentity.kabupatenKota}{' '}
                {schoolIdentity.provinsi} Kode Pos {schoolIdentity.kodePos}
              </p>
              <p className="text-[9px] text-slate-700">
                Telepon: {schoolIdentity.telepon} • Email: {schoolIdentity.email} • Web: {schoolIdentity.website}
              </p>
            </div>

            {/* Logo SMP / Logo Kanan */}
            <div className="w-16 h-16 shrink-0 flex items-center justify-center border border-slate-300 rounded-lg p-1 bg-slate-50">
              <img
                src={schoolIdentity.logoRightUrl}
                alt="Logo SMP"
                className="max-h-full max-w-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>

        {/* DOCUMENT BODY 1: JADWAL PER KELAS */}
        {docType === 'PER_KELAS' && (
          <div className="space-y-4">
            {/* Title Document */}
            <div className="text-center mb-4">
              <h2 className="text-base sm:text-lg font-black uppercase text-black underline tracking-wide">
                JADWAL PELAJARAN KELAS {currentClass?.name}
              </h2>
              <p className="text-xs text-black font-semibold mt-0.5">
                TAHUN AJARAN {schoolIdentity.tahunAjaran} - SEMESTER {schoolIdentity.semester.toUpperCase()}
              </p>
            </div>

            {/* Class Metadata */}
            <div className="flex justify-between items-center text-xs font-semibold mb-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              <div>
                <span>Rombel / Tingkat: </span>
                <strong className="text-black">
                  Kelas {currentClass?.name} (Jenjang SMP Kelas {currentClass?.grade})
                </strong>
              </div>
              <div>
                <span>Wali Kelas: </span>
                <strong className="text-black">
                  {teacherMap.get(currentClass?.homeroomTeacherId || '')?.name || '-'}
                </strong>
              </div>
              <div>
                <span>Ruang Kelas: </span>
                <strong className="text-black">{currentClass?.roomNumber || '-'}</strong>
              </div>
            </div>

            {/* Timetable Table */}
            <div className="overflow-x-auto">
              {classPrintLayout === 'VERTICAL_DAYS_HORIZONTAL_PERIODS' ? (
                /* FORMAT HARI VERTIKAL (SENIN-SABTU SEBAGAI BARIS), JAM HORIZONTAL (JP 1..8) */
                <table className="w-full text-xs text-left border-collapse border border-black">
                  <thead>
                    <tr className="bg-slate-100 text-black border-b border-black text-center font-bold">
                      <th className="p-2 border border-black w-24">HARI</th>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => (
                        <th key={period} className="p-2 border border-black min-w-[105px]">
                          <div>JP {period}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeDays.map((day) => {
                      const maxP = timeConfig?.periodsPerDay?.[day] || 8;
                      return (
                        <tr key={day} className="border-b border-black">
                          <td className="p-2.5 border border-black font-extrabold text-center bg-slate-50 text-black uppercase tracking-wider">
                            {DAY_LABELS[day]}
                          </td>
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => {
                            if (period > maxP) {
                              return (
                                <td key={period} className="p-2 border border-black bg-slate-100 text-center text-slate-400">
                                  -
                                </td>
                              );
                            }

                            const periodTime = getPeriodTimeString(day, period, timeConfig);
                            const slot = slots.find(
                              (s) => s.classId === currentClass?.id && s.day === day && s.period === period
                            );
                            const sbj = slot ? subjectMap.get(slot.subjectId) : null;
                            const tch = slot ? teacherMap.get(slot.teacherId) : null;
                            const special = slot ? specialMap.get(slot.subjectId) : null;

                            return (
                              <td key={period} className="p-2 border border-black text-center align-middle">
                                {slot ? (
                                  <div>
                                    <span className="font-bold block leading-tight text-black text-xs">
                                      {slot.customLabel || special?.name || sbj?.name}
                                    </span>
                                    {tch && (
                                      <span className="text-[10px] text-slate-800 block mt-0.5 font-medium">
                                        ({tch.name})
                                      </span>
                                    )}
                                    <span className="text-[9px] text-slate-500 block font-mono">
                                      {periodTime.start}-{periodTime.end}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-slate-300 italic text-[11px]">-</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                /* FORMAT JAM VERTIKAL, HARI HORIZONTAL */
                <table className="w-full text-xs text-left border-collapse border border-black">
                  <thead>
                    <tr className="bg-slate-100 text-black border-b border-black text-center font-bold">
                      <th className="p-2 border border-black w-28">Jam Ke / Pukul</th>
                      {activeDays.map((day) => (
                        <th key={day} className="p-2 border border-black min-w-[130px]">
                          {DAY_LABELS[day].toUpperCase()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => {
                      const breakInfo = getBreakAfterPeriod('SENIN', period, timeConfig);
                      const periodTime = getPeriodTimeString('SENIN', period, timeConfig);

                      return (
                        <React.Fragment key={period}>
                          <tr className="border-b border-black">
                            <td className="p-2 border border-black text-center font-bold bg-slate-50/50">
                              <span className="block font-bold">Ke-{period}</span>
                              <span className="text-[10px] font-mono text-slate-800 font-semibold block">
                                {periodTime.start} - {periodTime.end}
                              </span>
                            </td>

                            {activeDays.map((day) => {
                              const maxP = timeConfig?.periodsPerDay?.[day] || 8;
                              if (period > maxP) {
                                return (
                                  <td key={day} className="p-2 border border-black bg-slate-100 text-center text-slate-400">
                                    -
                                  </td>
                                );
                              }

                              const slot = slots.find(
                                (s) => s.classId === currentClass?.id && s.day === day && s.period === period
                              );

                              const sbj = slot ? subjectMap.get(slot.subjectId) : null;
                              const tch = slot ? teacherMap.get(slot.teacherId) : null;
                              const special = slot ? specialMap.get(slot.subjectId) : null;

                              return (
                                <td key={day} className="p-2 border border-black text-center align-middle">
                                  {slot ? (
                                    <div>
                                      <span className="font-bold block leading-tight text-black">
                                        {slot.customLabel || special?.name || sbj?.name}
                                      </span>
                                      {tch && (
                                        <span className="text-[10px] text-slate-800 block mt-0.5 font-medium">
                                          ({tch.name})
                                        </span>
                                      )}
                                      {slot.room && (
                                        <span className="text-[9px] text-slate-600 block">{slot.room}</span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px]">-</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>

                          {/* Break time row in printed class document */}
                          {breakInfo && (
                            <tr className="bg-amber-100/70 border-b border-black text-center">
                              <td className="p-1.5 border border-black font-extrabold text-[10px] uppercase text-amber-900 bg-amber-200/50">
                                ISTIRAHAT
                              </td>
                              <td
                                colSpan={activeDays.length}
                                className="p-1.5 border border-black font-extrabold text-xs text-amber-950"
                              >
                                ☕ {breakInfo.title} ({breakInfo.startTime} - {breakInfo.endTime}) • {breakInfo.durationMinutes} Menit
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* DOCUMENT BODY 2: JADWAL PER GURU */}
        {docType === 'PER_GURU' && (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h2 className="text-base sm:text-lg font-black uppercase text-black underline tracking-wide">
                KARTU JADWAL MENGAJAR GURU
              </h2>
              <p className="text-xs text-black font-semibold mt-0.5">
                TAHUN AJARAN {schoolIdentity.tahunAjaran} - SEMESTER {schoolIdentity.semester.toUpperCase()}
              </p>
            </div>

            <div className="flex justify-between items-center text-xs font-semibold mb-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              <div>
                <span>Nama Guru: </span>
                <strong className="text-black">{currentTeacher?.name}</strong>
              </div>
              <div>
                <span>NIP: </span>
                <strong className="text-black">{currentTeacher?.nip || '-'}</strong>
              </div>
              <div>
                <span>Kode: </span>
                <strong className="text-black">{currentTeacher?.code}</strong>
              </div>
              <div>
                <span>Total Beban: </span>
                <strong className="text-black">
                  {slots.filter((s) => s.teacherId === currentTeacher?.id).length} JP / Minggu
                </strong>
              </div>
            </div>

            <div className="overflow-x-auto">
              {teacherPrintLayout === 'VERTICAL_DAYS_HORIZONTAL_PERIODS' ? (
                /* FORMAT HARI VERTIKAL (SENIN-SABTU SEBAGAI BARIS), JAM HORIZONTAL (JP 1..8) */
                <table className="w-full text-xs text-left border-collapse border border-black">
                  <thead>
                    <tr className="bg-slate-100 text-black border-b border-black text-center font-bold">
                      <th className="p-2 border border-black w-24">HARI</th>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => (
                        <th key={period} className="p-2 border border-black min-w-[105px]">
                          <div>JP {period}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeDays.map((day) => {
                      const maxP = timeConfig?.periodsPerDay?.[day] || 8;
                      return (
                        <tr key={day} className="border-b border-black">
                          <td className="p-2.5 border border-black font-extrabold text-center bg-slate-50 text-black uppercase tracking-wider">
                            {DAY_LABELS[day]}
                          </td>
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => {
                            if (period > maxP) {
                              return (
                                <td key={period} className="p-2 border border-black bg-slate-100 text-center text-slate-400">
                                  -
                                </td>
                              );
                            }

                            const periodTime = getPeriodTimeString(day, period, timeConfig);
                            const slot = slots.find(
                              (s) => s.teacherId === currentTeacher?.id && s.day === day && s.period === period
                            );
                            const sbj = slot ? subjectMap.get(slot.subjectId) : null;
                            const cls = slot ? classMap.get(slot.classId) : null;

                            return (
                              <td key={period} className="p-2 border border-black text-center align-middle">
                                {slot ? (
                                  <div>
                                    <span className="font-extrabold block text-indigo-950 text-xs">
                                      Kelas {cls?.name}
                                    </span>
                                    <span className="font-medium text-[11px] text-black block">
                                      {sbj?.name}
                                    </span>
                                    <span className="text-[9px] text-slate-500 block font-mono">
                                      {periodTime.start}-{periodTime.end}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-slate-300 italic text-[11px]">-</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                /* FORMAT JAM VERTIKAL, HARI HORIZONTAL */
                <table className="w-full text-xs text-left border-collapse border border-black">
                  <thead>
                    <tr className="bg-slate-100 text-black border-b border-black text-center font-bold">
                      <th className="p-2 border border-black w-28">Jam Ke / Pukul</th>
                      {activeDays.map((day) => (
                        <th key={day} className="p-2 border border-black min-w-[130px]">
                          {DAY_LABELS[day].toUpperCase()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => {
                      const breakInfo = getBreakAfterPeriod('SENIN', period, timeConfig);
                      const periodTime = getPeriodTimeString('SENIN', period, timeConfig);

                      return (
                        <React.Fragment key={period}>
                          <tr className="border-b border-black">
                            <td className="p-2 border border-black text-center font-bold bg-slate-50/50">
                              <span className="block font-bold">Ke-{period}</span>
                              <span className="text-[10px] font-mono text-slate-800 font-semibold block">
                                {periodTime.start} - {periodTime.end}
                              </span>
                            </td>

                            {activeDays.map((day) => {
                              const maxP = timeConfig?.periodsPerDay?.[day] || 8;
                              if (period > maxP) {
                                return (
                                  <td key={day} className="p-2 border border-black bg-slate-100 text-center text-slate-400">
                                    -
                                  </td>
                                );
                              }

                              const slot = slots.find(
                                (s) => s.teacherId === currentTeacher?.id && s.day === day && s.period === period
                              );

                              const sbj = slot ? subjectMap.get(slot.subjectId) : null;
                              const cls = slot ? classMap.get(slot.classId) : null;

                              return (
                                <td key={day} className="p-2 border border-black text-center align-middle">
                                  {slot ? (
                                    <div>
                                      <span className="font-extrabold block text-indigo-950">
                                        Kelas {cls?.name}
                                      </span>
                                      <span className="font-medium text-[11px] text-black block">
                                        {sbj?.name}
                                      </span>
                                      <span className="text-[9px] text-slate-600 block">{slot.room || cls?.roomNumber}</span>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px]">-</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>

                          {/* Break time row in printed teacher document */}
                          {breakInfo && (
                            <tr className="bg-amber-100/70 border-b border-black text-center">
                              <td className="p-1.5 border border-black font-extrabold text-[10px] uppercase text-amber-900 bg-amber-200/50">
                                ISTIRAHAT
                              </td>
                              <td
                                colSpan={activeDays.length}
                                className="p-1.5 border border-black font-extrabold text-xs text-amber-950"
                              >
                                ☕ {breakInfo.title} ({breakInfo.startTime} - {breakInfo.endTime}) • {breakInfo.durationMinutes} Menit
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* DOCUMENT BODY 3: MASTER JADWAL */}
        {docType === 'MASTER' && (
          <div className="space-y-6">
            <div className="text-center mb-4">
              <h2 className="text-base sm:text-lg font-black uppercase text-black underline tracking-wide">
                MASTER JADWAL PELAJARAN KESELURUHAN SEKOLAH
              </h2>
              <p className="text-xs text-black font-semibold mt-0.5">
                TAHUN AJARAN {schoolIdentity.tahunAjaran} - SEMESTER {schoolIdentity.semester.toUpperCase()}
              </p>
            </div>

            {/* FORMAT 1: HARI VERTIKAL & KELAS HORIZONTAL (STANDAR DINAS & PRINT ELEGAN) */}
            {masterPrintLayout === 'VERTICAL_DAYS_HORIZONTAL_CLASSES' && (
              <div className="space-y-6">
                {activeDays.map((day) => {
                  const maxPeriodsForDay = timeConfig?.periodsPerDay?.[day] || 8;
                  const dayPeriods = Array.from({ length: maxPeriodsForDay }, (_, i) => i + 1);

                  return (
                    <div key={day} className="space-y-1.5 break-inside-avoid">
                      <div className="bg-slate-800 text-white px-3 py-1 text-xs font-black uppercase flex items-center justify-between border border-black">
                        <span>HARI {DAY_LABELS[day]}</span>
                        <span className="text-[10px] text-slate-200">
                          {maxPeriodsForDay} Jam Pelajaran
                          {day === 'SENIN' ? ' • Istirahat 1: 10.50 - 11.10' : ''}
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-[10.5px] text-left border-collapse border border-black">
                          <thead>
                            <tr className="bg-slate-100 text-black border-b border-black text-center font-bold">
                              <th className="p-1 border border-black w-24">Jam & Waktu</th>
                              {classes.map((cls) => (
                                <th key={cls.id} className="p-1 border border-black text-center min-w-[100px]">
                                  <span className="block font-black text-xs">Kelas {cls.name}</span>
                                  <span className="text-[8.5px] text-slate-600 block">{cls.roomNumber}</span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {dayPeriods.map((period) => {
                              const breakInfo = getBreakAfterPeriod(day, period, timeConfig);
                              const periodTime = getPeriodTimeString(day, period, timeConfig);

                              return (
                                <React.Fragment key={`${day}-${period}`}>
                                  <tr className="border-b border-black">
                                    <td className="p-1 border border-black text-center font-bold bg-slate-50/50">
                                      <span className="block">Ke-{period}</span>
                                      <span className="text-[8.5px] font-mono block text-slate-800">
                                        {periodTime.start} - {periodTime.end}
                                      </span>
                                    </td>

                                    {classes.map((cls) => {
                                      const slot = slots.find(
                                        (s) => s.classId === cls.id && s.day === day && s.period === period
                                      );
                                      const sbj = slot ? subjectMap.get(slot.subjectId) : null;
                                      const tch = slot ? teacherMap.get(slot.teacherId) : null;
                                      const special = slot ? specialMap.get(slot.subjectId) : null;

                                      return (
                                        <td key={cls.id} className="p-1 border border-black text-center align-middle">
                                          {slot ? (
                                            <div>
                                              <span className="font-bold block leading-tight">
                                                {slot.customLabel || special?.code || sbj?.code || sbj?.name}
                                              </span>
                                              {tch && (
                                                <span className="text-[9px] text-slate-700 font-mono block">
                                                  [{tch.code}] {tch.name.split(' ')[0]}
                                                </span>
                                              )}
                                            </div>
                                          ) : (
                                            <span className="text-slate-400">-</span>
                                          )}
                                        </td>
                                      );
                                    })}
                                  </tr>

                                  {/* Day specific break row */}
                                  {breakInfo && (
                                    <tr className="bg-amber-100/70 border-b border-black text-center">
                                      <td className="p-0.5 border border-black font-extrabold text-[8.5px] uppercase text-amber-900 bg-amber-200/50">
                                        ISTIRAHAT
                                      </td>
                                      <td
                                        colSpan={classes.length}
                                        className="p-0.5 border border-black font-extrabold text-[10px] text-amber-950"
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

            {/* FORMAT 2: KELAS VERTIKAL & HARI HORIZONTAL */}
            {masterPrintLayout === 'HORIZONTAL_DAYS_VERTICAL_CLASSES' && (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] text-left border-collapse border border-black">
                  <thead>
                    <tr className="bg-slate-100 text-black border-b border-black text-center font-bold">
                      <th className="p-1.5 border border-black w-14">Kelas</th>
                      <th className="p-1.5 border border-black w-24">Jam & Waktu</th>
                      {activeDays.map((day) => (
                        <th key={day} className="p-1.5 border border-black min-w-[120px]">
                          {DAY_LABELS[day].toUpperCase()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {classes.map((cls) => {
                      return (
                        <React.Fragment key={cls.id}>
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((period, pIdx) => {
                            const breakInfo = getBreakAfterPeriod('SENIN', period, timeConfig);
                            const periodTime = getPeriodTimeString('SENIN', period, timeConfig);

                            return (
                              <React.Fragment key={`${cls.id}-${period}`}>
                                <tr className="border-b border-black">
                                  {pIdx === 0 && (
                                    <td
                                      rowSpan={10}
                                      className="p-1 border border-black font-black text-center bg-slate-50 align-middle"
                                    >
                                      <span className="block font-black text-sm">{cls.name}</span>
                                      <span className="text-[9px] text-slate-600 block">{cls.roomNumber}</span>
                                    </td>
                                  )}

                                  <td className="p-1 border border-black text-center font-bold bg-slate-50/50">
                                    <span className="block">Ke-{period}</span>
                                    <span className="text-[8.5px] font-mono block text-slate-800">
                                      {periodTime.start}-{periodTime.end}
                                    </span>
                                  </td>

                                  {activeDays.map((day) => {
                                    const maxP = timeConfig?.periodsPerDay?.[day] || 8;
                                    if (period > maxP) {
                                      return (
                                        <td key={day} className="p-1 border border-black bg-slate-100 text-center text-slate-400 text-[10px]">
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
                                      <td key={day} className="p-1 border border-black text-center text-[10px]">
                                        {slot ? (
                                          <div>
                                            <span className="font-bold block leading-tight">
                                              {slot.customLabel || special?.code || sbj?.code || sbj?.name}
                                            </span>
                                            {tch && <span className="text-[9px] text-slate-700 font-mono">[{tch.code}]</span>}
                                          </div>
                                        ) : (
                                          <span className="text-slate-400">-</span>
                                        )}
                                      </td>
                                    );
                                  })}
                                </tr>

                                {/* Break row in Master Schedule print */}
                                {breakInfo && (
                                  <tr className="bg-amber-100/70 border-b border-black text-center">
                                    <td className="p-0.5 border border-black font-extrabold text-[8.5px] uppercase text-amber-900 bg-amber-200/50">
                                      ISTIRAHAT
                                    </td>
                                    <td
                                      colSpan={activeDays.length}
                                      className="p-0.5 border border-black font-bold text-[10px] text-amber-950"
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
        )}

        {/* DOCUMENT BODY 4: REKAP BEBAN MENGAJAR GURU */}
        {docType === 'REKAP_BEBAN_GURU' && (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h2 className="text-base sm:text-lg font-black uppercase text-black underline tracking-wide">
                REKAPITULASI PEMBAGIAN TUGAS MENGAJAR GURU (DISTRIBUSI JP)
              </h2>
              <p className="text-xs text-black font-semibold mt-0.5">
                TAHUN AJARAN {schoolIdentity.tahunAjaran} - SEMESTER {schoolIdentity.semester.toUpperCase()}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse border border-black">
                <thead>
                  <tr className="bg-slate-100 text-black border-b border-black text-center font-bold">
                    <th className="p-2 border border-black w-10">No</th>
                    <th className="p-2 border border-black text-left">Nama Guru & Gelar</th>
                    <th className="p-2 border border-black w-20">Kode</th>
                    <th className="p-2 border border-black">NIP / NUPTK</th>
                    <th className="p-2 border border-black w-24 text-center">Beban JP/Minggu</th>
                    <th className="p-2 border border-black w-28 text-center">Batas Maks JP</th>
                    <th className="p-2 border border-black text-center">Status Pemenuhan</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((tch, idx) => {
                    const activeJp = slots.filter((s) => s.teacherId === tch.id).length;
                    const maxJp = tch.maxJpMinggu || 24;

                    return (
                      <tr key={tch.id} className="border-b border-black">
                        <td className="p-2 border border-black text-center font-bold">{idx + 1}</td>
                        <td className="p-2 border border-black font-bold text-black">{tch.name}</td>
                        <td className="p-2 border border-black text-center font-mono font-bold">{tch.code}</td>
                        <td className="p-2 border border-black text-center font-mono">{tch.nip || tch.nuptk || '-'}</td>
                        <td className="p-2 border border-black text-center font-extrabold text-black">
                          {activeJp} JP
                        </td>
                        <td className="p-2 border border-black text-center font-medium text-slate-700">
                          {maxJp} JP
                        </td>
                        <td className="p-2 border border-black text-center font-semibold">
                          {activeJp >= 24 ? (
                            <span className="text-emerald-800 font-bold">Tercapai (≥24 JP)</span>
                          ) : (
                            <span className="text-amber-800 font-medium">Dalam Rentang ({activeJp} JP)</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* LEMBAR PENGESAHAN RESMI (TANDA TANGAN & STEMPEL) */}
        <div className="pt-8 text-xs font-sans text-black page-break-inside-avoid">
          <div className="text-right text-xs mb-4">
            <p>
              Ditetapkan di: <strong>{schoolIdentity.titimangsaKota}</strong>
            </p>
            <p>
              Pada tanggal: <strong>{schoolIdentity.titimangsaTanggal}</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-center pt-2">
            {/* Waka Kurikulum */}
            <div>
              <p className="text-slate-800">Mengetahui,</p>
              <p className="font-bold text-black">Wakil Kepala Sekolah Bid. Kurikulum</p>
              
              <div className="h-24 flex items-center justify-center relative my-1">
                {schoolIdentity.tampilkanTtd && schoolIdentity.ttdWakaUrl ? (
                  <img
                    src={schoolIdentity.ttdWakaUrl}
                    alt="TTD Waka Kurikulum"
                    className="max-h-20 object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-slate-300 italic text-[10px]">(Tanda Tangan)</div>
                )}
              </div>

              <p className="font-bold text-black underline text-sm">{schoolIdentity.wakaKurikulumNama}</p>
              <p className="text-slate-800 text-[11px]">NIP. {schoolIdentity.wakaKurikulumNip}</p>
            </div>

            {/* Kepala Sekolah & Stempel */}
            <div>
              <p className="text-slate-800">Mengetahui & Mengesahkan,</p>
              <p className="font-bold text-black">Kepala {schoolIdentity.namaSekolah}</p>
              
              <div className="h-24 flex items-center justify-center relative my-1">
                {/* Signature Image */}
                {schoolIdentity.tampilkanTtd && schoolIdentity.ttdKepsekUrl ? (
                  <img
                    src={schoolIdentity.ttdKepsekUrl}
                    alt="TTD Kepala Sekolah"
                    className="max-h-20 object-contain z-10"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-slate-300 italic text-[10px] z-10">(Tanda Tangan)</div>
                )}

                {/* Stempel overlay if enabled */}
                {schoolIdentity.tampilkanStempel && schoolIdentity.stempelUrl && (
                  <img
                    src={schoolIdentity.stempelUrl}
                    alt="Stempel Resmi Sekolah"
                    className="absolute max-h-20 opacity-80 -ml-12 pointer-events-none mix-blend-multiply z-20"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>

              <p className="font-bold text-black underline text-sm">{schoolIdentity.kepalaSekolahNama}</p>
              <p className="text-slate-800 text-[11px]">
                NIP. {schoolIdentity.kepalaSekolahNip}
              </p>
              <p className="text-slate-700 text-[10px]">{schoolIdentity.kepalaSekolahPangkat}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
