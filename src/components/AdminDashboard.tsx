import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  KeyRound,
  Lock,
  LogOut,
  Printer,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  ESSAY_QUESTIONS,
  gradeMultipleChoice,
  MAX_VIOLATIONS,
  MC_QUESTIONS,
} from '../data/questionBank';
import {
  deleteExamSession,
  signInTeacherWithGoogle,
  signOutTeacher,
  subscribeAllExamSessions,
  subscribeAuthState,
  subscribeSessionViolations,
} from '../lib/firebase';
import type { ExamSessionRecord, ViolationLogItem } from '../types/exam';

interface AdminDashboardProps {
  onPrint: () => void;
}

function formatDateTime(ms: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date(ms));
  } catch {
    return '-';
  }
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onPrint }) => {
  // Server PIN Auth State (kept in React memory only)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [requiresSetup, setRequiresSetup] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSubmitting, setPinSubmitting] = useState(false);

  // Firebase Auth State
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Data State
  const [sessions, setSessions] = useState<ExamSessionRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );
  const [selectedViolations, setSelectedViolations] = useState<
    ViolationLogItem[]
  >([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'completed' | 'in_progress' | 'auto_submitted'
  >('all');
  const [detailTab, setDetailTab] = useState<'all' | 'pg' | 'essay'>('all');

  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      setFirebaseUser(user);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setRequiresSetup(Boolean(data.requiresSetup));
      })
      .catch(() => {
        if (!active) return;
        setPinError('Gagal memeriksa status autentikasi server.');
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const isFullyAuthorized = Boolean(adminToken && firebaseUser);

  // Subscribe to Firestore exam_sessions when both PIN and Google Teacher Auth are verified
  useEffect(() => {
    if (!isFullyAuthorized) {
      setSessions([]);
      return;
    }

    setDataLoading(true);
    setFirestoreError(null);

    const unsub = subscribeAllExamSessions(
      (items) => {
        setSessions(items);
        setDataLoading(false);
      },
      (err) => {
        setDataLoading(false);
        let msg = err.message;
        try {
          const parsed = JSON.parse(err.message);
          if (parsed?.error) {
            msg = `Akses Firestore ditolak (${parsed.authInfo?.email || 'akun tidak dikenal'}): Pastikan Anda masuk menggunakan akun Google guru terdaftar (humaini.135@guru.smk.belajar.id).`;
          }
        } catch {
          // keep msg
        }
        setFirestoreError(msg);
      }
    );

    return () => unsub();
  }, [isFullyAuthorized]);

  // Subscribe to selected student's violation logs
  useEffect(() => {
    if (!isFullyAuthorized || !selectedSessionId) {
      setSelectedViolations([]);
      return;
    }
    const unsub = subscribeSessionViolations(
      selectedSessionId,
      (logs) => setSelectedViolations(logs),
      (err) => console.error('Violation log subscription error:', err)
    );
    return () => unsub();
  }, [isFullyAuthorized, selectedSessionId]);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinSubmitting(true);

    try {
      const endpoint = requiresSetup
        ? '/api/admin/setup-pin'
        : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Verifikasi PIN gagal.');
      }
      setAdminToken(data.token);
      setRequiresSetup(false);
      setPinInput('');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Verifikasi PIN gagal.');
    } finally {
      setPinSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleAuthError(null);
    setGoogleLoading(true);
    try {
      await signInTeacherWithGoogle();
    } catch (err) {
      setGoogleAuthError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan akun Google Guru.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      void fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
    }
    setAdminToken(null);
    setSelectedSessionId(null);
    await signOutTeacher();
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await deleteExamSession(sessionId);
      setDeleteConfirmId(null);
      if (selectedSessionId === sessionId) {
        setSelectedSessionId(null);
      }
    } catch (err) {
      setFirestoreError(
        err instanceof Error ? err.message : 'Gagal menghapus data siswa.'
      );
    }
  };

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    for (const s of sessions) {
      if (s.studentClass) set.add(s.studentClass);
    }
    return Array.from(set).sort();
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (classFilter !== 'all' && s.studentClass !== classFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (q) {
        return (
          s.studentName.toLowerCase().includes(q) ||
          s.nisn.toLowerCase().includes(q) ||
          s.studentClass.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sessions, classFilter, statusFilter, searchQuery]);

  const kpiStats = useMemo(() => {
    const total = sessions.length;
    const finished = sessions.filter((s) => s.status !== 'in_progress');
    const inProgress = sessions.filter((s) => s.status === 'in_progress').length;
    const avgScore =
      finished.length > 0
        ? Math.round(
            (finished.reduce((acc, s) => acc + s.totalScore, 0) /
              finished.length) *
              10
          ) / 10
        : 0;
    const totalViolations = sessions.reduce(
      (acc, s) => acc + (s.violationCount || 0),
      0
    );
    return { total, avgScore, inProgress, totalViolations };
  }, [sessions]);

  const selectedSession = useMemo(
    () => sessions.find((s) => s.sessionId === selectedSessionId) ?? null,
    [sessions, selectedSessionId]
  );

  // Admin Login Gate UI
  if (!isFullyAuthorized) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-blue-700 text-xs font-semibold">
              <Lock className="w-4 h-4" />
              <span>Akses Khusus Guru · SMKS Shalatiyah Bitin</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Masuk Dashboard Admin
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Lakukan verifikasi PIN Guru dan hubungkan akun Google Guru untuk
              memantau peserta ujian serta membaca rekap nilai dari Cloud
              Database.
            </p>
          </div>

          {/* Step 1: PIN Verification */}
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <KeyRound className="w-4 h-4 text-blue-700" />
                <span>
                  Langkah 1:{' '}
                  {requiresSetup
                    ? 'Buat PIN Guru Pertama Kali'
                    : 'Masukkan PIN Guru'}
                </span>
              </div>
              {adminToken && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Terverifikasi
                </span>
              )}
            </div>

            {!adminToken && (
              <form onSubmit={handlePinSubmit} className="space-y-3">
                {checkingStatus ? (
                  <p className="text-xs text-slate-500">
                    Memeriksa konfigurasi keamanan server...
                  </p>
                ) : (
                  <>
                    {requiresSetup && (
                      <p className="text-xs text-blue-800 bg-blue-50 border border-blue-200 rounded-lg p-3 leading-relaxed">
                        Variabel lingkungan <code>ADMIN_PIN</code> belum diatur.
                        Silakan buat PIN Guru awal (4–32 karakter) untuk
                        mengamankan panel admin pada sesi ini.
                      </p>
                    )}
                    <input
                      type="password"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder={
                        requiresSetup
                          ? 'Buat PIN Guru baru (min 4 karakter)'
                          : 'Masukkan PIN Guru'
                      }
                      required
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    {pinError && (
                      <p className="text-xs text-red-700">{pinError}</p>
                    )}
                    <button
                      type="submit"
                      disabled={pinSubmitting}
                      className="w-full px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors cursor-pointer"
                    >
                      {pinSubmitting
                        ? 'Memverifikasi...'
                        : requiresSetup
                          ? 'Simpan & Aktifkan PIN Guru'
                          : 'Verifikasi PIN Guru'}
                    </button>
                  </>
                )}
              </form>
            )}
          </div>

          {/* Step 2: Google Teacher Account */}
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <UserCheck className="w-4 h-4 text-blue-700" />
                <span>Langkah 2: Otorisasi Cloud Firestore</span>
              </div>
              {firebaseUser && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Terhubung
                </span>
              )}
            </div>

            {firebaseUser ? (
              <div className="flex items-center justify-between gap-3 text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-3">
                <span className="truncate">
                  Masuk sebagai: <strong>{firebaseUser.email}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void signOutTeacher()}
                  className="text-red-700 font-semibold hover:underline shrink-0 cursor-pointer"
                >
                  Ganti Akun
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Hubungkan akun Google Guru terdaftar (
                  <span className="font-mono">
                    humaini.135@guru.smk.belajar.id
                  </span>
                  ) untuk membuka sinkronisasi data siswa dari Firebase.
                </p>
                {googleAuthError && (
                  <p className="text-xs text-red-700">{googleAuthError}</p>
                )}
                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={() => void handleGoogleSignIn()}
                  className="w-full px-4 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  {googleLoading
                    ? 'Membuka jendela Google...'
                    : 'Hubungkan Akun Google Guru'}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }

  // Student Detailed Evaluation View
  if (selectedSession) {
    const mcGrading = gradeMultipleChoice(selectedSession.mcAnswers);
    const essayResults = selectedSession.aiEvaluation?.hasil_esai ?? [];

    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Print Header */}
        <div className="hidden print-only border-b-2 border-slate-900 pb-4 mb-4">
          <h1 className="text-lg font-bold text-slate-900">
            LEMBAR EVALUASI INDIVIDU PESERTA DIDIK — SMKS SHALATIYAH BITIN
          </h1>
          <p className="text-xs text-slate-600">
            Mata Pelajaran: Customer Service &amp; Support (MPLB) · Guru
            Pengampu: Ahmad Humaini, S.AP
          </p>
        </div>

        {/* Action Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setSelectedSessionId(null)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Daftar Siswa
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak / Unduh Hasil PDF
            </button>
          </div>
        </div>

        {/* Student Header & Score Card */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {selectedSession.studentName}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Kelas {selectedSession.studentClass} · NISN{' '}
                <span className="font-mono tabular-nums">
                  {selectedSession.nisn}
                </span>{' '}
                · Diperbarui {formatDateTime(selectedSession.updatedAtMs)}
              </p>
            </div>
            <div className="text-left md:text-right">
              <p className="text-xs text-slate-500">Status Pengerjaan</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {selectedSession.status === 'completed'
                  ? 'Selesai Normal'
                  : selectedSession.status === 'auto_submitted'
                    ? 'Auto-Submit (Batas Pelanggaran)'
                    : 'Sedang Mengerjakan'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <p className="text-xs text-slate-500">Skor Total</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-blue-700">
                {selectedSession.totalScore} / 100
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Skor PG</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900">
                {selectedSession.mcScore} / 50
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Skor Esai AI</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900">
                {selectedSession.essayScore} / 50
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Literasi / Numerasi</p>
              <p className="text-base font-bold font-mono tabular-nums text-slate-900 mt-1">
                {selectedSession.literacyScore}% /{' '}
                {selectedSession.numeracyScore}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Pelanggaran Fokus</p>
              <p
                className={`text-xl font-bold font-mono tabular-nums ${
                  selectedSession.violationCount > 0
                    ? 'text-red-700'
                    : 'text-emerald-700'
                }`}
              >
                {selectedSession.violationCount} / {MAX_VIOLATIONS}
              </p>
            </div>
          </div>
        </section>

        {/* Violation Log History */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 print-break-inside-avoid">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900">
              Catatan Pelanggaran Fokus / Pindah Tab ({selectedViolations.length})
            </h2>
          </div>

          {selectedViolations.length === 0 ? (
            <p className="text-sm text-slate-500">
              Tidak ada pelanggaran pindah tab atau keluar mode layar penuh yang
              tercatat pada sesi ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              {selectedViolations.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-red-700">
                      Pelanggaran #{log.occurrenceNumber} ({log.type})
                    </p>
                    <p className="text-slate-700">{log.description}</p>
                  </div>
                  <span className="font-mono tabular-nums text-slate-500 shrink-0">
                    {formatDateTime(log.createdAtMs)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* AI Overall Summary */}
        {selectedSession.aiEvaluation?.evaluasi_keseluruhan && (
          <section className="bg-blue-50/70 border border-blue-200 rounded-xl p-6 space-y-2 print-break-inside-avoid">
            <h2 className="text-sm font-bold text-slate-900">
              Ringkasan Evaluasi AI (Literasi &amp; Numerasi)
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {selectedSession.aiEvaluation.evaluasi_keseluruhan}
            </p>
          </section>
        )}

        {/* Filter Tabs for PG / Essay */}
        <div className="no-print flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setDetailTab('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              detailTab === 'all'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua Evaluasi
          </button>
          <button
            type="button"
            onClick={() => setDetailTab('pg')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              detailTab === 'pg'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pembahasan PG (10)
          </button>
          <button
            type="button"
            onClick={() => setDetailTab('essay')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              detailTab === 'essay'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Review AI Esai (5)
          </button>
        </div>

        {/* Full Multiple Choice Review */}
        {(detailTab === 'all' || detailTab === 'pg') && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Pembahasan Lengkap Soal Pilihan Ganda
            </h2>
            <div className="space-y-4">
              {MC_QUESTIONS.map((q) => {
                const d = mcGrading.details.find((x) => x.number === q.number);
                const isCorrect = d?.isCorrect ?? false;
                return (
                  <div
                    key={q.number}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 print-break-inside-avoid"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Soal {q.number} · {q.competency} · {q.topic}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          isCorrect ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            Benar (+5)
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4" />
                            Salah (0)
                          </>
                        )}
                      </span>
                    </div>

                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                      {q.question}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <div>
                        <span className="text-slate-500">Jawaban Siswa: </span>
                        <strong className="font-mono text-slate-900">
                          {d?.studentAnswer ?? 'Kosong'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Kunci Jawaban: </span>
                        <strong className="font-mono text-emerald-700">
                          {q.correctAnswer}
                        </strong>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      <strong className="text-slate-800">Penjelasan: </strong>
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Full Essay AI Review */}
        {(detailTab === 'all' || detailTab === 'essay') && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Hasil Review AI Soal Esai Analitis
            </h2>
            <div className="space-y-4">
              {ESSAY_QUESTIONS.map((q) => {
                const evalItem = essayResults.find(
                  (item) => Number(item.nomor) === q.number
                );
                const ans = selectedSession.essayAnswers[String(q.number)] ?? '';
                return (
                  <div
                    key={q.number}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 print-break-inside-avoid"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Esai {q.number} · {q.competency} · {q.topic}
                      </span>
                      <span className="text-sm font-bold font-mono tabular-nums text-blue-700">
                        Skor AI: {evalItem?.skor ?? 0} / {q.maxPoints}
                      </span>
                    </div>

                    <p className="text-sm text-slate-800 leading-relaxed">
                      {q.question}
                    </p>

                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
                      <p className="text-xs font-semibold text-slate-500">
                        Jawaban Siswa:
                      </p>
                      <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                        {ans.trim() || '(Siswa tidak mengisi jawaban)'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-lg space-y-1">
                        <p className="font-semibold text-emerald-900">
                          Kelebihan (Review AI)
                        </p>
                        <p className="text-emerald-800 leading-relaxed">
                          {evalItem?.kelebihan || '-'}
                        </p>
                      </div>
                      <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-lg space-y-1">
                        <p className="font-semibold text-amber-900">
                          Perlu Diperbaiki (Review AI)
                        </p>
                        <p className="text-amber-900 leading-relaxed">
                          {evalItem?.perbaikan || '-'}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    );
  }

  // Main Admin Overview Table View
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Print Header */}
      <div className="hidden print-only border-b-2 border-slate-900 pb-4 mb-4">
        <h1 className="text-lg font-bold text-slate-900">
          REKAP NILAI &amp; PENGAWASAN UJIAN CBT — SMKS SHALATIYAH BITIN
        </h1>
        <p className="text-xs text-slate-600">
          Jurusan Manajemen Perkantoran dan Layanan Bisnis (MPLB) · Materi:
          Customer Service &amp; Support
        </p>
      </div>

      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            Panel Pengawas &amp; Evaluasi Guru · {firebaseUser?.email}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Dashboard Admin Ujian CBT MPLB
          </h1>
        </div>

        <div className="no-print flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak / Unduh Hasil PDF
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Keluar Admin
          </button>
        </div>
      </div>

      {firestoreError && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800"
        >
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">Kendala Sinkronisasi Firestore</p>
            <p>{firestoreError}</p>
          </div>
        </div>
      )}

      {/* 4 KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Peserta</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {kpiStats.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Rata-Rata Nilai Akhir</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
            {kpiStats.avgScore}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Sedang Mengerjakan</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {kpiStats.inProgress}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Pelanggaran Tab</p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
              kpiStats.totalViolations > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {kpiStats.totalViolations}
          </p>
        </div>
      </section>

      {/* Filters Toolbar */}
      <section className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama siswa atau NISN..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter kelas"
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">Semua Kelas</option>
            {availableClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'completed', label: 'Selesai' },
              { id: 'in_progress', label: 'Berlangsung' },
              { id: 'auto_submitted', label: 'Auto-Submit' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Data Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {dataLoading ? (
          <div className="p-8 space-y-3">
            <div className="h-10 bg-slate-100 rounded animate-pulse" />
            <div className="h-10 bg-slate-100 rounded animate-pulse" />
            <div className="h-10 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900">
              Belum ada data peserta yang sesuai filter
            </p>
            <p className="text-xs text-slate-500">
              Data peserta ujian akan muncul secara real-time begitu siswa
              memulai ujian dari Portal Siswa.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">NISN</th>
                  <th className="py-3 px-4">Status Pengerjaan</th>
                  <th className="py-3 px-4 text-right">Pelanggaran</th>
                  <th className="py-3 px-4 text-right">PG</th>
                  <th className="py-3 px-4 text-right">Esai AI</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Predikat</th>
                  <th className="no-print py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredSessions.map((s) => (
                  <tr
                    key={s.sessionId}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {s.studentName}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{s.studentClass}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                      {s.nisn}
                    </td>
                    <td className="py-3 px-4">
                      {s.status === 'completed' && (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          Selesai
                        </span>
                      )}
                      {s.status === 'in_progress' && (
                        <span className="inline-flex items-center gap-1.5 text-blue-700 font-medium">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          Sedang Ujian
                        </span>
                      )}
                      {s.status === 'auto_submitted' && (
                        <span className="inline-flex items-center gap-1.5 text-red-700 font-medium">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                          Auto-Submit
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                        s.violationCount > 0 ? 'text-red-700' : 'text-slate-600'
                      }`}
                    >
                      {s.violationCount}/{MAX_VIOLATIONS}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {s.status === 'in_progress' ? '-' : s.mcScore}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {s.status === 'in_progress' ? '-' : s.essayScore}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-slate-900">
                      {s.status === 'in_progress' ? '-' : s.totalScore}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {s.status === 'in_progress' ? 'Menunggu' : s.predicate}
                    </td>
                    <td className="no-print py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedSessionId(s.sessionId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Evaluasi
                        </button>
                        {deleteConfirmId === s.sessionId ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteSession(s.sessionId)}
                            className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors cursor-pointer"
                          >
                            Konfirmasi Hapus
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Hapus sesi ${s.studentName}`}
                            onClick={() => setDeleteConfirmId(s.sessionId)}
                            className="p-1.5 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
};
