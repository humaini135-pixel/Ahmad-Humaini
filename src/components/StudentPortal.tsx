import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Clock,
  FileText,
  Maximize2,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { EXAM_DURATION_SECONDS, MAX_VIOLATIONS } from '../data/questionBank';

interface StudentPortalProps {
  onStartExam: (identity: {
    studentName: string;
    studentClass: string;
    nisn: string;
  }) => Promise<void>;
  isStarting: boolean;
  startError: string | null;
  lastResultAvailable: boolean;
  onViewLastResult: () => void;
}

const CLASS_PRESETS = [
  'X MPLB 1',
  'X MPLB 2',
  'XI MPLB 1',
  'XI MPLB 2',
  'XII MPLB 1',
  'XII MPLB 2',
];

export const StudentPortal: React.FC<StudentPortalProps> = ({
  onStartExam,
  isStarting,
  startError,
  lastResultAvailable,
  onViewLastResult,
}) => {
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('XI MPLB 1');
  const [customClass, setCustomClass] = useState('');
  const [nisn, setNisn] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [agreedRules, setAgreedRules] = useState(false);

  const effectiveClass =
    studentClass === '__custom__' ? customClass.trim() : studentClass;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedName = studentName.trim();
    const cleanedNisn = nisn.replace(/\D/g, '');

    if (trimmedName.length < 3) {
      setValidationError('Nama lengkap minimal terdiri dari 3 huruf.');
      return;
    }
    if (effectiveClass.length < 2) {
      setValidationError('Silakan pilih atau ketik kelas Anda.');
      return;
    }
    if (cleanedNisn.length < 4 || cleanedNisn.length > 20) {
      setValidationError('NISN wajib berupa 4–20 digit angka yang valid.');
      return;
    }
    if (!agreedRules) {
      setValidationError(
        'Centang persetujuan tata tertib ujian layar penuh sebelum memulai.'
      );
      return;
    }

    await onStartExam({
      studentName: trimmedName,
      studentClass: effectiveClass,
      nisn: cleanedNisn,
    });
  };

  const durationHours = Math.floor(EXAM_DURATION_SECONDS / 3600);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Zone: Exam Overview & Integrity Policy */}
        <section className="lg:col-span-7 space-y-8">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-blue-700 tracking-wide">
              Asesmen Kompetensi Keahlian · SMKS Shalatiyah Bitin · MPLB
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight">
              Ujian Interaktif Customer Service dan Support
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              Evaluasi berbasis <em>Higher Order Thinking Skills</em> (HOTS)
              untuk mengukur kecakapan literasi layanan pelanggan serta numerasi
              operasional perkantoran modern.
            </p>
          </div>

          {/* 4-column structured exam metadata strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-slate-200 py-6">
            <div>
              <p className="text-xs text-slate-500 mb-1">Pilihan Ganda</p>
              <p className="text-xl font-bold text-slate-900 font-mono tabular-nums">
                10 Soal
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Bobot 50 poin</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Esai Analitis</p>
              <p className="text-xl font-bold text-slate-900 font-mono tabular-nums">
                5 Soal
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Bobot 50 poin AI</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Durasi Ujian</p>
              <p className="text-xl font-bold text-slate-900 font-mono tabular-nums">
                {durationHours} Jam
              </p>
              <p className="text-xs text-slate-500 mt-0.5">180 menit aktif</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Batas Fokus</p>
              <p className="text-xl font-bold text-slate-900 font-mono tabular-nums">
                {MAX_VIOLATIONS} Kali
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Auto-submit</p>
            </div>
          </div>

          {/* Exam Instructions & Anti-Cheat Policy */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2.5 text-slate-900">
              <ShieldAlert className="w-5 h-5 text-blue-700 shrink-0" />
              <h2 className="text-base font-semibold">
                Tata Tertib & Pengawasan Layar Penuh
              </h2>
            </div>

            <ul className="space-y-3.5 text-sm text-slate-600 leading-relaxed">
              <li className="flex items-start gap-3">
                <Maximize2 className="w-4 h-4 text-blue-700 mt-1 shrink-0" />
                <span>
                  Saat menekan <strong>Mulai Ujian</strong>, peramban otomatis
                  masuk ke <strong>Mode Layar Penuh (Fullscreen)</strong>.
                  Siswa wajib tetap berada di mode layar penuh hingga ujian
                  selesai.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-amber-600 mt-1 shrink-0" />
                <span>
                  Dilarang membuka tab baru, berpindah jendela, atau membuka
                  aplikasi lain. Setiap perpindahan fokus{' '}
                  <strong>tercatat otomatis ke Dashboard Admin</strong> beserta
                  stempel waktunya.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-slate-600 mt-1 shrink-0" />
                <span>
                  Pelanggaran maksimal adalah{' '}
                  <strong className="text-slate-900">
                    {MAX_VIOLATIONS} kali
                  </strong>
                  . Pada pelanggaran ke-{MAX_VIOLATIONS}, sistem langsung
                  mengunci lembar jawab dan mengumpulkan ujian secara otomatis.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <BookOpen className="w-4 h-4 text-emerald-600 mt-1 shrink-0" />
                <span>
                  Jawaban Bagian B (5 Esai Analitis) diperiksa secara otomatis
                  oleh sistem penilai berbasis rubrik untuk memberikan skor dan
                  umpan balik kompetensi Literasi serta Numerasi.
                </span>
              </li>
            </ul>
          </div>

          {lastResultAvailable && (
            <div className="flex items-center justify-between gap-4 bg-blue-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-center gap-3 text-sm text-blue-950">
                <FileText className="w-5 h-5 text-blue-700 shrink-0" />
                <span>
                  Anda memiliki hasil evaluasi ujian terbaru pada perangkat ini.
                </span>
              </div>
              <button
                type="button"
                onClick={onViewLastResult}
                className="px-3.5 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Lihat Rapor Terakhir
              </button>
            </div>
          )}
        </section>

        {/* Right Zone: Student Identity Card */}
        <section className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-2">
              <UserCheck className="w-5 h-5 text-blue-700" />
              <h2 className="text-lg font-bold text-slate-900">
                Dashboard Identitas Siswa
              </h2>
            </div>
            <p className="text-sm text-slate-600 mb-6">
              Lengkapi biodata peserta sebelum mengaktifkan lembar ujian CBT.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="studentName"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Nama Lengkap Siswa
                </label>
                <input
                  id="studentName"
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Contoh: Siti Rahmawati"
                  maxLength={100}
                  required
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="studentClass"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Kelas / Kompetensi Keahlian
                </label>
                <select
                  id="studentClass"
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                >
                  {CLASS_PRESETS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                  <option value="__custom__">Kelas Lainnya (Ketik Manual)</option>
                </select>
                {studentClass === '__custom__' && (
                  <input
                    type="text"
                    value={customClass}
                    onChange={(e) => setCustomClass(e.target.value)}
                    placeholder="Masukkan nama kelas, mis. XI MPLB 3"
                    maxLength={40}
                    required
                    className="mt-2.5 w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                )}
              </div>

              <div>
                <label
                  htmlFor="nisn"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  NISN (Nomor Induk Siswa Nasional)
                </label>
                <input
                  id="nisn"
                  type="text"
                  inputMode="numeric"
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value.replace(/\D/g, ''))}
                  placeholder="Contoh: 0084512930"
                  maxLength={20}
                  required
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <label className="flex items-start gap-3 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreedRules}
                  onChange={(e) => setAgreedRules(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span className="text-xs text-slate-600 leading-relaxed">
                  Saya siap mengerjakan ujian secara jujur dalam mode layar
                  penuh selama 3 jam (10 Pilihan Ganda + 5 Esai) tanpa membuka
                  tab atau aplikasi lain.
                </span>
              </label>

              {(validationError || startError) && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{validationError || startError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isStarting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors cursor-pointer"
              >
                {isStarting ? (
                  <span>Menyiapkan Sesi Ujian...</span>
                ) : (
                  <>
                    <span>Mulai Ujian Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
};
