import React from 'react';
import { Printer, ShieldCheck } from 'lucide-react';

export type AppViewMode = 'student' | 'exam' | 'result' | 'admin';

interface TopBarProps {
  activeMode: AppViewMode;
  onNavigate: (target: 'student' | 'admin') => void;
  canPrint?: boolean;
  onPrint?: () => void;
  isExamRunning?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeMode,
  onNavigate,
  canPrint = false,
  onPrint,
  isExamRunning = false,
}) => {
  if (isExamRunning) {
    return null;
  }

  return (
    <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('student')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer hover:text-blue-700 transition-colors"
        >
          CBT MPLB Shalatiyah
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="flex items-center gap-6 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onNavigate('student')}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeMode === 'student' || activeMode === 'result'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Portal Siswa
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeMode === 'admin'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Dashboard Admin
          </button>
        </nav>

        {/* Zone 3: Single contextual primary action */}
        <div className="flex items-center shrink-0">
          {canPrint && onPrint ? (
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak / Unduh Hasil PDF
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onNavigate(activeMode === 'admin' ? 'student' : 'admin')
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              {activeMode === 'admin' ? 'Tampilan Siswa' : 'Panel Guru'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
