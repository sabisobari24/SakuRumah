import React from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, shiftMonthKey } from '../lib/formatters';

interface MonthSwitcherProps {
  selectedMonth: string;
  onChangeMonth: (nextMonth: string) => void;
}

export const MonthSwitcher: React.FC<MonthSwitcherProps> = ({
  selectedMonth,
  onChangeMonth,
}) => {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-1 shadow-xs max-w-full">
      <button
        type="button"
        onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, -1))}
        aria-label="Bulan sebelumnya"
        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 active:scale-95 transition-all shrink-0"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <label className="relative min-h-[40px] px-2.5 sm:px-3.5 rounded-xl hover:bg-blue-50/70 dark:hover:bg-slate-800/70 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors min-w-0">
        <Calendar className="w-3.5 h-3.5 text-[#005CE6] dark:text-sky-400 shrink-0" />
        <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap truncate">
          {formatMonthLabel(selectedMonth)}
        </span>
        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => {
            if (e.target.value) onChangeMonth(e.target.value);
          }}
          aria-label="Pilih bulan"
          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
        />
      </label>

      <button
        type="button"
        onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, 1))}
        aria-label="Bulan berikutnya"
        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 active:scale-95 transition-all shrink-0"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};
