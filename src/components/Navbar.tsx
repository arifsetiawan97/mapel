import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Sparkles,
  Printer,
  Users,
  BookOpen,
  Settings,
  FileBadge,
  Radio,
  Sliders,
  ChevronDown,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { TabType, ScheduleTimeConfig, DayOfWeek } from '../types';
import { getCurrentIndonesianDay, getPeriodsTimelineForDay, isPeriodCurrentlyLive } from '../utils/timeCalculators';

interface NavbarProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  timeConfig?: ScheduleTimeConfig;
  onOpenGenerator: () => void;
  onOpenQuickPrint?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onChangeTab,
  timeConfig,
  onOpenGenerator,
  onOpenQuickPrint,
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDay, setCurrentDay] = useState<DayOfWeek | null>(null);
  const [activePeriodInfo, setActivePeriodInfo] = useState<string | null>(null);

  // Live School Clock & Active Period Finder
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setCurrentTime(timeStr);

      const day = getCurrentIndonesianDay();
      setCurrentDay(day);

      if (day) {
        const timeline = getPeriodsTimelineForDay(day, timeConfig);
        const livePeriod = timeline.find((p) => isPeriodCurrentlyLive(day, p.periodNumber, timeConfig));
        if (livePeriod) {
          setActivePeriodInfo(`${livePeriod.title} (${livePeriod.startTime} - ${livePeriod.endTime})`);
        } else {
          setActivePeriodInfo('Di Luar Jam Belajar');
        }
      } else {
        setActivePeriodInfo('Hari Libur (Minggu)');
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [timeConfig]);

  const navItems: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'MATRIKS', label: 'Matriks Jadwal', icon: <Calendar className="w-4 h-4" /> },
    { id: 'GURU', label: 'Guru & Beban JP', icon: <Users className="w-4 h-4" /> },
    { id: 'KELAS_MAPEL', label: 'Kelas & Mapel', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'WAKTU_JP', label: 'Durasi JP & Waktu', icon: <Sliders className="w-4 h-4" /> },
    { id: 'KOP_PENGESAHAN', label: 'Kop & Pengesahan', icon: <FileBadge className="w-4 h-4" /> },
    { id: 'CETAK_DOKUMEN', label: 'Cetak & Dokumen', icon: <Printer className="w-4 h-4" /> },
  ];

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
      {/* Top Banner / Brand Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & School Level Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 flex items-center justify-center text-white shadow-md shadow-indigo-200">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold text-slate-900 tracking-tight">Jadwal Pintar SMP</span>
                <span className="px-2 py-0.5 text-xs font-bold rounded-md bg-indigo-100 text-indigo-800 border border-indigo-200">
                  SMP 40 Menit
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 text-xs font-semibold rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {timeConfig?.schoolDaysCount || 6} Hari Belajar
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden md:block">
                Generator & Manajemen Jadwal Pelajaran Otomatis SMP Anti-Bentrok
              </p>
            </div>
          </div>

          {/* Realtime School Clock & Live Indicator */}
          <div className="hidden lg:flex items-center gap-4 bg-slate-50 px-3.5 py-1.5 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2">
              <div className="relative flex items-center justify-center">
                <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
              </div>
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                LIVE
              </span>
            </div>

            <div className="h-4 w-px bg-slate-300"></div>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              <span>{currentTime || '07:00:00'} WIB</span>
            </div>

            <div className="h-4 w-px bg-slate-300"></div>

            <div className="text-xs text-slate-600 truncate max-w-[200px]" title={activePeriodInfo || ''}>
              <span className="font-medium text-slate-800">{activePeriodInfo}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              id="btn-nav-print-page"
              onClick={onOpenQuickPrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden sm:inline">Halaman Cetak</span>
            </button>

            <button
              id="btn-nav-generate-schedule"
              onClick={onOpenGenerator}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 rounded-lg shadow-sm shadow-indigo-300 transition-all transform active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>Generate Otomatis</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="border-t border-slate-200/80 bg-slate-50/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto py-2 scrollbar-none" aria-label="Tabs">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`tab-btn-${item.id.toLowerCase()}`}
                  onClick={() => onChangeTab(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
