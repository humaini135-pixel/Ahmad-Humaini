import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Maximize2,
  RotateCcw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  ESSAY_QUESTIONS,
  EXAM_DURATION_SECONDS,
  gradeMultipleChoice,
  getPredicate,
  MAX_VIOLATIONS,
  MC_QUESTIONS,
} from '../data/questionBank';
import {
  logExamViolation,
  submitExamResult,
  updateExamProgress,
} from '../lib/firebase';
import type {
  AiEvaluationResult,
  ExamSessionRecord,
  McOptionKey,
  ViolationType,
} from '../types/exam';

interface ExamWorkspaceProps {
  sessionId: string;
  studentName: string;
  studentClass: string;
  nisn: string;
  onCompleted: (result: ExamSessionRecord) => void;
}

type ActiveSection = 'mc' | 'essay';

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export const ExamWorkspace: React.FC<ExamWorkspaceProps> = ({
  sessionId,
  studentName,
  studentClass,
  nisn,
  onCompleted,
}) => {
  const [section, setSection] = useState<ActiveSection>('mc');
  const [mcIndex, setMcIndex] = useState(0); // 0..9
  const [essayIndex, setEssayIndex] = useState(0); // 0..4
  const [mcAnswers, setMcAnswers] = useState<Record<string, McOptionKey>>({});
  const [essayAnswers, setEssayAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(EXAM_DURATION_SECONDS);
  const [violationCount, setViolationCount] = useState(0);
  const [warningModal, setWarningModal] = useState<{
    open: boolean;
    message: string;
    count: number;
  }>({ open: false, message: '', count: 0 });
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gradingError, setGradingError] = useState<string | null>(null);
  const [fullscreenSupported, setFullscreenSupported] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [saveIndicator, setSaveIndicator] = useState<'saved' | 'saving'>('saved');

  // Refs for synchronous access in event listeners and timers
  const mcAnswersRef = useRef(mcAnswers);
  const essayAnswersRef = useRef(essayAnswers);
  const secondsLeftRef = useRef(secondsLeft);
  const violationCountRef = useRef(violationCount);
  const isSubmittingRef = useRef(false);
  const isFinishedRef = useRef(false);
  const lastViolationAtRef = useRef(0);
  const fullscreenRequestedOnceRef = useRef(false);

  mcAnswersRef.current = mcAnswers;
  essayAnswersRef.current = essayAnswers;
  secondsLeftRef.current = secondsLeft;
  violationCountRef.current = violationCount;

  const requestFullscreenSafe = useCallback(async () => {
    try {
      if (
        document.documentElement.requestFullscreen &&
        !document.fullscreenElement
      ) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
        setFullscreenSupported(true);
      }
    } catch {
      setFullscreenSupported(false);
    }
  }, []);

  // Enter fullscreen immediately on mount
  useEffect(() => {
    if (!fullscreenRequestedOnceRef.current) {
      fullscreenRequestedOnceRef.current = true;
      void requestFullscreenSafe();
    }
  }, [requestFullscreenSafe]);

  const executeSubmission = useCallback(
    async (lockedByViolation: boolean) => {
      if (isFinishedRef.current || isSubmittingRef.current) return;
      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setConfirmSubmitOpen(false);
      setWarningModal({ open: false, message: '', count: violationCountRef.current });
      setGradingError(null);

      const currentMc = mcAnswersRef.current;
      const currentEssay = essayAnswersRef.current;
      const durationUsed = EXAM_DURATION_SECONDS - secondsLeftRef.current;
      const mcSummary = gradeMultipleChoice(currentMc);

      try {
        const response = await fetch('/api/grade-essays', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentName,
            studentClass,
            essayAnswers: currentEssay,
            mcLiteracyCorrect: mcSummary.literacyCorrect,
            mcNumeracyCorrect: mcSummary.numeracyCorrect,
          }),
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(
            payload?.error || 'Gagal mengevaluasi jawaban esai dengan Gemini AI.'
          );
        }

        const aiEvaluation: AiEvaluationResult = {
          hasil_esai: Array.isArray(payload.hasil_esai) ? payload.hasil_esai : [],
          evaluasi_keseluruhan: String(payload.evaluasi_keseluruhan ?? ''),
        };

        const essayScoreRaw = aiEvaluation.hasil_esai.reduce(
          (acc, item) => acc + Number(item.skor ?? 0),
          0
        );
        const essayScore = Math.max(
          0,
          Math.min(50, Math.round(essayScoreRaw * 10) / 10)
        );
        const totalScore = Math.max(
          0,
          Math.min(100, Math.round((mcSummary.mcScore + essayScore) * 10) / 10)
        );
        const predicate = getPredicate(totalScore);

        // Calculate Literacy (5 PG * 5 = 25 + 3 Essay * 10 = 30 -> 55 pts) and Numeracy (5 PG * 5 = 25 + 2 Essay * 10 = 20 -> 45 pts)
        const essayLitScore = aiEvaluation.hasil_esai
          .filter((item) => [1, 3, 5].includes(Number(item.nomor)))
          .reduce((sum, item) => sum + Number(item.skor ?? 0), 0);
        const essayNumScore = aiEvaluation.hasil_esai
          .filter((item) => [2, 4].includes(Number(item.nomor)))
          .reduce((sum, item) => sum + Number(item.skor ?? 0), 0);

        const literacyScore = Math.round(
          ((mcSummary.literacyCorrect * 5 + essayLitScore) / 55) * 100
        );
        const numeracyScore = Math.round(
          ((mcSummary.numeracyCorrect * 5 + essayNumScore) / 45) * 100
        );

        const finalStatus = lockedByViolation ? 'auto_submitted' : 'completed';
        const finalViolations = violationCountRef.current;

        await submitExamResult(sessionId, {
          status: finalStatus,
          mcAnswers: currentMc,
          essayAnswers: currentEssay,
          mcScore: mcSummary.mcScore,
          essayScore,
          totalScore,
          predicate,
          literacyScore,
          numeracyScore,
          aiEvaluation,
          violationCount: finalViolations,
          isLockedByViolation: lockedByViolation,
          durationSecondsUsed: durationUsed,
        });

        isFinishedRef.current = true;
        if (document.fullscreenElement && document.exitFullscreen) {
          void document.exitFullscreen().catch(() => {});
        }

        onCompleted({
          sessionId,
          studentName,
          studentClass,
          nisn,
          status: finalStatus,
          mcAnswers: currentMc,
          essayAnswers: currentEssay,
          mcScore: mcSummary.mcScore,
          essayScore,
          totalScore,
          predicate,
          literacyScore,
          numeracyScore,
          aiEvaluation,
          violationCount: finalViolations,
          isLockedByViolation: lockedByViolation,
          durationSecondsUsed: durationUsed,
          createdAtMs: Date.now() - durationUsed * 1000,
          updatedAtMs: Date.now(),
        });
      } catch (error) {
        isSubmittingRef.current = false;
        setGradingError(
          error instanceof Error
            ? error.message
            : 'Terjadi kesalahan saat mengirim jawaban ke AI.'
        );
      }
    },
    [nisn, onCompleted, sessionId, studentClass, studentName]
  );

  // Countdown timer (3 hours)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (isFinishedRef.current || isSubmittingRef.current) return;
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void executeSubmission(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [executeSubmission]);

  // Periodic sync progress to Firestore every 15 seconds
  useEffect(() => {
    const syncTimer = window.setInterval(() => {
      if (isFinishedRef.current || isSubmittingRef.current) return;
      setSaveIndicator('saving');
      void updateExamProgress(sessionId, {
        mcAnswers: mcAnswersRef.current,
        essayAnswers: essayAnswersRef.current,
        violationCount: violationCountRef.current,
        isLockedByViolation: violationCountRef.current >= MAX_VIOLATIONS,
        durationSecondsUsed: EXAM_DURATION_SECONDS - secondsLeftRef.current,
      }).finally(() => setSaveIndicator('saved'));
    }, 15000);
    return () => window.clearInterval(syncTimer);
  }, [sessionId]);

  const recordViolation = useCallback(
    async (type: ViolationType, description: string) => {
      if (isFinishedRef.current || isSubmittingRef.current) return;
      const now = Date.now();
      if (now - lastViolationAtRef.current < 2000) return;
      lastViolationAtRef.current = now;

      const nextCount = Math.min(MAX_VIOLATIONS, violationCountRef.current + 1);
      violationCountRef.current = nextCount;
      setViolationCount(nextCount);

      const violationId = `${now}-${Math.random().toString(36).slice(2, 8)}`;
      const isLimitReached = nextCount >= MAX_VIOLATIONS;

      try {
        await logExamViolation(sessionId, {
          violationId,
          type,
          description,
          occurrenceNumber: nextCount,
        });
        await updateExamProgress(sessionId, {
          mcAnswers: mcAnswersRef.current,
          essayAnswers: essayAnswersRef.current,
          violationCount: nextCount,
          isLockedByViolation: isLimitReached,
          durationSecondsUsed: EXAM_DURATION_SECONDS - secondsLeftRef.current,
        });
      } catch (err) {
        console.error('Gagal mencatat log pelanggaran:', err);
      }

      if (isLimitReached) {
        void executeSubmission(true);
      } else {
        setWarningModal({
          open: true,
          message: description,
          count: nextCount,
        });
      }
    },
    [executeSubmission, sessionId]
  );

  // Anti-cheat listeners: visibilitychange, blur, fullscreenchange, and restricted shortcuts
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        void recordViolation(
          'tab_switch',
          'Siswa berpindah ke tab atau aplikasi lain saat ujian berlangsung.'
        );
      }
    };

    const handleWindowBlur = () => {
      void recordViolation(
        'window_blur',
        'Jendela ujian kehilangan fokus (membuka aplikasi lain atau pop-up eksternal).'
      );
    };

    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active && fullscreenSupported && !isFinishedRef.current && !isSubmittingRef.current) {
        void recordViolation(
          'fullscreen_exit',
          'Siswa keluar dari mode layar penuh (Fullscreen) sebelum ujian selesai.'
        );
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      if (
        (isCtrlOrMeta && ['t', 'n', 'w', 'r', 'p', 'u'].includes(key)) ||
        (isCtrlOrMeta && e.shiftKey && ['i', 'j', 'c'].includes(key)) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        void recordViolation(
          'restricted_shortcut',
          `Mencoba menggunakan pintasan terlarang (${e.key.toUpperCase()}).`
        );
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [fullscreenSupported, recordViolation]);

  const handleSelectMc = (qNum: number, option: McOptionKey) => {
    setMcAnswers((prev) => {
      const next = { ...prev, [String(qNum)]: option };
      mcAnswersRef.current = next;
      return next;
    });
  };

  const handleChangeEssay = (qNum: number, text: string) => {
    const trimmed = text.slice(0, 5000);
    setEssayAnswers((prev) => {
      const next = { ...prev, [String(qNum)]: trimmed };
      essayAnswersRef.current = next;
      return next;
    });
  };

  const answeredMcCount = MC_QUESTIONS.filter(
    (q) => Boolean(mcAnswers[String(q.number)])
  ).length;
  const answeredEssayCount = ESSAY_QUESTIONS.filter(
    (q) => Boolean(essayAnswers[String(q.number)]?.trim())
  ).length;

  const currentMcQuestion = MC_QUESTIONS[mcIndex];
  const currentEssayQuestion = ESSAY_QUESTIONS[essayIndex];

  // AI Loading or Error Screen during submission
  if (isSubmitting) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
          {gradingError ? (
            <>
              <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-slate-900">
                  Evaluasi AI Terkendala
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {gradingError}
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => void executeSubmission(violationCount >= MAX_VIOLATIONS)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Coba Lagi
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-slate-900">
                  Sistem AI sedang memeriksa jawaban esai Anda...
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Mohon tunggu sebentar. Guru penilai berbasis Gemini AI sedang
                  mencocokkan 5 jawaban esai Anda dengan rubrik kompetensi
                  MPLB dan menyusun analisis Literasi serta Numerasi.
                </p>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="h-full bg-blue-700 w-2/3 animate-pulse rounded-full" />
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col select-none">
      {/* Sticky Exam Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">
              {studentName}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {studentClass} · NISN{' '}
              <span className="font-mono tabular-nums">{nisn}</span>
            </p>
          </div>

          <div className="flex items-center gap-4 sm:gap-6 shrink-0">
            {/* Integrity Counter */}
            <div
              className={`hidden sm:flex items-center gap-2 text-xs font-medium ${
                violationCount > 0 ? 'text-red-700' : 'text-slate-600'
              }`}
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                Pelanggaran Fokus:{' '}
                <strong className="font-mono tabular-nums">
                  {violationCount}/{MAX_VIOLATIONS}
                </strong>
              </span>
            </div>

            {/* Countdown Timer */}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-mono font-semibold tabular-nums ${
                secondsLeft < 600
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4 text-blue-700 shrink-0" />
              <span>{formatCountdown(secondsLeft)}</span>
            </div>

            {!isFullscreen && fullscreenSupported && (
              <button
                type="button"
                onClick={() => void requestFullscreenSafe()}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Layar Penuh
              </button>
            )}

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Selesai &amp; Kumpulkan Ujian
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Zone Workspace */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Question Canvas */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          {/* Section Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-200">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setSection('mc')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  section === 'mc'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bagian A: Pilihan Ganda ({answeredMcCount}/10)
              </button>
              <button
                type="button"
                onClick={() => setSection('essay')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  section === 'essay'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bagian B: Esai Analitis ({answeredEssayCount}/5)
              </button>
            </div>
            <span className="text-xs text-slate-500">
              {saveIndicator === 'saving'
                ? 'Menyimpan progres...'
                : 'Tersinkronisasi ke Cloud'}
            </span>
          </div>

          {section === 'mc' ? (
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-blue-700">
                  Soal PG Nomor {currentMcQuestion.number}
                </span>
                <span aria-hidden="true">·</span>
                <span>Aspek {currentMcQuestion.competency}</span>
                <span aria-hidden="true">·</span>
                <span>{currentMcQuestion.topic}</span>
              </div>

              <div className="text-[15px] sm:text-base text-slate-800 leading-relaxed whitespace-pre-line max-w-[70ch]">
                {currentMcQuestion.question}
              </div>

              <div className="space-y-3 pt-2">
                {currentMcQuestion.options.map((opt) => {
                  const selected =
                    mcAnswers[String(currentMcQuestion.number)] === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        handleSelectMc(currentMcQuestion.number, opt.key)
                      }
                      className={`w-full text-left flex items-start gap-3.5 p-4 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-blue-50 border-blue-600 text-slate-900'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-blue-700 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span className="text-sm leading-relaxed">{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {/* Navigation Footer */}
              <div className="flex items-center justify-between pt-6 border-t border-slate-200">
                <button
                  type="button"
                  disabled={mcIndex === 0}
                  onClick={() => setMcIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Sebelumnya
                </button>
                {mcIndex < MC_QUESTIONS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setMcIndex((i) => Math.min(MC_QUESTIONS.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                  >
                    Soal Berikutnya
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSection('essay');
                      setEssayIndex(0);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                  >
                    Lanjut ke Bagian B (Esai)
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-blue-700">
                  Soal Esai Nomor {currentEssayQuestion.number}
                </span>
                <span aria-hidden="true">·</span>
                <span>Aspek {currentEssayQuestion.competency}</span>
                <span aria-hidden="true">·</span>
                <span>{currentEssayQuestion.topic}</span>
                <span aria-hidden="true">·</span>
                <span>Maks {currentEssayQuestion.maxPoints} poin</span>
              </div>

              <div className="text-[15px] sm:text-base text-slate-800 leading-relaxed whitespace-pre-line max-w-[70ch]">
                {currentEssayQuestion.question}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`essay-${currentEssayQuestion.number}`}
                  className="block text-xs font-semibold text-slate-700"
                >
                  Ketik Analisis Jawaban Anda di Bawah Ini:
                </label>
                <textarea
                  id={`essay-${currentEssayQuestion.number}`}
                  rows={8}
                  value={essayAnswers[String(currentEssayQuestion.number)] ?? ''}
                  onChange={(e) =>
                    handleChangeEssay(
                      currentEssayQuestion.number,
                      e.target.value
                    )
                  }
                  placeholder="Tuliskan analisis terstruktur, argumen logis, atau perhitungan langkah demi langkah Anda di sini..."
                  maxLength={5000}
                  className="w-full p-4 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 select-text"
                />
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                  <span>
                    {(
                      essayAnswers[String(currentEssayQuestion.number)] ?? ''
                    ).trim().length > 0
                      ? 'Terisi'
                      : 'Belum dijawab'}
                  </span>
                  <span>
                    {
                      (essayAnswers[String(currentEssayQuestion.number)] ?? '')
                        .length
                    }{' '}
                    / 5000 karakter
                  </span>
                </div>
              </div>

              {/* Navigation Footer */}
              <div className="flex items-center justify-between pt-6 border-t border-slate-200">
                {essayIndex > 0 ? (
                  <button
                    type="button"
                    onClick={() => setEssayIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Esai Sebelumnya
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSection('mc');
                      setMcIndex(MC_QUESTIONS.length - 1);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Kembali ke Bagian A
                  </button>
                )}

                {essayIndex < ESSAY_QUESTIONS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setEssayIndex((i) =>
                        Math.min(ESSAY_QUESTIONS.length - 1, i + 1)
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                  >
                    Esai Berikutnya
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmitOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Selesai &amp; Kumpulkan Ujian
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Question Navigation Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Navigasi Nomor Soal
            </h3>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-blue-700 inline-block" />
                Aktif
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-600 inline-block" />
                Sudah Dijawab
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-100 border border-slate-300 inline-block" />
                Belum Dijawab
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-700">
              Bagian A · Pilihan Ganda ({answeredMcCount}/10)
            </p>
            <div className="grid grid-cols-5 gap-2">
              {MC_QUESTIONS.map((q, idx) => {
                const isAnswered = Boolean(mcAnswers[String(q.number)]);
                const isActive = section === 'mc' && mcIndex === idx;
                return (
                  <button
                    key={q.number}
                    type="button"
                    onClick={() => {
                      setSection('mc');
                      setMcIndex(idx);
                    }}
                    className={`h-10 rounded-lg text-xs font-mono font-semibold tabular-nums border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : isAnswered
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {q.number}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-700">
              Bagian B · Esai Analitis ({answeredEssayCount}/5)
            </p>
            <div className="grid grid-cols-5 gap-2">
              {ESSAY_QUESTIONS.map((q, idx) => {
                const isAnswered = Boolean(
                  essayAnswers[String(q.number)]?.trim()
                );
                const isActive = section === 'essay' && essayIndex === idx;
                return (
                  <button
                    key={q.number}
                    type="button"
                    onClick={() => {
                      setSection('essay');
                      setEssayIndex(idx);
                    }}
                    className={`h-10 rounded-lg text-xs font-mono font-semibold tabular-nums border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : isAnswered
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    E{q.number}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-600">
            <p>
              Pelanggaran Fokus Tercatat:{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {violationCount} / {MAX_VIOLATIONS}
              </strong>
            </p>
            <p className="leading-relaxed text-slate-500">
              Jangan berpindah tab atau keluar dari layar penuh selama ujian
              berlangsung.
            </p>
          </div>
        </aside>
      </div>

      {/* Warning Modal on Tab Switch / Fullscreen Exit */}
      {warningModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-red-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-700">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold text-slate-900">
                Peringatan Integritas ({warningModal.count}/{MAX_VIOLATIONS})
              </h3>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {warningModal.message}
            </p>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
              Kejadian ini telah dicatat ke Dashboard Admin. Sisa toleransi
              sebelum ujian dikunci otomatis:{' '}
              <strong>
                {MAX_VIOLATIONS - warningModal.count} pelanggaran lagi
              </strong>
              .
            </div>
            <button
              type="button"
              onClick={() => {
                setWarningModal({
                  open: false,
                  message: '',
                  count: warningModal.count,
                });
                void requestFullscreenSafe();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              Kembali ke Layar Penuh &amp; Lanjutkan Ujian
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal Before Submitting */}
      {confirmSubmitOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">
                Kumpulkan Ujian Sekarang?
              </h3>
              <p className="text-sm text-slate-600">
                Setelah dikumpulkan, jawaban tidak dapat diubah lagi dan sistem
                AI akan langsung memeriksa 5 soal esai Anda.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Pilihan Ganda Dijawab</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {answeredMcCount} / 10
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Esai Analitis Dijawab</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {answeredEssayCount} / 5
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Sisa Waktu</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatCountdown(secondsLeft)}
                </span>
              </div>
            </div>

            {(answeredMcCount < 10 || answeredEssayCount < 5) && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                Masih ada soal yang belum dijawab. Anda tetap dapat mengumpulkan
                atau kembali memeriksa jawaban.
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Periksa Kembali
              </button>
              <button
                type="button"
                onClick={() => void executeSubmission(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                Ya, Kumpulkan Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
