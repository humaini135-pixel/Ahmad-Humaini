/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamWorkspace } from './components/ExamWorkspace';
import { Footer } from './components/Footer';
import { ResultReport } from './components/ResultReport';
import { StudentPortal } from './components/StudentPortal';
import { TopBar, type AppViewMode } from './components/TopBar';
import { createExamSession } from './lib/firebase';
import type { ExamSessionRecord } from './types/exam';

export default function App() {
  const [viewMode, setViewMode] = useState<AppViewMode>('student');
  const [activeSession, setActiveSession] = useState<{
    sessionId: string;
    studentName: string;
    studentClass: string;
    nisn: string;
  } | null>(null);
  const [latestResult, setLatestResult] = useState<ExamSessionRecord | null>(
    null
  );
  const [isStartingExam, setIsStartingExam] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const handleStartExam = async (identity: {
    studentName: string;
    studentClass: string;
    nisn: string;
  }) => {
    setStartError(null);
    setIsStartingExam(true);

    const sessionId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `ses-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    try {
      await createExamSession(
        sessionId,
        identity.studentName,
        identity.studentClass,
        identity.nisn
      );
      setActiveSession({
        sessionId,
        studentName: identity.studentName,
        studentClass: identity.studentClass,
        nisn: identity.nisn,
      });
      setViewMode('exam');
    } catch (error) {
      let msg =
        'Gagal membuat sesi ujian di database cloud. Periksa koneksi internet Anda.';
      if (error instanceof Error) {
        try {
          const parsed = JSON.parse(error.message);
          if (parsed?.error) msg = `Gagal memulai sesi: ${parsed.error}`;
        } catch {
          msg = error.message;
        }
      }
      setStartError(msg);
    } finally {
      setIsStartingExam(false);
    }
  };

  const handleExamCompleted = (result: ExamSessionRecord) => {
    setLatestResult(result);
    setActiveSession(null);
    setViewMode('result');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleNavigate = (target: 'student' | 'admin') => {
    if (viewMode === 'exam') return;
    if (target === 'student') {
      setViewMode('student');
    } else {
      setViewMode('admin');
    }
  };

  const handleRetryExam = () => {
    setActiveSession(null);
    setViewMode('student');
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <TopBar
          activeMode={viewMode}
          onNavigate={handleNavigate}
          canPrint={viewMode === 'result' || viewMode === 'admin'}
          onPrint={handlePrint}
          isExamRunning={viewMode === 'exam'}
        />

        <div className="flex-1">
          {viewMode === 'student' && (
            <StudentPortal
              onStartExam={handleStartExam}
              isStarting={isStartingExam}
              startError={startError}
              lastResultAvailable={Boolean(latestResult)}
              onViewLastResult={() => {
                if (latestResult) setViewMode('result');
              }}
            />
          )}

          {viewMode === 'exam' && activeSession && (
            <ExamWorkspace
              sessionId={activeSession.sessionId}
              studentName={activeSession.studentName}
              studentClass={activeSession.studentClass}
              nisn={activeSession.nisn}
              onCompleted={handleExamCompleted}
            />
          )}

          {viewMode === 'result' && latestResult && (
            <ResultReport
              record={latestResult}
              onRetry={handleRetryExam}
              onPrint={handlePrint}
            />
          )}

          {viewMode === 'admin' && <AdminDashboard onPrint={handlePrint} />}
        </div>

        {viewMode !== 'exam' && <Footer />}
      </div>
    </ErrorBoundary>
  );
}
