import React, { useState, useRef } from 'react';
import {
  Users,
  UserPlus,
  Edit2,
  Trash2,
  CalendarX,
  CheckCircle2,
  AlertCircle,
  Clock,
  BookOpen,
  Filter,
  Search,
  Plus,
  X,
  Save,
  Download,
  Upload,
  FileSpreadsheet,
  FileText,
  CheckSquare,
  Square,
  AlertTriangle,
  LayoutGrid,
  Table as TableIcon,
  RotateCcw,
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import { Teacher, Subject, ScheduleSlot, DayOfWeek, DAYS_LIST, DAY_LABELS, ScheduleTimeConfig } from '../types';

interface TeacherManagementProps {
  teachers: Teacher[];
  subjects?: Subject[];
  slots: ScheduleSlot[];
  timeConfig: ScheduleTimeConfig;
  onUpdateTeachers: (updated: Teacher[]) => void;
}

export const TeacherManagement: React.FC<TeacherManagementProps> = ({
  teachers,
  subjects = [],
  slots,
  timeConfig,
  onUpdateTeachers,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [viewLayout, setViewLayout] = useState<'GRID' | 'TABLE'>('GRID');
  const [selectedTeacherForAvailability, setSelectedTeacherForAvailability] = useState<Teacher | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [isNewTeacherModalOpen, setIsNewTeacherModalOpen] = useState(false);

  // Bulk Selection & Delete State
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);
  const [confirmDeleteTeacher, setConfirmDeleteTeacher] = useState<Teacher | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  // Import / Export Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState('');
  const [importMode, setImportMode] = useState<'APPEND' | 'REPLACE'>('APPEND');
  const [parsedImportTeachers, setParsedImportTeachers] = useState<Teacher[]>([]);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Form State for New/Edit Teacher
  const [formData, setFormData] = useState<Partial<Teacher>>({
    name: '',
    nip: '',
    nuptk: '',
    code: '',
    gender: 'L',
    phone: '',
    color: '#3b82f6',
    maxJpHari: 6,
    maxJpMinggu: 24,
    unavailableSlots: [],
  });

  const activeDays = timeConfig?.schoolDaysCount === 5 ? DAYS_LIST.slice(0, 5) : DAYS_LIST;

  // Calculate active JP for each teacher from slots
  const getTeacherActiveJp = (teacherId: string) => {
    return slots.filter((s) => s.teacherId === teacherId).length;
  };

  // Auto-generate Code from Name (e.g., "Ahmad Dahlan" -> "AD")
  const handleNameChange = (name: string) => {
    let newCode = formData.code || '';
    if (!editingTeacher && (!formData.code || formData.code.trim() === '')) {
      const words = name
        .replace(/^(Drs\.|Dra\.|Dr\.|Prof\.|H\.|Hj\.|Ir\.|S\.Pd\.|M\.Pd\.|M\.Si\.|S\.Ag\.|S\.Kom\.|S\.T\.|S\.E\.|M\.M\.)\s*/gi, '')
        .trim()
        .split(/\s+/);
      if (words.length >= 2) {
        newCode = (words[0][0] + words[1][0]).toUpperCase();
      } else if (words.length === 1 && words[0].length >= 2) {
        newCode = words[0].slice(0, 2).toUpperCase();
      }
    }
    setFormData((prev) => ({ ...prev, name, code: prev.code || newCode }));
  };

  // Open Edit Modal
  const handleStartEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFormData({
      ...teacher,
      maxJpHari: teacher.maxJpHari || 6,
      maxJpMinggu: teacher.maxJpMinggu || 24,
      unavailableSlots: teacher.unavailableSlots || [],
    });
    setIsNewTeacherModalOpen(true);
  };

  // Open Create Modal
  const handleStartCreate = () => {
    setEditingTeacher(null);
    setFormData({
      id: `tch-${Date.now()}`,
      name: '',
      nip: '',
      nuptk: '',
      code: '',
      gender: 'L',
      phone: '',
      color: '#3b82f6',
      maxJpHari: 6,
      maxJpMinggu: 24,
      unavailableSlots: [],
    });
    setIsNewTeacherModalOpen(true);
  };

  // Save Teacher (Add / Edit)
  const handleSaveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim() || !formData.code?.trim()) {
      showToast('Gagal: Nama guru dan kode inisial wajib diisi!');
      return;
    }

    if (editingTeacher) {
      const updatedList = teachers.map((t) =>
        t.id === editingTeacher.id
          ? ({
              ...t,
              ...formData,
              name: formData.name?.trim() || '',
              code: formData.code?.trim().toUpperCase() || '',
              maxJpHari: Number(formData.maxJpHari) || 6,
              maxJpMinggu: Number(formData.maxJpMinggu) || 24,
            } as Teacher)
          : t
      );
      onUpdateTeachers(updatedList);
      showToast(`Data guru "${formData.name}" berhasil diperbarui!`);
    } else {
      const newTeacher: Teacher = {
        id: formData.id || `tch-${Date.now()}`,
        name: formData.name.trim(),
        nip: formData.nip?.trim() || '',
        nuptk: formData.nuptk?.trim() || '',
        code: formData.code.trim().toUpperCase(),
        gender: formData.gender || 'L',
        phone: formData.phone?.trim() || '',
        color: formData.color || '#3b82f6',
        maxJpHari: Number(formData.maxJpHari) || 6,
        maxJpMinggu: Number(formData.maxJpMinggu) || 24,
        unavailableSlots: formData.unavailableSlots || [],
      };
      onUpdateTeachers([...teachers, newTeacher]);
      showToast(`Guru baru "${newTeacher.name}" (${newTeacher.code}) berhasil ditambahkan!`);
    }

    setIsNewTeacherModalOpen(false);
  };

  // Confirm Single Delete
  const handleExecuteDeleteTeacher = (id: string) => {
    const teacherName = teachers.find((t) => t.id === id)?.name || 'Guru';
    const remaining = teachers.filter((t) => t.id !== id);
    onUpdateTeachers(remaining);
    setSelectedTeacherIds((prev) => prev.filter((i) => i !== id));
    setConfirmDeleteTeacher(null);
    showToast(`Data guru "${teacherName}" telah dihapus.`);
  };

  // Confirm Bulk Delete Selected
  const handleExecuteBulkDelete = () => {
    if (selectedTeacherIds.length === 0) return;
    const remaining = teachers.filter((t) => !selectedTeacherIds.includes(t.id));
    onUpdateTeachers(remaining);
    showToast(`${selectedTeacherIds.length} guru terpilih berhasil dihapus.`);
    setSelectedTeacherIds([]);
    setConfirmBulkDelete(false);
  };

  // Confirm Delete All Teachers
  const handleExecuteDeleteAll = () => {
    onUpdateTeachers([]);
    setSelectedTeacherIds([]);
    setConfirmDeleteAll(false);
    showToast('Semua data guru telah berhasil dihapus.');
  };

  // Toggle selection for bulk actions
  const handleToggleSelectTeacher = (id: string) => {
    setSelectedTeacherIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Toggle Select All
  const handleToggleSelectAll = () => {
    if (selectedTeacherIds.length === filteredTeachers.length) {
      setSelectedTeacherIds([]);
    } else {
      setSelectedTeacherIds(filteredTeachers.map((t) => t.id));
    }
  };

  // Toggle availability slot
  const handleToggleUnavailable = (day: DayOfWeek, period: number, reason = 'Tidak Bersedia') => {
    if (!selectedTeacherForAvailability) return;

    const currentSlots = selectedTeacherForAvailability.unavailableSlots || [];
    const exists = currentSlots.some((u) => u.day === day && u.period === period);

    let updatedSlots;
    if (exists) {
      updatedSlots = currentSlots.filter((u) => !(u.day === day && u.period === period));
    } else {
      updatedSlots = [...currentSlots, { day, period, reason }];
    }

    const updatedTeacher: Teacher = {
      ...selectedTeacherForAvailability,
      unavailableSlots: updatedSlots,
    };

    setSelectedTeacherForAvailability(updatedTeacher);
    const allUpdated = teachers.map((t) => (t.id === updatedTeacher.id ? updatedTeacher : t));
    onUpdateTeachers(allUpdated);
  };

  // Quick Availability Presets
  const handleQuickAvailabilityAction = (action: 'RESET_ALL' | 'BLOCK_DAY' | 'BLOCK_MORNING' | 'BLOCK_AFTERNOON', dayParam?: DayOfWeek) => {
    if (!selectedTeacherForAvailability) return;

    let updatedSlots = [...(selectedTeacherForAvailability.unavailableSlots || [])];

    if (action === 'RESET_ALL') {
      updatedSlots = [];
    } else if (action === 'BLOCK_DAY' && dayParam) {
      const maxP = timeConfig?.periodsPerDay?.[dayParam] || 8;
      // Remove any existing for this day first
      updatedSlots = updatedSlots.filter((u) => u.day !== dayParam);
      for (let p = 1; p <= maxP; p++) {
        updatedSlots.push({ day: dayParam, period: p, reason: `Blokir Hari ${DAY_LABELS[dayParam]}` });
      }
    } else if (action === 'BLOCK_MORNING') {
      // Block period 1 and 2 for all active days
      for (const d of activeDays) {
        if (!updatedSlots.some((u) => u.day === d && u.period === 1)) {
          updatedSlots.push({ day: d, period: 1, reason: 'Izin Jam Pagi (JP 1)' });
        }
        if (!updatedSlots.some((u) => u.day === d && u.period === 2)) {
          updatedSlots.push({ day: d, period: 2, reason: 'Izin Jam Pagi (JP 2)' });
        }
      }
    } else if (action === 'BLOCK_AFTERNOON') {
      // Block period 7 and 8 for all active days
      for (const d of activeDays) {
        const maxP = timeConfig?.periodsPerDay?.[d] || 8;
        if (maxP >= 7 && !updatedSlots.some((u) => u.day === d && u.period === 7)) {
          updatedSlots.push({ day: d, period: 7, reason: 'Izin Jam Siang (JP 7)' });
        }
        if (maxP >= 8 && !updatedSlots.some((u) => u.day === d && u.period === 8)) {
          updatedSlots.push({ day: d, period: 8, reason: 'Izin Jam Siang (JP 8)' });
        }
      }
    }

    const updatedTeacher: Teacher = {
      ...selectedTeacherForAvailability,
      unavailableSlots: updatedSlots,
    };

    setSelectedTeacherForAvailability(updatedTeacher);
    const allUpdated = teachers.map((t) => (t.id === updatedTeacher.id ? updatedTeacher : t));
    onUpdateTeachers(allUpdated);
    showToast('Ketersediaan waktu guru berhasil diperbarui!');
  };

  // Export Teachers to CSV
  const handleExportCsv = () => {
    if (teachers.length === 0) {
      showToast('Tidak ada data guru untuk diekspor.');
      return;
    }

    const headers = ['Kode', 'Nama Lengkap', 'NIP', 'NUPTK', 'Jenis Kelamin', 'No HP', 'Maks JP Hari', 'Maks JP Minggu'];
    const rows = teachers.map((t) => [
      `"${t.code}"`,
      `"${t.name}"`,
      `"${t.nip || ''}"`,
      `"${t.nuptk || ''}"`,
      `"${t.gender || 'L'}"`,
      `"${t.phone || ''}"`,
      t.maxJpHari || 6,
      t.maxJpMinggu || 24,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Data_Guru_SMP_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Data guru berhasil diekspor ke format CSV!');
  };

  // Download Sample CSV Template
  const handleDownloadTemplateCsv = () => {
    const templateData = [
      'Kode,Nama Lengkap,NIP,NUPTK,Jenis Kelamin,No HP,Maks JP Hari,Maks JP Minggu',
      'AD,"Drs. H. Ahmad Dahlan, M.Pd.",197503152000031002,4532753655200032,L,081234567890,6,24',
      'SA,"Dra. Siti Aminah, M.Pd.",197808202005012008,7845756658300043,P,081345678901,6,24',
      'BS,"Budi Santoso, S.Pd.",198511122009021004,1245763664200012,L,081456789012,6,24',
      'RW,"Rina Wulandari, S.Pd.",198904052014032001,8945767669200051,P,081567890123,6,24',
      'HS,"Hendra Setiawan, S.Pd., M.Kom.",198307242008011009,3445761663200021,L,081678901234,6,24',
    ].join('\n');

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + templateData;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'template_data_guru_smp.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Template CSV berhasil diunduh!');
  };

  // Parse CSV string to Teacher[]
  const parseCsvToTeachers = (text: string): Teacher[] => {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length <= 1) {
      throw new Error('File CSV kosong atau tidak memiliki baris data.');
    }

    const results: Teacher[] = [];
    const colorPalette = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f97316', '#6366f1'];

    // Header check
    const startIndex = lines[0].toLowerCase().includes('kode') || lines[0].toLowerCase().includes('nama') ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i];
      // Regex match CSV columns handling quotes
      const matches = line.match(/(?:,|\n|^)("(?:(?:"")*[^"]*)*"|[^",\n]*|(?:\n|$))/g);
      if (!matches) continue;

      const cols = matches.map((val) => {
        let clean = val.replace(/^,/, '').trim();
        if (clean.startsWith('"') && clean.endsWith('"')) {
          clean = clean.slice(1, -1).replace(/""/g, '"');
        }
        return clean.trim();
      });

      if (cols.length < 2) continue;

      const code = (cols[0] || `G${i}`).toUpperCase();
      const name = cols[1];
      if (!name) continue;

      const nip = cols[2] || '';
      const nuptk = cols[3] || '';
      const gender = cols[4]?.toUpperCase() === 'P' ? 'P' : 'L';
      const phone = cols[5] || '';
      const maxJpHari = Number(cols[6]) || 6;
      const maxJpMinggu = Number(cols[7]) || 24;

      results.push({
        id: `tch-imp-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
        name,
        code,
        nip,
        nuptk,
        gender,
        phone,
        color: colorPalette[i % colorPalette.length],
        maxJpHari,
        maxJpMinggu,
        unavailableSlots: [],
      });
    }

    return results;
  };

  // Handle CSV file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        setImportCsvText(text);
        const parsed = parseCsvToTeachers(text);
        setParsedImportTeachers(parsed);
        setImportError(null);
      } catch (err: any) {
        setImportError(err.message || 'Gagal membaca format file CSV.');
        setParsedImportTeachers([]);
      }
    };
    reader.readAsText(file);
  };

  // Handle Direct Paste CSV Change
  const handlePasteCsvChange = (text: string) => {
    setImportCsvText(text);
    try {
      if (text.trim()) {
        const parsed = parseCsvToTeachers(text);
        setParsedImportTeachers(parsed);
        setImportError(null);
      } else {
        setParsedImportTeachers([]);
        setImportError(null);
      }
    } catch (err: any) {
      setImportError(err.message || 'Format teks CSV tidak valid.');
      setParsedImportTeachers([]);
    }
  };

  // Execute Import
  const handleExecuteImport = () => {
    if (parsedImportTeachers.length === 0) {
      showToast('Tidak ada data guru yang valid untuk diimpor.');
      return;
    }

    if (importMode === 'REPLACE') {
      onUpdateTeachers(parsedImportTeachers);
      showToast(`Berhasil mengimpor ${parsedImportTeachers.length} guru (Semua data digantikan)!`);
    } else {
      // Append mode: update if code exists or add new
      const merged = [...teachers];
      for (const imp of parsedImportTeachers) {
        const existingIdx = merged.findIndex((t) => t.code === imp.code || t.name.toLowerCase() === imp.name.toLowerCase());
        if (existingIdx >= 0) {
          merged[existingIdx] = { ...merged[existingIdx], ...imp, id: merged[existingIdx].id };
        } else {
          merged.push(imp);
        }
      }
      onUpdateTeachers(merged);
      showToast(`Berhasil menambahkan ${parsedImportTeachers.length} guru ke dalam daftar!`);
    }

    setIsImportModalOpen(false);
    setImportCsvText('');
    setParsedImportTeachers([]);
  };

  // Filtered teachers list
  const filteredTeachers = teachers.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.nip.includes(searchTerm) ||
      t.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-2.5 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header & Actions Toolbar */}
      <div className="flex flex-col gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-6 h-6 text-indigo-600" />
                Manajemen Guru & Beban Mengajar (JP)
              </h2>
              <span className="px-2.5 py-0.5 text-xs font-bold bg-indigo-50 text-indigo-700 rounded-full border border-indigo-200">
                {teachers.length} Guru
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Pantau batas maksimal JP mingguan ({timeConfig?.schoolDaysCount === 6 ? '24 JP' : '24 JP'}), atur ketersediaan jam mengajar, dan kelola database guru (tambah, edit, impor/ekspor CSV).
            </p>
          </div>

          {/* Top Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadTemplateCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              title="Unduh format template CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Template CSV</span>
            </button>

            <button
              onClick={() => {
                setImportCsvText('');
                setParsedImportTeachers([]);
                setImportError(null);
                setIsImportModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-indigo-600" />
              <span>Impor Otomatis</span>
            </button>

            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span>Ekspor Data</span>
            </button>

            <button
              id="btn-add-teacher"
              onClick={handleStartCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tambah Guru</span>
            </button>
          </div>
        </div>

        {/* Filter and Selection Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama, NIP, atau inisial guru..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Layout Toggle */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setViewLayout('GRID')}
                className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                  viewLayout === 'GRID' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Tampilan Kartu"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Kartu</span>
              </button>
              <button
                onClick={() => setViewLayout('TABLE')}
                className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                  viewLayout === 'TABLE' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Tampilan Tabel"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tabel Rinci</span>
              </button>
            </div>

            {/* Hapus Pilihan Button (Enabled when >=1 selected) */}
            {selectedTeacherIds.length > 0 && (
              <button
                id="btn-bulk-delete-teachers"
                onClick={() => setConfirmBulkDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition-colors cursor-pointer animate-fade-in"
                title={`Hapus ${selectedTeacherIds.length} guru yang dicentang`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Pilihan ({selectedTeacherIds.length})</span>
              </button>
            )}

            {/* Hapus Semua Button */}
            {teachers.length > 0 && (
              <button
                id="btn-delete-all-teachers"
                onClick={() => setConfirmDeleteAll(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer"
                title="Hapus seluruh database guru"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Hapus Semua</span>
              </button>
            )}
          </div>
        </div>

        {/* Floating Bulk Selection Action Banner */}
        {selectedTeacherIds.length > 0 && (
          <div className="flex items-center justify-between bg-indigo-50 border border-indigo-200 px-4 py-2.5 rounded-xl animate-fade-in text-xs">
            <div className="flex items-center gap-2 font-bold text-indigo-900">
              <CheckSquare className="w-4 h-4 text-indigo-600" />
              <span>{selectedTeacherIds.length} guru terpilih</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedTeacherIds([])}
                className="px-3 py-1 text-slate-600 hover:bg-indigo-100 rounded-lg font-medium cursor-pointer"
              >
                Batal Pilihan
              </button>
              <button
                onClick={() => setConfirmBulkDelete(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer shadow-2xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Pilihan ({selectedTeacherIds.length})</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Select All Checkbox row */}
      {filteredTeachers.length > 0 && (
        <div className="flex items-center justify-between text-xs px-2 text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <label className="flex items-center gap-2 cursor-pointer font-bold hover:text-slate-900 text-slate-800">
            <input
              type="checkbox"
              checked={selectedTeacherIds.length > 0 && selectedTeacherIds.length === filteredTeachers.length}
              onChange={handleToggleSelectAll}
              className="w-4 h-4 rounded text-indigo-600 cursor-pointer"
            />
            <span>Pilih Semua Guru ({filteredTeachers.length})</span>
          </label>
          <div className="flex items-center gap-3">
            {selectedTeacherIds.length > 0 && (
              <span className="font-bold text-indigo-700">
                {selectedTeacherIds.length} guru dipilih
              </span>
            )}
            <span className="text-slate-400">Total {teachers.length} guru terdaftar</span>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredTeachers.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">Tidak ada data guru ditemukan</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
            {searchTerm
              ? `Pencarian "${searchTerm}" tidak cocok dengan nama atau NIP guru manapun.`
              : 'Belum ada data guru terdaftar. Tambahkan data guru secara manual atau gunakan fitur Impor Otomatis CSV.'}
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={handleStartCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tambah Guru Baru</span>
            </button>
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Impor CSV</span>
            </button>
          </div>
        </div>
      )}

      {/* LAYOUT 1: CARDS GRID */}
      {viewLayout === 'GRID' && filteredTeachers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTeachers.map((teacher) => {
            const isSelected = selectedTeacherIds.includes(teacher.id);
            const activeJp = getTeacherActiveJp(teacher.id);
            const maxJp = teacher.maxJpMinggu || 24;
            const percentage = Math.min(100, Math.round((activeJp / maxJp) * 100));
            const unavailableCount = teacher.unavailableSlots?.length || 0;

            // Status colors
            let progressColor = 'bg-emerald-500';
            let badgeText = 'Beban Ideal';
            let badgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';

            if (activeJp > maxJp) {
              progressColor = 'bg-rose-500';
              badgeText = 'Kelebihan Beban';
              badgeClass = 'bg-rose-50 text-rose-700 border-rose-200';
            } else if (activeJp < 12) {
              progressColor = 'bg-amber-500';
              badgeText = 'Beban Rendah';
              badgeClass = 'bg-amber-50 text-amber-700 border-amber-200';
            }

            return (
              <div
                key={teacher.id}
                id={`card-teacher-${teacher.id}`}
                className={`bg-white rounded-2xl border transition-all relative flex flex-col justify-between p-5 shadow-xs hover:shadow-md ${
                  isSelected ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/20' : 'border-slate-200'
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelectTeacher(teacher.id)}
                        className="rounded text-indigo-600 cursor-pointer mt-0.5"
                      />
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-xs shrink-0"
                        style={{ backgroundColor: teacher.color || '#3b82f6' }}
                      >
                        {teacher.code}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm leading-snug">{teacher.name}</h3>
                        <p className="text-xs text-slate-500">NIP: {teacher.nip || '-'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleStartEdit(teacher)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                        title="Edit Data Guru"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteTeacher(teacher)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Hapus Guru"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Info Box */}
                  <div className="grid grid-cols-2 gap-2 my-3 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-slate-500 block">NUPTK:</span>
                      <span className="font-semibold text-slate-700 truncate block">{teacher.nuptk || '-'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Maks JP Harian:</span>
                      <span className="font-semibold text-slate-700">{teacher.maxJpHari || 6} JP / Hari</span>
                    </div>
                  </div>

                  {/* Workload Progress Bar */}
                  <div className="space-y-1.5 my-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-600 font-medium">Beban Mengajar Mingguan:</span>
                      <span className="font-bold text-slate-900">
                        {activeJp} <span className="text-slate-400 font-normal">/ {maxJp} JP</span>
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full ${progressColor} transition-all duration-500`}
                        style={{ width: `${Math.min(100, percentage)}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between items-center text-[11px] pt-0.5">
                      <span className={`px-2 py-0.5 rounded-md font-semibold border ${badgeClass}`}>{badgeText}</span>
                      <span className="text-slate-500 font-medium">{percentage}% Terpenuhi</span>
                    </div>
                  </div>
                </div>

                {/* Card Footer: Availability Matrix Button */}
                <div className="pt-3 border-t border-slate-100 mt-2">
                  <button
                    id={`btn-availability-${teacher.id}`}
                    onClick={() => setSelectedTeacherForAvailability(teacher)}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                  >
                    <CalendarX className="w-3.5 h-3.5" />
                    <span>Ketersediaan Waktu</span>
                    {unavailableCount > 0 && (
                      <span className="ml-1 px-1.5 py-0.2 text-[10px] bg-rose-100 text-rose-700 rounded-full font-bold">
                        {unavailableCount} Blokir
                      </span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LAYOUT 2: DETAILED TABLE */}
      {viewLayout === 'TABLE' && filteredTeachers.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <th className="p-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedTeacherIds.length > 0 && selectedTeacherIds.length === filteredTeachers.length}
                      onChange={handleToggleSelectAll}
                      className="rounded text-indigo-600 cursor-pointer"
                    />
                  </th>
                  <th className="p-3 font-semibold">Kode</th>
                  <th className="p-3 font-semibold">Nama Lengkap & Gelar</th>
                  <th className="p-3 font-semibold">NIP / NUPTK</th>
                  <th className="p-3 font-semibold text-center">JK</th>
                  <th className="p-3 font-semibold text-center">Maks Harian</th>
                  <th className="p-3 font-semibold">Beban Mengajar (JP)</th>
                  <th className="p-3 font-semibold text-center">Ketersediaan</th>
                  <th className="p-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((teacher) => {
                  const isSelected = selectedTeacherIds.includes(teacher.id);
                  const activeJp = getTeacherActiveJp(teacher.id);
                  const maxJp = teacher.maxJpMinggu || 24;
                  const percentage = Math.min(100, Math.round((activeJp / maxJp) * 100));
                  const unavailableCount = teacher.unavailableSlots?.length || 0;

                  return (
                    <tr key={teacher.id} className={`hover:bg-slate-50/80 ${isSelected ? 'bg-indigo-50/30' : ''}`}>
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectTeacher(teacher.id)}
                          className="rounded text-indigo-600 cursor-pointer"
                        />
                      </td>
                      <td className="p-3">
                        <span
                          className="inline-block px-2.5 py-1 rounded-lg text-white font-bold text-xs"
                          style={{ backgroundColor: teacher.color || '#3b82f6' }}
                        >
                          {teacher.code}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-slate-900">
                        {teacher.name}
                        {teacher.phone && <span className="block text-[10px] text-slate-400 font-normal">HP: {teacher.phone}</span>}
                      </td>
                      <td className="p-3 text-slate-600">
                        <div>NIP: {teacher.nip || '-'}</div>
                        <div className="text-[10px] text-slate-400">NUPTK: {teacher.nuptk || '-'}</div>
                      </td>
                      <td className="p-3 text-center font-semibold text-slate-700">
                        {teacher.gender === 'P' ? 'P' : 'L'}
                      </td>
                      <td className="p-3 text-center font-bold text-slate-800">
                        {teacher.maxJpHari || 6} JP
                      </td>
                      <td className="p-3">
                        <div className="w-36 space-y-1">
                          <div className="flex justify-between text-[11px] font-semibold">
                            <span>{activeJp} / {maxJp} JP</span>
                            <span className="text-slate-500">{percentage}%</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="h-1.5 bg-indigo-600 rounded-full"
                              style={{ width: `${Math.min(100, percentage)}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => setSelectedTeacherForAvailability(teacher)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 rounded-lg text-xs font-semibold border border-slate-200 transition-colors cursor-pointer"
                        >
                          {unavailableCount > 0 ? (
                            <span className="text-rose-600 font-bold">{unavailableCount} Blok</span>
                          ) : (
                            <span className="text-emerald-700">Semua Siap</span>
                          )}
                        </button>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleStartEdit(teacher)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer"
                            title="Edit Guru"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteTeacher(teacher)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Hapus Guru"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD / EDIT TEACHER */}
      {isNewTeacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                {editingTeacher ? <Edit2 className="w-5 h-5 text-indigo-600" /> : <UserPlus className="w-5 h-5 text-indigo-600" />}
                {editingTeacher ? 'Edit Data Guru' : 'Tambah Guru Baru'}
              </h3>
              <button
                onClick={() => setIsNewTeacherModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeacher} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap & Gelar *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Drs. H. Ahmad Dahlan, M.Pd."
                  value={formData.name || ''}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kode Inisial Guru *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="Contoh: AD / G01"
                    value={formData.code || ''}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-bold text-sm"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Ditampilkan pada kotak jadwal</span>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
                  <select
                    value={formData.gender || 'L'}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'L' | 'P' })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-sm"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NIP / NIPPPK</label>
                  <input
                    type="text"
                    placeholder="19820512..."
                    value={formData.nip || ''}
                    onChange={(e) => setFormData({ ...formData, nip: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NUPTK</label>
                  <input
                    type="text"
                    placeholder="45327..."
                    value={formData.nuptk || ''}
                    onChange={(e) => setFormData({ ...formData, nuptk: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Maks JP Harian (Hari)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={formData.maxJpHari || 6}
                    onChange={(e) => setFormData({ ...formData, maxJpHari: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-bold"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Standar SMP: 6 JP/hari</span>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Maks Beban Mingguan (JP)</label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={formData.maxJpMinggu || 24}
                    onChange={(e) => setFormData({ ...formData, maxJpMinggu: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-bold"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Beban linier sertifikasi: 24 JP</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Warna Badge Identitas</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.color || '#3b82f6'}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-10 h-10 rounded-xl cursor-pointer border border-slate-200"
                    />
                    <span className="font-mono text-slate-500 text-xs">{formData.color}</span>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">No. HP / WhatsApp</label>
                  <input
                    type="text"
                    placeholder="08123456789"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewTeacherModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  id="btn-save-teacher"
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingTeacher ? 'Simpan Perubahan' : 'Simpan Data Guru'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: AVAILABILITY MATRIX (Ketersediaan Waktu Guru) */}
      {selectedTeacherForAvailability && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CalendarX className="w-5 h-5 text-rose-600" />
                  Matriks Ketersediaan Waktu Mengajar
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Guru: <span className="font-bold text-slate-900">{selectedTeacherForAvailability.name}</span> ({selectedTeacherForAvailability.code})
                </p>
              </div>
              <button
                onClick={() => setSelectedTeacherForAvailability(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Instruction banner */}
            <div className="text-xs text-slate-700 bg-amber-50 p-3.5 rounded-xl border border-amber-200 mb-4 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Panduan:</strong> Klik kotak untuk mengganti status jam mengajar guru:{' '}
                <span className="font-bold text-emerald-700">SIAP (Bersedia)</span> atau{' '}
                <span className="font-bold text-rose-700">BLOK (Tidak Bersedia)</span>. Sistem pembuat jadwal otomatis tidak akan menaruh jam pelajaran pada jam yang diblokir.
              </div>
            </div>

            {/* Quick action buttons */}
            <div className="flex flex-wrap items-center gap-2 mb-4 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
              <span className="font-bold text-slate-700 mr-1">Tindakan Cepat:</span>
              <button
                onClick={() => handleQuickAvailabilityAction('RESET_ALL')}
                className="px-2.5 py-1 bg-white hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200 rounded-lg font-semibold transition-colors cursor-pointer"
              >
                ✓ Buka Semua (Semua Bersedia)
              </button>
              <button
                onClick={() => handleQuickAvailabilityAction('BLOCK_MORNING')}
                className="px-2.5 py-1 bg-white hover:bg-rose-50 hover:text-rose-700 border border-slate-200 rounded-lg font-semibold transition-colors cursor-pointer"
              >
                ✕ Blokir Jam Pagi (JP 1-2)
              </button>
              <button
                onClick={() => handleQuickAvailabilityAction('BLOCK_AFTERNOON')}
                className="px-2.5 py-1 bg-white hover:bg-rose-50 hover:text-rose-700 border border-slate-200 rounded-lg font-semibold transition-colors cursor-pointer"
              >
                ✕ Blokir Jam Siang (JP 7-8)
              </button>
            </div>

            {/* Grid Matrix Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-center border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="p-2.5 border border-slate-200 font-bold text-left">Hari</th>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                      <th key={p} className="p-2 border border-slate-200 font-bold">
                        JP {p}
                      </th>
                    ))}
                    <th className="p-2 border border-slate-200 font-bold text-center">Aksi Hari</th>
                  </tr>
                </thead>
                <tbody>
                  {activeDays.map((day) => {
                    const maxP = timeConfig?.periodsPerDay?.[day] || 8;
                    return (
                      <tr key={day} className="hover:bg-slate-50/50">
                        <td className="p-2.5 border border-slate-200 font-bold text-slate-800 text-left bg-slate-50">
                          {DAY_LABELS[day]}
                        </td>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => {
                          if (period > maxP) {
                            return (
                              <td key={period} className="p-2 border border-slate-200 bg-slate-100 text-slate-400">
                                -
                              </td>
                            );
                          }

                          const unavailable = selectedTeacherForAvailability.unavailableSlots?.find(
                            (u) => u.day === day && u.period === period
                          );

                          return (
                            <td key={period} className="p-1 border border-slate-200">
                              <button
                                type="button"
                                onClick={() => handleToggleUnavailable(day, period)}
                                className={`w-full py-2.5 px-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                                  unavailable
                                    ? 'bg-rose-500 text-white shadow-xs hover:bg-rose-600'
                                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/50'
                                }`}
                                title={
                                  unavailable
                                    ? `Tidak Bersedia (${unavailable.reason}). Klik untuk ganti jadi Bersedia.`
                                    : 'Bersedia Mengajar. Klik untuk Blokir.'
                                }
                              >
                                {unavailable ? 'BLOK' : 'SIAP'}
                              </button>
                            </td>
                          );
                        })}
                        <td className="p-1 border border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleQuickAvailabilityAction('BLOCK_DAY', day)}
                            className="px-2 py-1 text-[10px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-md border border-rose-200 cursor-pointer whitespace-nowrap"
                          >
                            Blok 1 Hari
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mt-6 pt-4 border-t border-slate-200">
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span> SIAP (Bersedia)
                </span>
                <span className="flex items-center gap-1.5 text-rose-700 font-semibold">
                  <span className="w-3 h-3 rounded-full bg-rose-500 inline-block"></span> BLOK (Tidak Bersedia)
                </span>
              </div>
              <button
                onClick={() => {
                  setSelectedTeacherForAvailability(null);
                  showToast('Perubahan ketersediaan guru berhasil disimpan!');
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Ketersediaan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: IMPORT AUTOMATIC TEACHERS (CSV) */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Upload className="w-5 h-5 text-indigo-600" />
                  Impor Data Guru Otomatis (CSV / Spreadsheet)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Unggah file `.csv` atau tempelkan data spreadsheet guru untuk memasukkan data secara massal.
                </p>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* File upload zone */}
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:bg-slate-50 transition-colors">
                <FileSpreadsheet className="w-10 h-10 text-indigo-500 mx-auto mb-2" />
                <p className="font-bold text-slate-800">Pilih file CSV dari komputer Anda</p>
                <p className="text-slate-400 text-[11px] mt-0.5 mb-3">Format kolom: Kode, Nama Lengkap, NIP, NUPTK, Jenis Kelamin, No HP, Maks JP</p>
                <input
                  type="file"
                  accept=".csv,text/csv,text/plain"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl cursor-pointer"
                  >
                    Pilih File CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTemplateCsv}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Template</span>
                  </button>
                </div>
              </div>

              {/* Paste raw text alternative */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Atau Tempelkan (Paste) Teks CSV Langsung:
                </label>
                <textarea
                  rows={4}
                  value={importCsvText}
                  onChange={(e) => handlePasteCsvChange(e.target.value)}
                  placeholder="Kode,Nama Lengkap,NIP,NUPTK,Jenis Kelamin,No HP,Maks JP Hari,Maks JP Minggu&#10;AD,Drs. Ahmad Dahlan M.Pd.,19750315...,45327...,L,081234...,6,24"
                  className="w-full p-3 font-mono text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                ></textarea>
              </div>

              {/* Error warning */}
              {importError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {/* Parsed Preview */}
              {parsedImportTeachers.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>Pratinjau Data Guru Terdeteksi ({parsedImportTeachers.length} Guru):</span>
                  </div>
                  <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="p-2">Kode</th>
                          <th className="p-2">Nama Guru</th>
                          <th className="p-2">NIP</th>
                          <th className="p-2">JK</th>
                          <th className="p-2">Maks JP</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedImportTeachers.map((t, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-2 font-bold text-indigo-700">{t.code}</td>
                            <td className="p-2 font-semibold text-slate-900">{t.name}</td>
                            <td className="p-2 font-mono text-slate-500">{t.nip || '-'}</td>
                            <td className="p-2">{t.gender}</td>
                            <td className="p-2">{t.maxJpMinggu || 24} JP</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mode Selector */}
                  <div className="pt-2">
                    <label className="block font-semibold text-slate-700 mb-1">Opsi Penggabungan:</label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
                        <input
                          type="radio"
                          name="importMode"
                          value="APPEND"
                          checked={importMode === 'APPEND'}
                          onChange={() => setImportMode('APPEND')}
                          className="text-indigo-600"
                        />
                        <div>
                          <span className="font-bold text-slate-900 block">Tambahkan (Append)</span>
                          <span className="text-[10px] text-slate-500">Gabungkan dengan guru yang sudah ada</span>
                        </div>
                      </label>
                      <label className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
                        <input
                          type="radio"
                          name="importMode"
                          value="REPLACE"
                          checked={importMode === 'REPLACE'}
                          onChange={() => setImportMode('REPLACE')}
                          className="text-indigo-600"
                        />
                        <div>
                          <span className="font-bold text-slate-900 block">Timpa Semua (Replace)</span>
                          <span className="text-[10px] text-rose-600">Gantikan semua data guru sebelumnya</span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={parsedImportTeachers.length === 0}
                  onClick={handleExecuteImport}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Impor {parsedImportTeachers.length} Guru Sekarang</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG: DELETE SINGLE TEACHER */}
      {confirmDeleteTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Konfirmasi Hapus Guru</h3>
                <p className="text-xs text-slate-500">Tindakan ini tidak dapat dibatalkan</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
              Apakah Anda yakin ingin menghapus guru{' '}
              <strong className="text-slate-900">{confirmDeleteTeacher.name}</strong> (Inisial: {confirmDeleteTeacher.code})?
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteTeacher(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 font-medium text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleExecuteDeleteTeacher(confirmDeleteTeacher.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer"
              >
                Ya, Hapus Guru
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG: BULK DELETE SELECTED */}
      {confirmBulkDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Hapus Guru Terpilih</h3>
                <p className="text-xs text-slate-500">Hapus masal {selectedTeacherIds.length} data guru</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
              Yakin ingin menghapus <strong className="text-rose-700">{selectedTeacherIds.length} guru</strong> yang telah Anda pilih?
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(false)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 font-medium text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleExecuteBulkDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer"
              >
                Hapus {selectedTeacherIds.length} Guru
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG: DELETE ALL TEACHERS */}
      {confirmDeleteAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-rose-950">Hapus Seluruh Data Guru</h3>
                <p className="text-xs text-rose-600">Peringatan: Tindakan Pengosongan Database</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 mb-4 bg-rose-50/50 p-3 rounded-xl border border-rose-100">
              Anda akan mengosongkan seluruh data (<strong className="text-rose-800">{teachers.length} guru</strong>). Semua data guru akan dihapus permanen.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAll(false)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 font-medium text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleExecuteDeleteAll}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer"
              >
                Ya, Hapus Semua ({teachers.length} Guru)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
