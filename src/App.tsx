import React, { useState, useEffect } from 'react';
import {
  TabType,
  Teacher,
  ClassRoom,
  Subject,
  ClassSubjectAssignment,
  ScheduleSlot,
  ScheduleTimeConfig,
  SchoolIdentityConfig,
  DayOfWeek,
} from './types';
import {
  DEFAULT_TEACHERS,
  DEFAULT_SUBJECTS,
  DEFAULT_CLASSES,
  DEFAULT_ASSIGNMENTS,
  DEFAULT_SCHEDULE_CONFIG,
  DEFAULT_SCHOOL_IDENTITY,
} from './data/defaultData';
import { generateSmartSchedule } from './services/scheduleGenerator';

import { Navbar } from './components/Navbar';
import { InteractiveMatrixView } from './components/InteractiveMatrixView';
import { TeacherManagement } from './components/TeacherManagement';
import { ClassSubjectManagement } from './components/ClassSubjectManagement';
import { TimeSettingsModal } from './components/TimeSettingsModal';
import { LetterheadSettingsModal } from './components/LetterheadSettingsModal';
import { PrintAndExportPage } from './components/PrintAndExportPage';
import { GeneratorModal } from './components/GeneratorModal';
import { SlotEditModal } from './components/SlotEditModal';
import { SlotSwapModal } from './components/SlotSwapModal';

export default function App() {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<TabType>('MATRIKS');

  // Core App State with LocalStorage Caching
  const [teachers, setTeachers] = useState<Teacher[]>(() => {
    const cached = localStorage.getItem('smp_jadwal_teachers');
    return cached ? JSON.parse(cached) : DEFAULT_TEACHERS;
  });

  const [classes, setClasses] = useState<ClassRoom[]>(() => {
    const cached = localStorage.getItem('smp_jadwal_classes');
    return cached ? JSON.parse(cached) : DEFAULT_CLASSES;
  });

  const [subjects, setSubjects] = useState<Subject[]>(() => {
    const cached = localStorage.getItem('smp_jadwal_subjects');
    return cached ? JSON.parse(cached) : DEFAULT_SUBJECTS;
  });

  const [assignments, setAssignments] = useState<ClassSubjectAssignment[]>(() => {
    const cached = localStorage.getItem('smp_jadwal_assignments');
    return cached ? JSON.parse(cached) : DEFAULT_ASSIGNMENTS;
  });

  const [timeConfig, setTimeConfig] = useState<ScheduleTimeConfig>(() => {
    const cached = localStorage.getItem('smp_jadwal_time_config');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        return {
          ...DEFAULT_SCHEDULE_CONFIG,
          ...parsed,
          periodsPerDay: {
            ...DEFAULT_SCHEDULE_CONFIG.periodsPerDay,
            ...(parsed.periodsPerDay || {}),
          },
          specialActivities: {
            ...DEFAULT_SCHEDULE_CONFIG.specialActivities,
            ...(parsed.specialActivities || {}),
          },
          breakTimes: Array.isArray(parsed.breakTimes) ? parsed.breakTimes : DEFAULT_SCHEDULE_CONFIG.breakTimes,
        };
      } catch (e) {
        console.error('Error parsing time config', e);
      }
    }
    return DEFAULT_SCHEDULE_CONFIG;
  });

  const [schoolIdentity, setSchoolIdentity] = useState<SchoolIdentityConfig>(() => {
    const cached = localStorage.getItem('smp_jadwal_school_identity');
    return cached ? JSON.parse(cached) : DEFAULT_SCHOOL_IDENTITY;
  });

  // Schedule slots state (initial auto-generated if empty)
  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlot[]>(() => {
    const cached = localStorage.getItem('smp_jadwal_slots');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {
        console.error('Error parsing cached slots', e);
      }
    }
    // Auto-generate initial pristine schedule
    const initialRes = generateSmartSchedule(
      DEFAULT_CLASSES,
      DEFAULT_TEACHERS,
      DEFAULT_SUBJECTS,
      DEFAULT_ASSIGNMENTS,
      DEFAULT_SCHEDULE_CONFIG
    );
    return initialRes.slots;
  });

  // Modals state
  const [showGeneratorModal, setShowGeneratorModal] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ScheduleSlot | null>(null);
  const [swappingSlot, setSwappingSlot] = useState<ScheduleSlot | null>(null);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem('smp_jadwal_teachers', JSON.stringify(teachers));
  }, [teachers]);

  useEffect(() => {
    localStorage.setItem('smp_jadwal_classes', JSON.stringify(classes));
  }, [classes]);

  useEffect(() => {
    localStorage.setItem('smp_jadwal_subjects', JSON.stringify(subjects));
  }, [subjects]);

  useEffect(() => {
    localStorage.setItem('smp_jadwal_assignments', JSON.stringify(assignments));
  }, [assignments]);

  useEffect(() => {
    localStorage.setItem('smp_jadwal_time_config', JSON.stringify(timeConfig));
  }, [timeConfig]);

  useEffect(() => {
    localStorage.setItem('smp_jadwal_school_identity', JSON.stringify(schoolIdentity));
  }, [schoolIdentity]);

  useEffect(() => {
    localStorage.setItem('smp_jadwal_slots', JSON.stringify(scheduleSlots));
  }, [scheduleSlots]);

  // Slot Handlers
  const handleUpdateSlot = (updatedSlot: ScheduleSlot) => {
    setScheduleSlots((prev) =>
      prev.map((s) => (s.id === updatedSlot.id ? updatedSlot : s))
    );
  };

  const handleDeleteSlot = (slotId: string) => {
    setScheduleSlots((prev) => prev.filter((s) => s.id !== slotId));
  };

  const handleConfirmSwap = (slotAId: string, slotBId: string) => {
    setScheduleSlots((prev) => {
      const slotA = prev.find((s) => s.id === slotAId);
      const slotB = prev.find((s) => s.id === slotBId);
      if (!slotA || !slotB) return prev;

      return prev.map((s) => {
        if (s.id === slotAId) {
          return {
            ...slotA,
            day: slotB.day,
            period: slotB.period,
          };
        }
        if (s.id === slotBId) {
          return {
            ...slotB,
            day: slotA.day,
            period: slotA.period,
          };
        }
        return s;
      });
    });
  };

  const handleOpenAddSlot = (classId: string, day: DayOfWeek, period: number) => {
    const firstSubject = subjects[0];
    const defaultAssignment = assignments.find(
      (a) => a.classId === classId && a.subjectId === firstSubject?.id
    );

    const newSlot: ScheduleSlot = {
      id: `slot-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      classId,
      day,
      period,
      subjectId: firstSubject?.id || '',
      teacherId: defaultAssignment?.teacherId || teachers[0]?.id || '',
      room: classes.find((c) => c.id === classId)?.roomNumber || '',
      isLocked: false,
    };

    setScheduleSlots((prev) => [...prev, newSlot]);
    setEditingSlot(newSlot);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* Top Main Navigation */}
      <Navbar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        timeConfig={timeConfig}
        onOpenGenerator={() => setShowGeneratorModal(true)}
        onOpenQuickPrint={() => setActiveTab('CETAK_DOKUMEN')}
      />

      {/* Main View Area */}
      <main className="flex-1 pb-16">
        {activeTab === 'MATRIKS' && (
          <InteractiveMatrixView
            slots={scheduleSlots}
            classes={classes}
            teachers={teachers}
            subjects={subjects}
            timeConfig={timeConfig}
            onUpdateSlot={handleUpdateSlot}
            onDeleteSlot={handleDeleteSlot}
            onOpenEditModal={(slot) => setEditingSlot(slot)}
            onOpenSwapModal={(slot) => setSwappingSlot(slot)}
            onOpenAddSlot={handleOpenAddSlot}
            onOpenQuickPrint={() => setActiveTab('CETAK_DOKUMEN')}
          />
        )}

        {activeTab === 'GURU' && (
          <TeacherManagement
            teachers={teachers}
            subjects={subjects}
            slots={scheduleSlots}
            timeConfig={timeConfig}
            onUpdateTeachers={(updated) => setTeachers(updated)}
          />
        )}

        {activeTab === 'KELAS_MAPEL' && (
          <ClassSubjectManagement
            classes={classes}
            subjects={subjects}
            teachers={teachers}
            assignments={assignments}
            onUpdateClasses={(updated) => setClasses(updated)}
            onUpdateSubjects={(updated) => setSubjects(updated)}
            onUpdateAssignments={(updated) => setAssignments(updated)}
          />
        )}

        {activeTab === 'WAKTU_JP' && (
          <TimeSettingsModal
            config={timeConfig}
            onSaveConfig={(newConfig) => setTimeConfig(newConfig)}
          />
        )}

        {activeTab === 'KOP_PENGESAHAN' && (
          <LetterheadSettingsModal
            schoolIdentity={schoolIdentity}
            onSaveIdentity={(newIdentity) => setSchoolIdentity(newIdentity)}
          />
        )}

        {activeTab === 'CETAK_DOKUMEN' && (
          <PrintAndExportPage
            slots={scheduleSlots}
            classes={classes}
            teachers={teachers}
            subjects={subjects}
            timeConfig={timeConfig}
            schoolIdentity={schoolIdentity}
            onOpenGenerator={() => setShowGeneratorModal(true)}
          />
        )}
      </main>

      {/* Global Modals */}

      {/* 1. Constraint Satisfaction Automatic Schedule Generator Modal */}
      {showGeneratorModal && (
        <GeneratorModal
          classes={classes}
          teachers={teachers}
          subjects={subjects}
          assignments={assignments}
          timeConfig={timeConfig}
          existingSlots={scheduleSlots}
          onApplyGeneratedSlots={(newSlots) => setScheduleSlots(newSlots)}
          onOpenPrintPage={() => setActiveTab('CETAK_DOKUMEN')}
          onClose={() => setShowGeneratorModal(false)}
        />
      )}

      {/* 2. Slot Edit Modal */}
      {editingSlot && (
        <SlotEditModal
          slot={editingSlot}
          classes={classes}
          subjects={subjects}
          teachers={teachers}
          onSaveSlot={handleUpdateSlot}
          onDeleteSlot={handleDeleteSlot}
          onOpenSwapModal={(slot) => {
            setEditingSlot(null);
            setSwappingSlot(slot);
          }}
          onClose={() => setEditingSlot(null)}
        />
      )}

      {/* 3. Slot Swap Modal */}
      {swappingSlot && (
        <SlotSwapModal
          sourceSlot={swappingSlot}
          allSlots={scheduleSlots}
          classes={classes}
          subjects={subjects}
          teachers={teachers}
          timeConfig={timeConfig}
          onConfirmSwap={handleConfirmSwap}
          onClose={() => setSwappingSlot(null)}
        />
      )}
    </div>
  );
}
