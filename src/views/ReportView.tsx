import React, { useMemo } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Printer,
} from 'lucide-react';
import { MonthSwitcher } from '../components/MonthSwitcher';
import {
  computeBudgetStatuses,
  computeHealthCheck,
  computeMonthlySummary,
  exportTransactionsCSV,
} from '../lib/analytics';
import {
  formatCompactIDR,
  formatIDR,
  formatShortMonthLabel,
  getRecentMonthKeys,
  shiftMonthKey,
} from '../lib/formatters';
import { Budget, Family, Goal, Transaction } from '../types/finance';

interface ReportViewProps {
  family: Family;
  selectedMonth: string;
  onChangeMonth: (nextMonth: string) => void;
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
}

export const ReportView: React.FC<ReportViewProps> = ({
  family,
  selectedMonth,
  onChangeMonth,
  transactions,
  budgets,
  goals,
}) => {
  const prevMonth = shiftMonthKey(selectedMonth, -1);

  const currentSummary = useMemo(
    () => computeMonthlySummary(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  const prevSummary = useMemo(
    () => computeMonthlySummary(transactions, budgets, prevMonth),
    [transactions, budgets, prevMonth]
  );

  const budgetStatuses = useMemo(
    () => computeBudgetStatuses(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  const healthCheck = useMemo(
    () => computeHealthCheck(currentSummary, budgetStatuses, goals, family),
    [currentSummary, budgetStatuses, goals, family]
  );

  const sixMonthSeries = useMemo(() => {
    const keys = getRecentMonthKeys(6, selectedMonth);
    return keys.map((k) => computeMonthlySummary(transactions, budgets, k));
  }, [transactions, budgets, selectedMonth]);

  const maxChartVal = useMemo(() => {
    return sixMonthSeries.reduce(
      (max, s) => Math.max(max, s.income, s.expense, s.totalSavedAndInvested),
      1_000_000
    );
  }, [sixMonthSeries]);

  const formatDelta = (curr: number, prev: number) => {
    const diff = curr - prev;
    if (prev === 0 && curr === 0) return 'Bulan baru';
    if (prev === 0) return `+${formatCompactIDR(diff)}`;
    const pct = (diff / prev) * 100;
    const sign = diff >= 0 ? '+' : '';
    return `${sign}${formatCompactIDR(diff)} (${sign}${pct.toFixed(0)}%)`;
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white whitespace-nowrap text-center sm:text-left">
          Laporan
        </h1>

        <div className="no-print flex justify-center">
          <MonthSwitcher
            selectedMonth={selectedMonth}
            onChangeMonth={onChangeMonth}
            className="min-w-[210px]"
          />
        </div>

        <div className="no-print flex items-center justify-center sm:justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportTransactionsCSV(transactions, selectedMonth, family.name)}
            className="min-h-[40px] sm:min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-semibold px-3.5 py-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#005CE6] dark:text-sky-400" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] sm:min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white text-xs font-semibold px-3.5 py-2 whitespace-nowrap shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* 4 Responsive Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Pendapatan',
            val: currentSummary.income,
            prev: prevSummary.income,
            color: 'text-green-600 dark:text-green-400',
          },
          {
            label: 'Pengeluaran',
            val: currentSummary.expense,
            prev: prevSummary.expense,
            color: 'text-rose-600 dark:text-rose-400',
          },
          {
            label: 'Tabungan + Inv',
            val: currentSummary.totalSavedAndInvested,
            prev: prevSummary.totalSavedAndInvested,
            color: 'text-amber-600 dark:text-amber-400',
          },
          {
            label: 'Arus Kas Bersih',
            val: currentSummary.netCashflow,
            prev: prevSummary.netCashflow,
            color:
              currentSummary.netCashflow >= 0
                ? 'text-[#005CE6] dark:text-sky-400'
                : 'text-rose-600 dark:text-rose-400',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-5 space-y-1 min-w-0"
          >
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {card.label}
            </p>
            <p className={`font-mono text-sm sm:text-lg lg:text-xl font-bold truncate ${card.color}`}>
              {formatIDR(card.val)}
            </p>
            <p className="text-[10px] sm:text-[11px] font-mono text-slate-400 truncate">
              {formatDelta(card.val, card.prev)}
            </p>
          </div>
        ))}
      </div>

      {/* 6-Month Chart + Health Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Tren 6 Bulan
            </h2>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-green-500" /> Masuk
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Keluar
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0066EE]" /> Simpan
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto no-scrollbar">
            <svg viewBox="0 0 600 220" className="w-full h-44 sm:h-52" role="img">
              {[0.25, 0.5, 0.75, 1].map((step) => {
                const y = 180 - step * 150;
                const val = maxChartVal * step;
                const axisLabel =
                  val >= 1_000_000
                    ? `${(val / 1_000_000).toFixed(1).replace('.0', '')}jt`
                    : `${Math.round(val / 1_000)}rb`;
                return (
                  <g key={step}>
                    <line
                      x1="48"
                      y1={y}
                      x2="584"
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="42"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {axisLabel}
                    </text>
                  </g>
                );
              })}

              {sixMonthSeries.map((s, idx) => {
                const groupX = 65 + idx * 88;
                const hIncome = Math.max(2, (s.income / maxChartVal) * 150);
                const hExpense = Math.max(2, (s.expense / maxChartVal) * 150);
                const hSaved = Math.max(2, (s.totalSavedAndInvested / maxChartVal) * 150);

                return (
                  <g key={s.monthKey}>
                    <rect x={groupX} y={180 - hIncome} width="16" height={hIncome} rx="4" fill="#22C55E" />
                    <rect x={groupX + 19} y={180 - hExpense} width="16" height={hExpense} rx="4" fill="#F59E0B" />
                    <rect x={groupX + 38} y={180 - hSaved} width="16" height={hSaved} rx="4" fill="#0066EE" />
                    <text
                      x={groupX + 27}
                      y="202"
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[11px] font-semibold"
                    >
                      {formatShortMonthLabel(s.monthKey)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Concise Health Check */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Kesehatan Kas
            </h2>
            <span className="text-xs font-bold text-green-600 dark:text-green-400 whitespace-nowrap">
              {healthCheck.statusLabel} ({healthCheck.passedCount}/{healthCheck.totalCount})
            </span>
          </div>

          <div className="space-y-2.5">
            {healthCheck.pillars.map((pillar) => (
              <div
                key={pillar.id}
                className="rounded-2xl bg-[#F4F7FC] dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 p-3.5 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white min-w-0">
                    {pillar.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    <span className="truncate">{pillar.title}</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                    {pillar.targetLabel}
                  </span>
                </div>
                <p className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 pl-6 truncate">
                  {pillar.actualLabel}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4 min-w-0">
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            Pos Pengeluaran
          </h2>
          {currentSummary.expenseBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada data</p>
          ) : (
            <div className="space-y-3">
              {currentSummary.expenseBreakdown.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.category}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap shrink-0">
                      {formatIDR(item.amount)} ({item.percentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{ width: `${Math.min(100, item.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4 min-w-0">
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            Sumber Pendapatan
          </h2>
          {currentSummary.incomeBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada data</p>
          ) : (
            <div className="space-y-3">
              {currentSummary.incomeBreakdown.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.category}
                    </span>
                    <span className="font-mono font-bold text-green-600 dark:text-green-400 whitespace-nowrap shrink-0">
                      {formatIDR(item.amount)} ({item.percentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-green-500"
                      style={{ width: `${Math.min(100, item.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
