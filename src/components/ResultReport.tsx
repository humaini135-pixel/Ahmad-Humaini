import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Printer,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  ESSAY_QUESTIONS,
  gradeMultipleChoice,
  MAX_VIOLATIONS,
  MC_QUESTIONS,
} from '../data/questionBank';
import type { ExamSessionRecord } from '../types/exam';

interface ResultReportProps {
  record: ExamSessionRecord;
  onRetry: () => void;
  onPrint: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins} menit ${secs} detik`;
}

export const ResultReport: React.FC<ResultReportProps> = ({
  record,
  onRetry,
  onPrint,
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'mc' | 'essay'>(
    'summary'
  );
  const mcGrading = gradeMultipleChoice(record.mcAnswers);
  const essayResults = record.aiEvaluation?.hasil_esai ?? [];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8">
      {/* Print-Only Formal School Header */}
      <div className="hidden print-only border-b-2 border-slate-900 pb-4 mb-6">
        <h1 className="text-lg font-bold text-slate-900">
          SMKS SHALATIYAH BITIN — LAPORAN HASIL UJIAN CBT HOTS
        </h1>
        <p className="text-xs text-slate-600">
          Kompetensi Keahlian Manajemen Perkantoran dan Layanan Bisnis (MPLB) ·
          Materi: Customer Service dan Support
        </p>
      </div>

      {/* Top Result Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-200">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-blue-700">
              Rapor Evaluasi Hasil Ujian · SMKS Shalatiyah Bitin
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {record.studentName}
            </h1>
            <p className="text-sm text-slate-600">
              Kelas {record.studentClass} · NISN{' '}
              <span className="font-mono tabular-nums">{record.nisn}</span> ·
              Durasi {formatDuration(record.durationSecondsUsed)}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Coba Lagi
            </button>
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

        {/* 4-Column Score Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
          <div>
            <p className="text-xs text-slate-500 mb-1">Skor Akhir Total</p>
            <p className="text-3xl font-bold text-blue-700 font-mono tabular-nums">
              {record.totalScore}
              <span className="text-base font-normal text-slate-400"> / 100</span>
            </p>
            <p className="text-xs font-semibold text-slate-700 mt-1 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-blue-700" />
              {record.predicate}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-1">Bagian A (Pilihan Ganda)</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {record.mcScore}
              <span className="text-sm font-normal text-slate-400"> / 50</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {mcGrading.correctCount} dari 10 soal benar
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-1">Bagian B (Esai AI)</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {record.essayScore}
              <span className="text-sm font-normal text-slate-400"> / 50</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Dinilai otomatis sesuai rubrik
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-1">Integritas Ujian</p>
            <p
              className={`text-2xl font-bold font-mono tabular-nums ${
                record.violationCount > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {record.violationCount} / {MAX_VIOLATIONS}
            </p>
            <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
              {record.isLockedByViolation ? (
                <>
                  <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                  Auto-Submit (Batas Pelanggaran)
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Dikumpulkan Normal
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Sub-navigation Tabs (Hidden on Print so all sections print cleanly) */}
      <div className="no-print flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('summary')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'summary'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Analisis Kompetensi
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mc')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'mc'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Pembahasan Pilihan Ganda (10)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('essay')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'essay'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Hasil Review AI Esai (5)
        </button>
      </div>

      {/* Competency Analysis Section */}
      {(activeTab === 'summary' || typeof window !== 'undefined') && (
        <section
          className={`${
            activeTab === 'summary' ? 'block' : 'hidden print-only'
          } bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 print-break-inside-avoid`}
        >
          <h2 className="text-lg font-bold text-slate-900">
            Analisis Kompetensi HOTS (Literasi &amp; Numerasi)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">
                  Aspek Literasi Layanan
                </span>
                <span className="text-sm font-bold font-mono tabular-nums text-blue-700">
                  {record.literacyScore}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-700 rounded-full"
                  style={{ width: `${Math.min(100, record.literacyScore)}%` }}
                />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Mencakup penanganan keluhan pelanggan, SOP eskalasi tiket,
                komunikasi asertif-empatik, Knowledge Base, dan transformasi
                Omnichannel CRM.
              </p>
            </div>

            <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">
                  Aspek Numerasi Operasional
                </span>
                <span className="text-sm font-bold font-mono tabular-nums text-emerald-700">
                  {record.numeracyScore}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{ width: `${Math.min(100, record.numeracyScore)}%` }}
                />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Mencakup perhitungan SLA, Net Promoter Score (NPS), kebutuhan
                agen, proyeksi FCR, efisiensi biaya kanal, dan utilisasi beban
                kerja tim.
              </p>
            </div>
          </div>

          <div className="p-5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              Evaluasi &amp; Rekomendasi Guru AI
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {record.aiEvaluation?.evaluasi_keseluruhan ||
                'Evaluasi keseluruhan belum tersedia.'}
            </p>
          </div>
        </section>
      )}

      {/* Multiple Choice Review */}
      <section
        className={`${
          activeTab === 'mc' ? 'block' : 'hidden print-only'
        } space-y-4`}
      >
        <h2 className="text-lg font-bold text-slate-900">
          Pembahasan Soal Pilihan Ganda (Bagian A)
        </h2>
        <div className="space-y-4">
          {MC_QUESTIONS.map((q) => {
            const detail = mcGrading.details.find((d) => d.number === q.number);
            const isCorrect = detail?.isCorrect ?? false;
            return (
              <div
                key={q.number}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3 print-break-inside-avoid"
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
                        Benar (+5 poin)
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        Salah (0 poin)
                      </>
                    )}
                  </span>
                </div>

                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                  {q.question}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                  <div>
                    <span className="text-slate-500">Jawaban Anda: </span>
                    <strong className="font-mono text-slate-900">
                      {detail?.studentAnswer ?? 'Tidak Dijawab'}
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
                  <strong className="text-slate-800">Pembahasan: </strong>
                  {q.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI Essay Review */}
      <section
        className={`${
          activeTab === 'essay' ? 'block' : 'hidden print-only'
        } space-y-4`}
      >
        <h2 className="text-lg font-bold text-slate-900">
          Hasil Review AI Soal Esai Analitis (Bagian B)
        </h2>
        <div className="space-y-4">
          {ESSAY_QUESTIONS.map((q) => {
            const evalItem = essayResults.find(
              (item) => Number(item.nomor) === q.number
            );
            const studentAns = record.essayAnswers[String(q.number)] ?? '';
            return (
              <div
                key={q.number}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 print-break-inside-avoid"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600">
                    Esai {q.number} · {q.competency} · {q.topic}
                  </span>
                  <span className="text-sm font-bold font-mono tabular-nums text-blue-700">
                    Skor: {evalItem?.skor ?? 0} / {q.maxPoints}
                  </span>
                </div>

                <p className="text-sm text-slate-800 leading-relaxed">
                  {q.question}
                </p>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1">
                  <p className="text-xs font-semibold text-slate-500">
                    Jawaban Anda:
                  </p>
                  <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {studentAns.trim() || '(Tidak ada jawaban yang diisi)'}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-lg space-y-1">
                    <p className="font-semibold text-emerald-900">
                      Hal yang Sudah Tepat (Kelebihan)
                    </p>
                    <p className="text-emerald-800 leading-relaxed">
                      {evalItem?.kelebihan || '-'}
                    </p>
                  </div>
                  <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-lg space-y-1">
                    <p className="font-semibold text-amber-900">
                      Saran Perbaikan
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

      {/* Print Footer */}
      <div className="hidden print-only pt-6 border-t border-slate-300 text-xs text-slate-500 text-center">
        Dibuat oleh Ahmad Humaini, S.AP · SMKS Shalatiyah Bitin · Tahun 2026
      </div>
    </main>
  );
};
