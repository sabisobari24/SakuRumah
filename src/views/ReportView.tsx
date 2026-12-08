import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import { MonthSwitcher } from '../components/MonthSwitcher';
import {
  computeHealthCheck,
  computeMonthlySummary,
  computeOverallBudgetStatuses,
  computePeriodSummary,
} from '../lib/analytics';
import { exportReportCSV, exportReportPDF, ReportExportPayload } from '../lib/exportReports';
import {
  formatCompactIDR,
  formatIDR,
  formatMonthLabel,
  formatShortMonthLabel,
  getRecentMonthKeys,
  shiftMonthKey,
} from '../lib/formatters';
import { Budget, Family, Goal, ReportScope, Transaction } from '../types/finance';

interface ReportViewProps {
  family: Family;
  selectedMonth: string;
  onChangeMonth: (nextMonth: string) => void;
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
}

const SCOPE_OPTIONS: { id: ReportScope; label: string }[] = [
  { id: 'month', label: 'Bulanan' },
  { id: '3m', label: '3 Bulan' },
  { id: '6m', label: '6 Bulan' },
  { id: '1y', label: 'Tahunan' },
  { id: 'all', label: 'Keseluruhan' },
];

export const ReportView: React.FC<ReportViewProps> = ({
  family,
  selectedMonth,
  onChangeMonth,
  transactions,
  budgets,
  goals,
}) => {
  const [scope, setScope] = useState<ReportScope>('month');
  const [exporting, setExporting] = useState<'csv' | 'pdf' | null>(null);
  const [exportFeedback, setExportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const prevMonth = shiftMonthKey(selectedMonth, -1);

  const currentSummary = useMemo(
    () => computeMonthlySummary(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  const prevSummary = useMemo(
    () => computeMonthlySummary(transactions, budgets, prevMonth),
    [transactions, budgets, prevMonth]
  );

  const periodSummary = useMemo(() => {
    if (scope === 'month') return null;
    return computePeriodSummary(transactions, budgets, scope, selectedMonth);
  }, [transactions, budgets, scope, selectedMonth]);

  const activeData = useMemo(() => {
    if (scope === 'month' || !periodSummary) {
      return {
        title: `Laporan ${formatMonthLabel(selectedMonth)}`,
        slug: selectedMonth,
        subtitle: formatMonthLabel(selectedMonth),
        income: currentSummary.income,
        expense: currentSummary.expense,
        saving: currentSummary.saving,
        investment: currentSummary.investment,
        totalSavedAndInvested: currentSummary.totalSavedAndInvested,
        netCashflow: currentSummary.netCashflow,
        savingRate: currentSummary.savingRate,
        expenseBreakdown: currentSummary.expenseBreakdown,
        incomeBreakdown: currentSummary.incomeBreakdown,
        transactions: transactions.filter((t) => t.monthKey === selectedMonth),
      };
    }

    return {
      title: periodSummary.title,
      slug:
        scope === '1y'
          ? `tahun-${selectedMonth.slice(0, 4)}`
          : scope === 'all'
            ? 'keseluruhan'
            : `${scope}-${selectedMonth}`,
      subtitle: periodSummary.subtitle,
      income: periodSummary.income,
      expense: periodSummary.expense,
      saving: periodSummary.saving,
      investment: periodSummary.investment,
      totalSavedAndInvested: periodSummary.totalSavedAndInvested,
      netCashflow: periodSummary.netCashflow,
      savingRate: periodSummary.savingRate,
      expenseBreakdown: periodSummary.expenseBreakdown,
      incomeBreakdown: periodSummary.incomeBreakdown,
      transactions: periodSummary.filteredTransactions,
    };
  }, [scope, periodSummary, currentSummary, transactions, selectedMonth]);

  const overallSummary = useMemo(
    () => computePeriodSummary(transactions, budgets, 'all', selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  const overallBudgetStatuses = useMemo(
    () => computeOverallBudgetStatuses(transactions, budgets),
    [transactions, budgets]
  );

  const healthCheck = useMemo(
    () => computeHealthCheck(overallSummary, overallBudgetStatuses, goals, family),
    [overallSummary, overallBudgetStatuses, goals, family]
  );

  const chartSeries = useMemo(() => {
    if (periodSummary && periodSummary.monthlySeries.length > 0) {
      return periodSummary.monthlySeries.map((pt) => ({
        monthKey: pt.monthKey,
        income: pt.income,
        expense: pt.expense,
        totalSavedAndInvested: pt.totalSavedAndInvested,
      }));
    }
    const keys = getRecentMonthKeys(6, selectedMonth);
    return keys.map((k) => {
      const s = computeMonthlySummary(transactions, budgets, k);
      return {
        monthKey: s.monthKey,
        income: s.income,
        expense: s.expense,
        totalSavedAndInvested: s.totalSavedAndInvested,
      };
    });
  }, [periodSummary, transactions, budgets, selectedMonth]);

  const maxChartVal = useMemo(() => {
    return chartSeries.reduce(
      (max, s) => Math.max(max, s.income, s.expense, s.totalSavedAndInvested),
      1_000_000
    );
  }, [chartSeries]);

  const formatDelta = (curr: number, prev: number) => {
    const diff = curr - prev;
    if (prev === 0 && curr === 0) return 'Bulan baru';
    if (prev === 0) return `+${formatCompactIDR(diff)}`;
    const pct = (diff / prev) * 100;
    const sign = diff >= 0 ? '+' : '';
    return `${sign}${formatCompactIDR(diff)} (${sign}${pct.toFixed(0)}%)`;
  };

  const buildPayload = (): ReportExportPayload => ({
    familyName: family.name,
    periodTitle: activeData.title,
    periodSlug: activeData.slug,
    periodSubtitle: activeData.subtitle,
    income: activeData.income,
    expense: activeData.expense,
    saving: activeData.saving,
    investment: activeData.investment,
    totalSavedAndInvested: activeData.totalSavedAndInvested,
    netCashflow: activeData.netCashflow,
    savingRate: activeData.savingRate,
    expenseBreakdown: activeData.expenseBreakdown,
    incomeBreakdown: activeData.incomeBreakdown,
    transactions: activeData.transactions,
  });

  const handleExportCSV = async () => {
    if (exporting) return;
    setExporting('csv');
    setExportFeedback(null);
    try {
      const res = await exportReportCSV(buildPayload());
      setExportFeedback({ ok: res.ok, message: res.message });
    } catch {
      setExportFeedback({ ok: false, message: 'Gagal membuat file CSV laporan.' });
    } finally {
      setExporting(null);
    }
  };

  const handleExportPDF = async () => {
    if (exporting) return;
    setExporting('pdf');
    setExportFeedback(null);
    try {
      const res = await exportReportPDF(buildPayload());
      setExportFeedback({ ok: res.ok, message: res.message });
    } catch {
      setExportFeedback({ ok: false, message: 'Gagal membuat file PDF laporan.' });
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="text-center sm:text-left">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
            Laporan
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {activeData.title} · {activeData.transactions.length} transaksi
          </p>
        </div>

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
            disabled={exporting !== null}
            onClick={() => void handleExportCSV()}
            className="min-h-[42px] sm:min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#005CE6] disabled:opacity-60 text-slate-800 dark:text-slate-100 text-xs font-semibold px-3.5 py-2 whitespace-nowrap transition-colors"
          >
            {exporting === 'csv' ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#005CE6]" />
            ) : (
              <Download className="w-4 h-4 text-[#005CE6] dark:text-sky-400" />
            )}
            <span>{exporting === 'csv' ? 'Menyiapkan...' : 'CSV'}</span>
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExportPDF()}
            className="min-h-[42px] sm:min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] hover:opacity-95 disabled:opacity-60 text-white text-xs font-semibold px-3.5 py-2 whitespace-nowrap shadow-xs transition-all"
          >
            {exporting === 'pdf' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            <span>{exporting === 'pdf' ? 'Membuat PDF...' : 'PDF'}</span>
          </button>
        </div>
      </div>

      {/* Period Scope Selector */}
      <div className="no-print flex items-center gap-1 p-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-x-auto no-scrollbar">
        {SCOPE_OPTIONS.map((opt) => {
          const active = scope === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setScope(opt.id)}
              className={`flex-1 min-w-[82px] min-h-[40px] px-3 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {exportFeedback && (
        <div
          className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-xs font-semibold ${
            exportFeedback.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span>{exportFeedback.message}</span>
          <button
            type="button"
            onClick={() => setExportFeedback(null)}
            aria-label="Tutup pesan"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg opacity-75 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Responsive Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Pendapatan',
            val: activeData.income,
            prev: prevSummary.income,
            color: 'text-green-600 dark:text-green-400',
          },
          {
            label: 'Pengeluaran',
            val: activeData.expense,
            prev: prevSummary.expense,
            color: 'text-rose-600 dark:text-rose-400',
          },
          {
            label: 'Tabungan + Inv',
            val: activeData.totalSavedAndInvested,
            prev: prevSummary.totalSavedAndInvested,
            color: 'text-amber-600 dark:text-amber-400',
          },
          {
            label: 'Arus Kas Bersih',
            val: activeData.netCashflow,
            prev: prevSummary.netCashflow,
            color:
              activeData.netCashflow >= 0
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
            <p className={`font-mono text-sm sm:text-lg lg:text-xl font-bold truncate tabular-nums ${card.color}`}>
              {formatIDR(card.val)}
            </p>
            <p className="text-[10px] sm:text-[11px] font-mono text-slate-400 truncate tabular-nums">
              {scope === 'month' ? formatDelta(card.val, card.prev) : activeData.subtitle}
            </p>
          </div>
        ))}
      </div>

      {/* Period Trend Chart + Health Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {scope === 'month' ? 'Tren 6 Bulan' : `Tren ${activeData.title}`}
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
            <svg
              viewBox={`0 0 ${Math.max(600, chartSeries.length * 76 + 80)} 220`}
              className="w-full h-44 sm:h-52"
              role="img"
            >
              {[0.25, 0.5, 0.75, 1].map((step) => {
                const y = 180 - step * 150;
                const val = maxChartVal * step;
                const axisLabel =
                  val >= 1_000_000
                    ? `${(val / 1_000_000).toFixed(1).replace('.0', '')}jt`
                    : `${Math.round(val / 1_000)}rb`;
                const svgRight = Math.max(584, chartSeries.length * 76 + 64);
                return (
                  <g key={step}>
                    <line
                      x1="48"
                      y1={y}
                      x2={svgRight}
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

              {chartSeries.map((s, idx) => {
                const stepWidth = chartSeries.length > 6 ? 72 : 88;
                const groupX = 62 + idx * stepWidth;
                const hIncome = Math.max(2, (s.income / maxChartVal) * 150);
                const hExpense = Math.max(2, (s.expense / maxChartVal) * 150);
                const hSaved = Math.max(2, (s.totalSavedAndInvested / maxChartVal) * 150);

                return (
                  <g key={s.monthKey}>
                    <rect x={groupX} y={180 - hIncome} width="14" height={hIncome} rx="4" fill="#22C55E" />
                    <rect x={groupX + 17} y={180 - hExpense} width="14" height={hExpense} rx="4" fill="#F59E0B" />
                    <rect x={groupX + 34} y={180 - hSaved} width="14" height={hSaved} rx="4" fill="#0066EE" />
                    <text
                      x={groupX + 24}
                      y="202"
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[10px] font-semibold"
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
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Raport Kas Keluarga
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Keseluruhan · {overallSummary.subtitle}
              </p>
            </div>
            <span
              className={`text-xs font-extrabold whitespace-nowrap ${
                healthCheck.grade === 'A'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : healthCheck.grade === 'B'
                    ? 'text-[#005CE6] dark:text-sky-400'
                    : healthCheck.grade === 'C'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              Nilai {healthCheck.grade} · {healthCheck.gradeLabel}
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
          {activeData.expenseBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada data</p>
          ) : (
            <div className="space-y-3">
              {activeData.expenseBreakdown.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.category}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap shrink-0 tabular-nums">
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
          {activeData.incomeBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada data</p>
          ) : (
            <div className="space-y-3">
              {activeData.incomeBreakdown.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.category}
                    </span>
                    <span className="font-mono font-bold text-green-600 dark:text-green-400 whitespace-nowrap shrink-0 tabular-nums">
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
