import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="no-print border-t border-slate-200 bg-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <p className="font-medium text-slate-700">
          Dibuat oleh Ahmad Humaini, S.AP · SMKS Shalatiyah Bitin · Tahun 2026
        </p>
        <p className="text-slate-500">
          Jurusan Manajemen Perkantoran dan Layanan Bisnis (MPLB)
        </p>
      </div>
    </footer>
  );
};
