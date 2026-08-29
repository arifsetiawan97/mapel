import React, { useState } from 'react';
import {
  BookOpen,
  School,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Sun,
  Layers,
  Sparkles,
  Users,
  Search,
  Filter,
  X,
  PlusCircle,
  Save,
  AlertTriangle,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { ClassRoom, Subject, Teacher, ClassSubjectAssignment, SubjectCategory } from '../types';

interface ClassSubjectManagementProps {
  classes: ClassRoom[];
  subjects: Subject[];
  teachers: Teacher[];
  assignments: ClassSubjectAssignment[];
  onUpdateClasses: (updated: ClassRoom[]) => void;
  onUpdateSubjects: (updated: Subject[]) => void;
  onUpdateAssignments: (updated: ClassSubjectAssignment[]) => void;
}

export const ClassSubjectManagement: React.FC<ClassSubjectManagementProps> = ({
  classes,
  subjects,
  teachers,
  assignments,
  onUpdateClasses,
  onUpdateSubjects,
  onUpdateAssignments,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'MAPEL' | 'KELAS' | 'DISTRIBUSI'>('DISTRIBUSI');
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<number | 'ALL'>('ALL');
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const [searchTerm, setSearchTerm] = useState('');

  // Toast message
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Class Modal State
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [classFormData, setClassFormData] = useState<Partial<ClassRoom>>({
    name: '',
    grade: 7,
    academicYear: '2025/2026',
    homeroomTeacherId: '',
    roomNumber: '',
  });

  // Subject Modal State
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectFormData, setSubjectFormData] = useState<Partial<Subject>>({
    name: '',
    code: '',
    color: '#3b82f6',
    category: 'UMUM',
    preferMorning: false,
    defaultBlockJp: 2,
    needsSpecialRoom: false,
    defaultRoom: '',
  });

  // Assignment Modal State
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [asgFormData, setAsgFormData] = useState<Partial<ClassSubjectAssignment>>({
    classId: classes[0]?.id || '',
    subjectId: subjects[0]?.id || '',
    teacherId: teachers[0]?.id || '',
    weeklyJp: 4,
  });

  // Delete Confirmation Modals
  const [confirmDeleteClass, setConfirmDeleteClass] = useState<ClassRoom | null>(null);
  const [confirmDeleteSubject, setConfirmDeleteSubject] = useState<Subject | null>(null);
  const [confirmDeleteAssignment, setConfirmDeleteAssignment] = useState<ClassSubjectAssignment | null>(null);

  // Quick lookup
  const teacherMap = new Map<string, Teacher>(teachers.map((t) => [t.id, t]));
  const subjectMap = new Map<string, Subject>(subjects.map((s) => [s.id, s]));
  const classMap = new Map<string, ClassRoom>(classes.map((c) => [c.id, c]));

  // Auto-generate subject code when name changes
  const handleSubjectNameChange = (name: string) => {
    let newCode = subjectFormData.code || '';
    if (!editingSubject && (!subjectFormData.code || subjectFormData.code.trim() === '')) {
      const trimmed = name.trim().toUpperCase();
      if (trimmed.length <= 4) {
        newCode = trimmed;
      } else {
        const words = trimmed.split(/\s+/);
        if (words.length >= 2) {
          newCode = words.map((w) => w[0]).join('').slice(0, 4);
        } else {
          newCode = trimmed.slice(0, 3);
        }
      }
    }
    setSubjectFormData((prev) => ({ ...prev, name, code: prev.code || newCode }));
  };

  // Handlers for Class
  const handleStartCreateClass = () => {
    setEditingClass(null);
    setClassFormData({
      id: `cls-${Date.now()}`,
      name: '',
      grade: 7,
      academicYear: '2025/2026',
      homeroomTeacherId: teachers[0]?.id || '',
      roomNumber: '',
    });
    setIsClassModalOpen(true);
  };

  const handleStartEditClass = (cls: ClassRoom) => {
    setEditingClass(cls);
    setClassFormData({ ...cls });
    setIsClassModalOpen(true);
  };

  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classFormData.name?.trim()) {
      showToast('Nama kelas/rombel wajib diisi!');
      return;
    }

    if (editingClass) {
      const updated = classes.map((c) =>
        c.id === editingClass.id ? ({ ...c, ...classFormData, name: classFormData.name?.trim().toUpperCase() } as ClassRoom) : c
      );
      onUpdateClasses(updated);
      showToast(`Data kelas "${classFormData.name}" berhasil diperbarui!`);
    } else {
      const newClass: ClassRoom = {
        id: classFormData.id || `cls-${Date.now()}`,
        name: (classFormData.name || '').trim().toUpperCase(),
        grade: (Number(classFormData.grade) as 7 | 8 | 9) || 7,
        academicYear: classFormData.academicYear || '2025/2026',
        homeroomTeacherId: classFormData.homeroomTeacherId || '',
        roomNumber: classFormData.roomNumber || `R. ${classFormData.name}`,
      };
      onUpdateClasses([...classes, newClass]);
      if (!selectedClassId) setSelectedClassId(newClass.id);
      showToast(`Kelas baru "${newClass.name}" berhasil ditambahkan!`);
    }
    setIsClassModalOpen(false);
  };

  const handleExecuteDeleteClass = (id: string) => {
    const clsName = classes.find((c) => c.id === id)?.name || 'Kelas';
    onUpdateClasses(classes.filter((c) => c.id !== id));
    onUpdateAssignments(assignments.filter((a) => a.classId !== id));
    if (selectedClassId === id) {
      setSelectedClassId(classes.find((c) => c.id !== id)?.id || '');
    }
    setConfirmDeleteClass(null);
    showToast(`Kelas "${clsName}" dan alokasi mapelnya berhasil dihapus.`);
  };

  // Handlers for Subject
  const handleStartCreateSubject = () => {
    setEditingSubject(null);
    setSubjectFormData({
      id: `sbj-${Date.now()}`,
      name: '',
      code: '',
      color: '#3b82f6',
      category: 'UMUM',
      preferMorning: false,
      defaultBlockJp: 2,
      needsSpecialRoom: false,
      defaultRoom: '',
    });
    setIsSubjectModalOpen(true);
  };

  const handleStartEditSubject = (sbj: Subject) => {
    setEditingSubject(sbj);
    setSubjectFormData({ ...sbj });
    setIsSubjectModalOpen(true);
  };

  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectFormData.name?.trim() || !subjectFormData.code?.trim()) {
      showToast('Nama mata pelajaran dan kode singkat wajib diisi!');
      return;
    }

    if (editingSubject) {
      const updated = subjects.map((s) =>
        s.id === editingSubject.id
          ? ({
              ...s,
              ...subjectFormData,
              name: subjectFormData.name?.trim(),
              code: subjectFormData.code?.trim().toUpperCase(),
              defaultBlockJp: Number(subjectFormData.defaultBlockJp) || 2,
            } as Subject)
          : s
      );
      onUpdateSubjects(updated);
      showToast(`Mata pelajaran "${subjectFormData.name}" berhasil diperbarui!`);
    } else {
      const newSub: Subject = {
        id: subjectFormData.id || `sbj-${Date.now()}`,
        name: (subjectFormData.name || '').trim(),
        code: (subjectFormData.code || '').trim().toUpperCase(),
        color: subjectFormData.color || '#3b82f6',
        category: subjectFormData.category || 'UMUM',
        preferMorning: !!subjectFormData.preferMorning,
        defaultBlockJp: Number(subjectFormData.defaultBlockJp) || 2,
        needsSpecialRoom: !!subjectFormData.needsSpecialRoom,
        defaultRoom: subjectFormData.defaultRoom || '',
      };
      onUpdateSubjects([...subjects, newSub]);
      showToast(`Mata pelajaran baru "${newSub.name}" (${newSub.code}) berhasil ditambahkan!`);
    }
    setIsSubjectModalOpen(false);
  };

  const handleExecuteDeleteSubject = (id: string) => {
    const sbjName = subjects.find((s) => s.id === id)?.name || 'Mata Pelajaran';
    onUpdateSubjects(subjects.filter((s) => s.id !== id));
    onUpdateAssignments(assignments.filter((a) => a.subjectId !== id));
    setConfirmDeleteSubject(null);
    showToast(`Mata pelajaran "${sbjName}" telah dihapus dari sistem.`);
  };

  // Handlers for Assignment (Alokasi Mapel)
  const handleSaveAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgFormData.classId || !asgFormData.subjectId || !asgFormData.teacherId) {
      showToast('Pilih kelas, mata pelajaran, dan guru pengampu!');
      return;
    }

    const existingIndex = assignments.findIndex(
      (a) => a.classId === asgFormData.classId && a.subjectId === asgFormData.subjectId
    );

    if (existingIndex >= 0) {
      const updated = [...assignments];
      updated[existingIndex] = {
        ...updated[existingIndex],
        teacherId: asgFormData.teacherId,
        weeklyJp: Number(asgFormData.weeklyJp) || 2,
      };
      onUpdateAssignments(updated);
      showToast('Alokasi mata pelajaran diperbarui!');
    } else {
      const newAsg: ClassSubjectAssignment = {
        id: `asg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        classId: asgFormData.classId,
        subjectId: asgFormData.subjectId,
        teacherId: asgFormData.teacherId,
        weeklyJp: Number(asgFormData.weeklyJp) || 2,
      };
      onUpdateAssignments([...assignments, newAsg]);
      showToast('Mata pelajaran berhasil dialokasikan ke kelas!');
    }
    setIsAssignmentModalOpen(false);
  };

  const handleUpdateAssignmentTeacher = (assignmentId: string, teacherId: string) => {
    onUpdateAssignments(
      assignments.map((a) => (a.id === assignmentId ? { ...a, teacherId } : a))
    );
    showToast('Guru pengampu berhasil diubah!');
  };

  const handleUpdateAssignmentJp = (assignmentId: string, weeklyJp: number) => {
    const validJp = Math.max(1, Math.min(12, weeklyJp));
    onUpdateAssignments(
      assignments.map((a) => (a.id === assignmentId ? { ...a, weeklyJp: validJp } : a))
    );
  };

  const handleExecuteDeleteAssignment = (id: string) => {
    onUpdateAssignments(assignments.filter((a) => a.id !== id));
    setConfirmDeleteAssignment(null);
    showToast('Alokasi mapel berhasil dihapus dari kelas ini.');
  };

  // Filtered classes
  const filteredClasses = classes.filter((c) => {
    if (selectedGradeFilter !== 'ALL' && c.grade !== selectedGradeFilter) return false;
    if (searchTerm && !c.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  const currentSelectedClass = classes.find((c) => c.id === selectedClassId) || classes[0];
  const classAssignments = assignments.filter((a) => a.classId === (currentSelectedClass?.id || ''));
  const totalClassJp = classAssignments.reduce((acc, curr) => acc + curr.weeklyJp, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-2.5 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Sub Tabs Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            Manajemen Kelas, Mata Pelajaran & Alokasi JP SMP
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Atur rombel Kelas 7, 8, 9, data kurikulum mata pelajaran SMP, serta alokasi jam mengajar guru per rombel.
          </p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveSubTab('DISTRIBUSI')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeSubTab === 'DISTRIBUSI' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Alokasi JP Per Rombel
          </button>
          <button
            onClick={() => setActiveSubTab('KELAS')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeSubTab === 'KELAS' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Daftar Rombel ({classes.length})
          </button>
          <button
            onClick={() => setActiveSubTab('MAPEL')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeSubTab === 'MAPEL' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mata Pelajaran ({subjects.length})
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: DISTRIBUSI ALOKASI JP PER KELAS */}
      {activeSubTab === 'DISTRIBUSI' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Class Selector List */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Pilih Rombel / Kelas</span>
                {/* Grade Filter Pills */}
                <div className="flex gap-1">
                  {(['ALL', 7, 8, 9] as const).map((g) => (
                    <button
                      key={g}
                      onClick={() => setSelectedGradeFilter(g)}
                      className={`px-2 py-0.5 text-xs font-bold rounded-md cursor-pointer transition-colors ${
                        selectedGradeFilter === g
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {g === 'ALL' ? 'Semua' : `Kls ${g}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {filteredClasses.map((cls) => {
                  const isSelected = cls.id === (currentSelectedClass?.id || '');
                  const asgs = assignments.filter((a) => a.classId === cls.id);
                  const totalJp = asgs.reduce((acc, c) => acc + c.weeklyJp, 0);
                  const homeroom = teacherMap.get(cls.homeroomTeacherId);

                  return (
                    <button
                      key={cls.id}
                      onClick={() => setSelectedClassId(cls.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/70 border-indigo-300 ring-2 ring-indigo-500/20'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900">Kelas {cls.name}</span>
                            <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                              Kls {cls.grade}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            Wali: <span className="font-semibold text-slate-700">{homeroom?.name || '-'}</span>
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="inline-block px-2 py-0.5 text-xs font-bold bg-indigo-100 text-indigo-800 rounded-md">
                            {totalJp} JP
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">{cls.roomNumber || '-'}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Subject Allocation Table for Selected Class */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <School className="w-5 h-5 text-indigo-600" />
                    Alokasi Mapel: Kelas {currentSelectedClass?.name || '-'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ruangan: <span className="font-semibold text-slate-700">{currentSelectedClass?.roomNumber || '-'}</span> | Wali Kelas:{' '}
                    <span className="font-semibold text-slate-700">
                      {teacherMap.get(currentSelectedClass?.homeroomTeacherId || '')?.name || '-'}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-xl text-xs font-bold text-indigo-900">
                    Total Alokasi: {totalClassJp} JP / Minggu
                  </div>
                  <button
                    onClick={() => {
                      if (!currentSelectedClass) {
                        showToast('Pilih kelas terlebih dahulu!');
                        return;
                      }
                      setAsgFormData({
                        classId: currentSelectedClass.id,
                        subjectId: subjects[0]?.id || '',
                        teacherId: teachers[0]?.id || '',
                        weeklyJp: 2,
                      });
                      setIsAssignmentModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Mapel</span>
                  </button>
                </div>
              </div>

              {/* Table of Assignments */}
              <div className="overflow-x-auto mt-4">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                      <th className="p-3 font-semibold">Mata Pelajaran</th>
                      <th className="p-3 font-semibold">Kategori</th>
                      <th className="p-3 font-semibold">Guru Pengampu</th>
                      <th className="p-3 font-semibold text-center">Beban JP/Mg</th>
                      <th className="p-3 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {classAssignments.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-400">
                          Belum ada mata pelajaran dialokasikan untuk kelas ini. Klik tombol "Tambah Mapel" di atas.
                        </td>
                      </tr>
                    )}
                    {classAssignments.map((asg) => {
                      const sbj = subjectMap.get(asg.subjectId);
                      const currentTeacher = teacherMap.get(asg.teacherId);

                      return (
                        <tr key={asg.id} className="hover:bg-slate-50/70">
                          <td className="p-3">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0"
                                style={{ backgroundColor: sbj?.color || '#3b82f6' }}
                              ></span>
                              <div>
                                <span className="font-bold text-slate-900 block">{sbj?.name || asg.subjectId}</span>
                                <span className="text-[11px] text-slate-400 font-mono">{sbj?.code}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1 items-center">
                              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[10px] font-semibold">
                                {sbj?.category || 'UMUM'}
                              </span>
                              {sbj?.preferMorning && (
                                <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded-md text-[10px] font-semibold flex items-center gap-0.5">
                                  <Sun className="w-2.5 h-2.5" /> Pagi
                                </span>
                              )}
                              {sbj?.needsSpecialRoom && (
                                <span className="px-1.5 py-0.5 bg-cyan-100 text-cyan-800 rounded-md text-[10px] font-semibold">
                                  {sbj.defaultRoom || 'Ruang Khusus'}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <select
                              value={asg.teacherId}
                              onChange={(e) => handleUpdateAssignmentTeacher(asg.id, e.target.value)}
                              className="text-xs bg-slate-50 border border-slate-300 rounded-lg p-1.5 focus:ring-2 focus:ring-indigo-500 font-semibold text-slate-800 max-w-[220px]"
                            >
                              {teachers.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.code} - {t.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3 text-center">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => handleUpdateAssignmentJp(asg.id, asg.weeklyJp - 1)}
                                className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
                              >
                                -
                              </button>
                              <span className="w-8 text-center font-extrabold text-sm text-slate-900">
                                {asg.weeklyJp}
                              </span>
                              <button
                                onClick={() => handleUpdateAssignmentJp(asg.id, asg.weeklyJp + 1)}
                                className="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                              <span className="text-slate-400 font-medium">JP</span>
                            </div>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => setConfirmDeleteAssignment(asg)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Hapus Mapel dari Kelas"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: DAFTAR KELAS (ROMBEL) */}
      {activeSubTab === 'KELAS' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div>
              <span className="text-base font-bold text-slate-900">Daftar Rombongan Belajar (Rombel)</span>
              <p className="text-xs text-slate-500">Kelola daftar kelas dan wali kelas SMP.</p>
            </div>
            <button
              onClick={handleStartCreateClass}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kelas Baru</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map((cls) => {
              const homeroom = teacherMap.get(cls.homeroomTeacherId);
              const asgs = assignments.filter((a) => a.classId === cls.id);
              const totalJp = asgs.reduce((acc, c) => acc + c.weeklyJp, 0);

              return (
                <div key={cls.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white font-extrabold text-lg flex items-center justify-center shadow-xs">
                          {cls.name}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-base">Kelas {cls.name}</h4>
                          <span className="text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md font-bold border border-indigo-100">
                            Jenjang SMP Kelas {cls.grade}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleStartEditClass(cls)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer"
                          title="Edit Kelas"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setConfirmDeleteClass(cls)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Hapus Kelas"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="text-xs space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-100 my-3">
                      <p className="text-slate-600">
                        <span className="text-slate-400">Wali Kelas:</span>{' '}
                        <strong className="text-slate-800">{homeroom?.name || 'Belum Ditentukan'}</strong>
                      </p>
                      <p className="text-slate-600">
                        <span className="text-slate-400">Ruangan:</span>{' '}
                        <strong className="text-slate-800">{cls.roomNumber || '-'}</strong>
                      </p>
                      <p className="text-slate-600">
                        <span className="text-slate-400">Tahun Ajaran:</span>{' '}
                        <strong className="text-slate-800">{cls.academicYear}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-xs">
                    <span className="text-slate-500">Jumlah Mapel: {asgs.length}</span>
                    <span className="font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
                      {totalJp} JP / Minggu
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: DAFTAR MATA PELAJARAN (MAPEL) */}
      {activeSubTab === 'MAPEL' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div>
              <span className="text-base font-bold text-slate-900">Kurikulum Mata Pelajaran ({subjects.length} Mapel)</span>
              <p className="text-xs text-slate-500">Atur kode mapel, kategori, preferensi jam pagi, dan kebutuhan ruang khusus.</p>
            </div>
            <button
              onClick={handleStartCreateSubject}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Mapel Baru</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.map((sbj) => (
              <div key={sbj.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-sm shadow-xs"
                        style={{ backgroundColor: sbj.color || '#3b82f6' }}
                      >
                        {sbj.code}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm leading-tight">{sbj.name}</h4>
                        <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded font-semibold">
                          {sbj.category}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleStartEditSubject(sbj)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer"
                        title="Edit Mapel"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteSubject(sbj)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        title="Hapus Mapel"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100 my-3">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Blok Pertemuan:</span>
                      <span className="font-bold text-slate-800">{sbj.defaultBlockJp} JP Berturut-turut</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Prioritas Jam Pagi:</span>
                      <span className={`font-bold ${sbj.preferMorning ? 'text-amber-600' : 'text-slate-600'}`}>
                        {sbj.preferMorning ? 'Ya (Fisik / Konsentrasi)' : 'Fleksibel'}
                      </span>
                    </div>
                    {sbj.needsSpecialRoom && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Ruangan Khusus:</span>
                        <span className="font-bold text-indigo-700">{sbj.defaultRoom || 'Ruang Khusus'}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: CREATE / EDIT CLASS */}
      {isClassModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <School className="w-4 h-4 text-indigo-600" />
                {editingClass ? 'Edit Data Kelas' : 'Tambah Kelas Baru'}
              </h3>
              <button onClick={() => setIsClassModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveClass} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Kelas (Rombel) *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 7A, 8B, 9C"
                  value={classFormData.name || ''}
                  onChange={(e) => setClassFormData({ ...classFormData, name: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tingkat Jenjang</label>
                  <select
                    value={classFormData.grade || 7}
                    onChange={(e) => setClassFormData({ ...classFormData, grade: Number(e.target.value) as 7 | 8 | 9 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-medium"
                  >
                    <option value={7}>Kelas 7 (Fase D)</option>
                    <option value={8}>Kelas 8 (Fase D)</option>
                    <option value={9}>Kelas 9 (Fase D)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">No. Ruangan</label>
                  <input
                    type="text"
                    placeholder="Contoh: R. 7.1"
                    value={classFormData.roomNumber || ''}
                    onChange={(e) => setClassFormData({ ...classFormData, roomNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Wali Kelas</label>
                <select
                  value={classFormData.homeroomTeacherId || ''}
                  onChange={(e) => setClassFormData({ ...classFormData, homeroomTeacherId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                >
                  <option value="">-- Pilih Guru Wali Kelas --</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tahun Ajaran</label>
                <input
                  type="text"
                  placeholder="2025/2026"
                  value={classFormData.academicYear || '2025/2026'}
                  onChange={(e) => setClassFormData({ ...classFormData, academicYear: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsClassModalOpen(false)}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs">
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Kelas</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE / EDIT SUBJECT */}
      {isSubjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                {editingSubject ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran Baru'}
              </h3>
              <button onClick={() => setIsSubjectModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSubject} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Mata Pelajaran *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Matematika / Pendidikan Agama Islam"
                  value={subjectFormData.name || ''}
                  onChange={(e) => handleSubjectNameChange(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kode Singkat *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="Contoh: MTK"
                    value={subjectFormData.code || ''}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={subjectFormData.category || 'UMUM'}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, category: e.target.value as SubjectCategory })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  >
                    <option value="IPA_MAT">IPA / Matematika</option>
                    <option value="BAHASA">Bahasa</option>
                    <option value="AGAMA">Pendidikan Agama</option>
                    <option value="PJOK">PJOK / Olahraga</option>
                    <option value="INFORMATIKA">Informatika</option>
                    <option value="SENI_PRAKARYA">Seni & Prakarya</option>
                    <option value="MULOK_BK">Mulok / BK</option>
                    <option value="UMUM">Umum</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Blok Default Pertemuan</label>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={subjectFormData.defaultBlockJp || 2}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, defaultBlockJp: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">JP per sesi (contoh: 2 JP)</span>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Warna Badge</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={subjectFormData.color || '#3b82f6'}
                      onChange={(e) => setSubjectFormData({ ...subjectFormData, color: e.target.value })}
                      className="w-8 h-8 rounded-lg cursor-pointer border-0"
                    />
                    <span className="font-mono text-slate-500">{subjectFormData.color}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!subjectFormData.preferMorning}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, preferMorning: e.target.checked })}
                    className="rounded text-indigo-600"
                  />
                  <span className="font-medium text-slate-800">Prioritaskan Jam Pagi (Konsentrasi Tinggi / Fisik)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!subjectFormData.needsSpecialRoom}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, needsSpecialRoom: e.target.checked })}
                    className="rounded text-indigo-600"
                  />
                  <span className="font-medium text-slate-800">Memerlukan Ruang Khusus (Lab Komputer/IPA/Lapangan)</span>
                </label>
              </div>

              {subjectFormData.needsSpecialRoom && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Ruangan Khusus</label>
                  <input
                    type="text"
                    placeholder="Contoh: Lab Komputer / Lapangan Olahraga"
                    value={subjectFormData.defaultRoom || ''}
                    onChange={(e) => setSubjectFormData({ ...subjectFormData, defaultRoom: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsSubjectModalOpen(false)}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs">
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Mapel</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD ASSIGNMENT */}
      {isAssignmentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Tambah Alokasi Mapel ke Kelas</h3>
              <button onClick={() => setIsAssignmentModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAssignment} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pilih Kelas</label>
                <select
                  value={asgFormData.classId || ''}
                  onChange={(e) => setAsgFormData({ ...asgFormData, classId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      Kelas {c.name} (Kls {c.grade})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pilih Mata Pelajaran</label>
                <select
                  value={asgFormData.subjectId || ''}
                  onChange={(e) => setAsgFormData({ ...asgFormData, subjectId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pilih Guru Pengampu</label>
                <select
                  value={asgFormData.teacherId || ''}
                  onChange={(e) => setAsgFormData({ ...asgFormData, teacherId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} - {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alokasi Beban JP Per Minggu</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={asgFormData.weeklyJp || 2}
                  onChange={(e) => setAsgFormData({ ...asgFormData, weeklyJp: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAssignmentModalOpen(false)}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-xl"
                >
                  Batal
                </button>
                <button type="submit" className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold">
                  Simpan Alokasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG: DELETE CLASS */}
      {confirmDeleteClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Hapus Kelas</h3>
                <p className="text-xs text-slate-500">Konfirmasi penghapusan rombel</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
              Yakin ingin menghapus <strong>Kelas {confirmDeleteClass.name}</strong>? Semua alokasi mata pelajaran untuk kelas ini juga akan terhapus.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDeleteClass(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 text-xs font-medium"
              >
                Batal
              </button>
              <button
                onClick={() => handleExecuteDeleteClass(confirmDeleteClass.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs"
              >
                Ya, Hapus Kelas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG: DELETE SUBJECT */}
      {confirmDeleteSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Hapus Mata Pelajaran</h3>
                <p className="text-xs text-slate-500">Konfirmasi penghapusan mapel</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
              Yakin ingin menghapus mapel <strong>{confirmDeleteSubject.name} ({confirmDeleteSubject.code})</strong>? Seluruh alokasi mapel ini di semua kelas akan ikut terhapus.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDeleteSubject(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 text-xs font-medium"
              >
                Batal
              </button>
              <button
                onClick={() => handleExecuteDeleteSubject(confirmDeleteSubject.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs"
              >
                Ya, Hapus Mapel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG: DELETE ASSIGNMENT */}
      {confirmDeleteAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Hapus Alokasi Mapel</h3>
                <p className="text-xs text-slate-500">Hapus alokasi mapel dari kelas terpilih</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
              Hapus alokasi mapel <strong>{subjectMap.get(confirmDeleteAssignment.subjectId)?.name}</strong> dari kelas ini?
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDeleteAssignment(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 text-xs font-medium"
              >
                Batal
              </button>
              <button
                onClick={() => handleExecuteDeleteAssignment(confirmDeleteAssignment.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs"
              >
                Ya, Hapus Alokasi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
