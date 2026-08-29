import React, { useState, useRef } from 'react';
import {
  FileBadge,
  Building,
  UserCheck,
  Calendar,
  Save,
  CheckCircle2,
  Image as ImageIcon,
  Upload,
  Stamp,
  PenTool,
  RotateCcw,
  Trash2,
  Sparkles,
  Link as LinkIcon,
} from 'lucide-react';
import { SchoolIdentityConfig } from '../types';
import { DEFAULT_SCHOOL_IDENTITY } from '../data/defaultData';

// Clean SVG Sample Data URLs for Indonesian Educational Logos
const PRESET_LOGOS = {
  TUT_WURI:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%230284c7"/><circle cx="50" cy="50" r="42" fill="%23f8fafc"/><path d="M50 18 L60 38 L82 38 L65 52 L71 74 L50 60 L29 74 L35 52 L18 38 L40 38 Z" fill="%23f59e0b"/><circle cx="50" cy="50" r="12" fill="%230284c7"/><text x="50" y="54" font-size="7" font-weight="bold" fill="white" text-anchor="middle">KEMDIKBUD</text><text x="50" y="88" font-size="5" font-weight="bold" fill="%230369a1" text-anchor="middle">TUT WURI HANDAYANI</text></svg>',
  PEMDA:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 8 L85 24 L85 60 C85 78 50 94 50 94 C50 94 15 78 15 60 L15 24 Z" fill="%231e3a8a" stroke="%23f59e0b" stroke-width="4"/><circle cx="50" cy="50" r="22" fill="%23ffffff"/><path d="M50 34 L56 46 L68 46 L58 54 L62 66 L50 58 L38 66 L42 54 L32 46 L44 46 Z" fill="%23dc2626"/><text x="50" y="78" font-size="6" font-weight="900" fill="%23ffffff" text-anchor="middle">PEMDA DINAS</text></svg>',
  SMP_LOGO:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><polygon points="50,6 90,30 90,75 50,96 10,75 10,30" fill="%230f172a" stroke="%2338bdf8" stroke-width="4"/><circle cx="50" cy="50" r="26" fill="%230284c7"/><path d="M50 28 L54 40 L66 40 L56 48 L60 60 L50 52 L40 60 L44 48 L34 40 L46 40 Z" fill="%23fbbf24"/><text x="50" y="76" font-size="7" font-weight="bold" fill="%23ffffff" text-anchor="middle">SMP BINTANG</text><text x="50" y="88" font-size="5" font-weight="bold" fill="%2394a3b8" text-anchor="middle">CERDAS BERKARAKTER</text></svg>',
  STEMPEL_SAMPLE:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="none" stroke="%234338ca" stroke-width="3" stroke-dasharray="4,2"/><circle cx="60" cy="60" r="48" fill="none" stroke="%234338ca" stroke-width="2"/><circle cx="60" cy="60" r="32" fill="none" stroke="%234338ca" stroke-width="1"/><text x="60" y="32" font-size="6" font-weight="900" fill="%234338ca" text-anchor="middle" letter-spacing="1">DINAS PENDIDIKAN</text><text x="60" y="63" font-size="7.5" font-weight="900" fill="%234338ca" text-anchor="middle">TERVERIFIKASI</text><text x="60" y="94" font-size="5.5" font-weight="bold" fill="%234338ca" text-anchor="middle">SMP NEGERI RESMI</text></svg>',
};

interface LetterheadSettingsModalProps {
  schoolIdentity: SchoolIdentityConfig;
  onSaveIdentity: (updated: SchoolIdentityConfig) => void;
}

export const LetterheadSettingsModal: React.FC<LetterheadSettingsModalProps> = ({
  schoolIdentity,
  onSaveIdentity,
}) => {
  const [formData, setFormData] = useState<SchoolIdentityConfig>({ ...schoolIdentity });
  const [savedSuccess, setSavedSuccess] = useState(false);

  // File input refs
  const logoLeftInputRef = useRef<HTMLInputElement>(null);
  const logoRightInputRef = useRef<HTMLInputElement>(null);
  const stempelInputRef = useRef<HTMLInputElement>(null);
  const ttdKepsekInputRef = useRef<HTMLInputElement>(null);
  const ttdWakaInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: keyof SchoolIdentityConfig
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert('Ukuran file maksimal 3 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, [field]: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveIdentity(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleReset = () => {
    if (window.confirm('Reset identitas dan pengesahan ke format default SMP?')) {
      setFormData(DEFAULT_SCHOOL_IDENTITY);
      onSaveIdentity(DEFAULT_SCHOOL_IDENTITY);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <FileBadge className="w-6 h-6 text-indigo-600" />
              Kop Surat & Lembar Pengesahan Resmi (Cetak SMP)
            </h2>
            {savedSuccess && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200 animate-fade-in">
                <CheckCircle2 className="w-3.5 h-3.5" /> Tersimpan!
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Atur identitas lembaga dinas pendidikan, nama sekolah, NPSN/NSS, alamat resmi, upload logo Pemda & SMP, serta pejabat penandatangan.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Identitas</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form Inputs & Uploads */}
        <div className="lg:col-span-7 space-y-5">
          {/* Card 1: Upload Logo Pemda & Logo SMP */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-indigo-600" />
                Upload Logo Resmi (Kop Kiri & Kop Kanan)
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">Mendukung PNG, JPG, SVG</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. Logo Kiri (Pemda / Dinas) */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">1. Logo Kiri (Pemda / Dinas)</span>
                  {formData.logoLeftUrl && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, logoLeftUrl: '' })}
                      className="text-[10px] text-rose-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Hapus
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl border border-slate-300 bg-white p-1.5 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
                    {formData.logoLeftUrl ? (
                      <img
                        src={formData.logoLeftUrl}
                        alt="Logo Pemda"
                        className="max-h-full max-w-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="text-[9px] text-slate-400 font-bold text-center">Tanpa Logo</span>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      type="file"
                      ref={logoLeftInputRef}
                      onChange={(e) => handleFileUpload(e, 'logoLeftUrl')}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoLeftInputRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold border border-indigo-200 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload File Logo</span>
                    </button>

                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, logoLeftUrl: PRESET_LOGOS.PEMDA })}
                        className="flex-1 text-[10px] font-semibold py-1 bg-white hover:bg-slate-100 rounded border border-slate-200 text-slate-700"
                      >
                        Preset Pemda
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, logoLeftUrl: PRESET_LOGOS.TUT_WURI })}
                        className="flex-1 text-[10px] font-semibold py-1 bg-white hover:bg-slate-100 rounded border border-slate-200 text-slate-700"
                      >
                        Tut Wuri
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">Atau URL Logo Pemda:</label>
                  <input
                    type="text"
                    value={formData.logoLeftUrl}
                    onChange={(e) => setFormData({ ...formData, logoLeftUrl: e.target.value })}
                    placeholder="https://... atau data:image/..."
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              {/* 2. Logo Kanan (Sekolah SMP) */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">2. Logo Kanan (Logo SMP)</span>
                  {formData.logoRightUrl && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, logoRightUrl: '' })}
                      className="text-[10px] text-rose-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Hapus
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl border border-slate-300 bg-white p-1.5 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
                    {formData.logoRightUrl ? (
                      <img
                        src={formData.logoRightUrl}
                        alt="Logo SMP"
                        className="max-h-full max-w-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="text-[9px] text-slate-400 font-bold text-center">Tanpa Logo</span>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      type="file"
                      ref={logoRightInputRef}
                      onChange={(e) => handleFileUpload(e, 'logoRightUrl')}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoRightInputRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold border border-indigo-200 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload File Logo</span>
                    </button>

                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, logoRightUrl: PRESET_LOGOS.SMP_LOGO })}
                        className="w-full text-[10px] font-semibold py-1 bg-white hover:bg-slate-100 rounded border border-slate-200 text-slate-700"
                      >
                        Pakai Preset Lambang SMP
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">Atau URL Logo SMP:</label>
                  <input
                    type="text"
                    value={formData.logoRightUrl}
                    onChange={(e) => setFormData({ ...formData, logoRightUrl: e.target.value })}
                    placeholder="https://... atau data:image/..."
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Identitas Lembaga & Kop */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Building className="w-4 h-4 text-indigo-600" />
              Identitas Lembaga & Kop Surat Resmi
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Instansi / Dinas Pendidikan (Baris Atas Kop)
                </label>
                <textarea
                  rows={2}
                  value={formData.dinasPemerintah}
                  onChange={(e) => setFormData({ ...formData, dinasPemerintah: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-semibold"
                  placeholder="PEMERINTAH KABUPATEN... &#10;DINAS PENDIDIKAN DAN KEBUDAYAAN"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Resmi Sekolah (SMP) *</label>
                <input
                  type="text"
                  required
                  value={formData.namaSekolah}
                  onChange={(e) => setFormData({ ...formData, namaSekolah: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-extrabold text-indigo-900 text-sm"
                  placeholder="SMP NEGERI 1..."
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NPSN</label>
                  <input
                    type="text"
                    value={formData.npsn}
                    onChange={(e) => setFormData({ ...formData, npsn: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NSS</label>
                  <input
                    type="text"
                    value={formData.nss}
                    onChange={(e) => setFormData({ ...formData, nss: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Akreditasi</label>
                  <input
                    type="text"
                    value={formData.akreditasi}
                    onChange={(e) => setFormData({ ...formData, akreditasi: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alamat Jalan & Kompleks</label>
                <input
                  type="text"
                  value={formData.alamat}
                  onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kelurahan / Kecamatan</label>
                  <input
                    type="text"
                    value={formData.kelurahanKecamatan}
                    onChange={(e) => setFormData({ ...formData, kelurahanKecamatan: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kabupaten / Kota</label>
                  <input
                    type="text"
                    value={formData.kabupatenKota}
                    onChange={(e) => setFormData({ ...formData, kabupatenKota: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kode Pos</label>
                  <input
                    type="text"
                    value={formData.kodePos}
                    onChange={(e) => setFormData({ ...formData, kodePos: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">No. Telepon</label>
                  <input
                    type="text"
                    value={formData.telepon}
                    onChange={(e) => setFormData({ ...formData, telepon: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Sekolah</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Website</label>
                  <input
                    type="text"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Pejabat Penandatangan & Pengesahan */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              Pejabat Penandatangan & Lembar Pengesahan
            </h3>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Titimangsa (Tempat Penetapan)</label>
                  <input
                    type="text"
                    value={formData.titimangsaKota}
                    onChange={(e) => setFormData({ ...formData, titimangsaKota: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Penetapan Surat</label>
                  <input
                    type="text"
                    value={formData.titimangsaTanggal}
                    onChange={(e) => setFormData({ ...formData, titimangsaTanggal: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tahun Ajaran</label>
                  <input
                    type="text"
                    value={formData.tahunAjaran}
                    onChange={(e) => setFormData({ ...formData, tahunAjaran: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Semester</label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value as 'Ganjil' | 'Genap' })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                  >
                    <option value="Ganjil">Semester Ganjil</option>
                    <option value="Genap">Semester Genap</option>
                  </select>
                </div>
              </div>

              {/* 1. Kepala Sekolah */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs">1. Kepala Sekolah:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      ref={ttdKepsekInputRef}
                      onChange={(e) => handleFileUpload(e, 'ttdKepsekUrl')}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => ttdKepsekInputRef.current?.click()}
                      className="text-[10px] font-semibold text-indigo-700 bg-white hover:bg-indigo-50 border border-slate-200 rounded px-2 py-0.5 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PenTool className="w-3 h-3" /> Upload TTD
                    </button>
                    {formData.ttdKepsekUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, ttdKepsekUrl: '' })}
                        className="text-[10px] text-rose-600"
                      >
                        Hapus TTD
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-500 font-medium block">Nama Lengkap & Gelar</label>
                    <input
                      type="text"
                      value={formData.kepalaSekolahNama}
                      onChange={(e) => setFormData({ ...formData, kepalaSekolahNama: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-500 font-medium block">NIP / NIPPPK</label>
                    <input
                      type="text"
                      value={formData.kepalaSekolahNip}
                      onChange={(e) => setFormData({ ...formData, kepalaSekolahNip: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-slate-500 font-medium block">Pangkat / Golongan</label>
                  <input
                    type="text"
                    value={formData.kepalaSekolahPangkat}
                    onChange={(e) => setFormData({ ...formData, kepalaSekolahPangkat: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              {/* 2. Waka Kurikulum */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs">2. Wakil Kepala Sekolah Bid. Kurikulum:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      ref={ttdWakaInputRef}
                      onChange={(e) => handleFileUpload(e, 'ttdWakaUrl')}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => ttdWakaInputRef.current?.click()}
                      className="text-[10px] font-semibold text-indigo-700 bg-white hover:bg-indigo-50 border border-slate-200 rounded px-2 py-0.5 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PenTool className="w-3 h-3" /> Upload TTD
                    </button>
                    {formData.ttdWakaUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, ttdWakaUrl: '' })}
                        className="text-[10px] text-rose-600"
                      >
                        Hapus TTD
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-500 font-medium block">Nama Lengkap & Gelar</label>
                    <input
                      type="text"
                      value={formData.wakaKurikulumNama}
                      onChange={(e) => setFormData({ ...formData, wakaKurikulumNama: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-500 font-medium block">NIP / NUPTK</label>
                    <input
                      type="text"
                      value={formData.wakaKurikulumNip}
                      onChange={(e) => setFormData({ ...formData, wakaKurikulumNip: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Upload Stempel Sekolah */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 block text-xs flex items-center gap-1.5">
                    <Stamp className="w-3.5 h-3.5 text-indigo-600" /> Stempel Basah / Digital Sekolah
                  </span>
                  <p className="text-[10px] text-slate-500 mt-0.5">Format PNG transparan dianjurkan.</p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={stempelInputRef}
                    onChange={(e) => handleFileUpload(e, 'stempelUrl')}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => stempelInputRef.current?.click()}
                    className="text-xs font-semibold text-indigo-700 bg-white hover:bg-indigo-50 border border-slate-200 rounded-lg px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> Upload Stempel
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, stempelUrl: PRESET_LOGOS.STEMPEL_SAMPLE })}
                    className="text-[10px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded px-2 py-1"
                  >
                    Preset
                  </button>
                  {formData.stempelUrl && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, stempelUrl: '' })}
                      className="text-[10px] text-rose-600"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>

              {/* Checkboxes */}
              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.tampilkanTtd}
                    onChange={(e) => setFormData({ ...formData, tampilkanTtd: e.target.checked })}
                    className="rounded text-indigo-600 w-4 h-4"
                  />
                  <span className="font-semibold text-slate-800 text-xs">Sertakan Kolom Tanda Tangan</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.tampilkanStempel}
                    onChange={(e) => setFormData({ ...formData, tampilkanStempel: e.target.checked })}
                    className="rounded text-indigo-600 w-4 h-4"
                  />
                  <span className="font-semibold text-slate-800 text-xs">Sertakan Ruang Stempel Sekolah</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Preview Box */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 sticky top-6">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Pratinjau Kop Surat Resmi SMP
            </span>

            {/* Official Letterhead Preview Box */}
            <div className="border border-slate-300 rounded-xl p-5 bg-white shadow-2xs text-center space-y-3">
              {/* Kop Header */}
              <div className="flex items-center justify-between gap-3 border-b-2 border-black pb-3">
                {/* Logo Pemda */}
                <div className="w-14 h-14 rounded-lg flex items-center justify-center p-0.5 shrink-0">
                  {formData.logoLeftUrl ? (
                    <img
                      src={formData.logoLeftUrl}
                      alt="Logo Pemda"
                      className="max-h-full max-w-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full bg-slate-100 border border-slate-300 rounded flex items-center justify-center text-[9px] font-bold text-slate-400">
                      LOGO PEMDA
                    </div>
                  )}
                </div>

                {/* Text Identity */}
                <div className="text-center flex-1 px-1">
                  <p className="text-[11px] font-bold text-black uppercase whitespace-pre-line leading-tight">
                    {formData.dinasPemerintah}
                  </p>
                  <h2 className="text-sm font-black text-black tracking-wide my-0.5">{formData.namaSekolah}</h2>
                  <p className="text-[9px] text-slate-800 font-medium">
                    NSS: {formData.nss} | NPSN: {formData.npsn} | Akreditasi: {formData.akreditasi}
                  </p>
                  <p className="text-[8.5px] text-slate-700 leading-tight">
                    {formData.alamat}, {formData.kelurahanKecamatan}, {formData.kabupatenKota} {formData.kodePos}
                  </p>
                  <p className="text-[8px] text-slate-600">
                    Telp: {formData.telepon} • Email: {formData.email}
                  </p>
                </div>

                {/* Logo SMP */}
                <div className="w-14 h-14 rounded-lg flex items-center justify-center p-0.5 shrink-0">
                  {formData.logoRightUrl ? (
                    <img
                      src={formData.logoRightUrl}
                      alt="Logo SMP"
                      className="max-h-full max-w-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full bg-slate-100 border border-slate-300 rounded flex items-center justify-center text-[9px] font-bold text-slate-400">
                      LOGO SMP
                    </div>
                  )}
                </div>
              </div>

              {/* Titimangsa & Lembar Pengesahan Preview */}
              <div className="pt-3 text-left text-xs space-y-3">
                <div className="text-right text-[10px]">
                  <p>
                    Ditetapkan di: <strong>{formData.titimangsaKota}</strong>
                  </p>
                  <p>
                    Pada tanggal: <strong>{formData.titimangsaTanggal}</strong>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-center text-[10px] pt-1">
                  <div>
                    <p className="text-slate-600">Mengetahui,</p>
                    <p className="font-bold text-black">Waka Bidang Kurikulum</p>
                    <div className="h-14 flex items-center justify-center text-slate-400 italic text-[9px] relative">
                      {formData.ttdWakaUrl ? (
                        <img
                          src={formData.ttdWakaUrl}
                          alt="TTD Waka"
                          className="max-h-12 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      ) : formData.tampilkanTtd ? (
                        '(Tanda Tangan)'
                      ) : (
                        ''
                      )}
                    </div>
                    <p className="font-bold text-black underline">{formData.wakaKurikulumNama}</p>
                    <p className="text-slate-600 text-[9px]">NIP. {formData.wakaKurikulumNip}</p>
                  </div>

                  <div className="relative">
                    <p className="text-slate-600">Mengetahui & Mengesahkan,</p>
                    <p className="font-bold text-black">Kepala {formData.namaSekolah}</p>
                    <div className="h-14 flex items-center justify-center text-slate-400 italic text-[9px] relative">
                      {formData.ttdKepsekUrl && (
                        <img
                          src={formData.ttdKepsekUrl}
                          alt="TTD Kepsek"
                          className="max-h-12 object-contain z-10"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      {formData.stempelUrl && formData.tampilkanStempel && (
                        <img
                          src={formData.stempelUrl}
                          alt="Stempel"
                          className="max-h-14 object-contain absolute opacity-75 -left-1 pointer-events-none"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      {!formData.ttdKepsekUrl && !formData.stempelUrl && formData.tampilkanTtd && (
                        '(Tanda Tangan & Stempel)'
                      )}
                    </div>
                    <p className="font-bold text-black underline">{formData.kepalaSekolahNama}</p>
                    <p className="text-slate-600 text-[9px]">NIP. {formData.kepalaSekolahNip}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
