import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  CalendarRange,
  FileBarChart2,
  Plus,
  Radio,
  Rocket,
  Search,
  ShoppingBag,
  Sparkles,
  Vault,
} from 'lucide-react';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { computePeriodSummary } from '../lib/analytics';
import { BankLogoBadge, getCategoryVisual, getMemberVisual } from '../lib/categoryIcons';
import {
  formatCompactIDR,
  formatDateID,
  formatIDR,
} from '../lib/formatters';
import {
  Budget,
  BudgetStatus,
  Family,
  MonthlySummary,
  RecapPeriod,
  STARTER_BUDGETS,
  Transaction,
  TransactionType,
  TYPE_LABELS,
} from '../types/finance';

interface DashboardViewProps {
  family: Family;
  selectedMonth: string;
  onChangeMonth: (nextMonth: string) => void;
  summary: MonthlySummary;
  transactions: Transaction[];
  budgets: Budget[];
  budgetStatuses: BudgetStatus[];
  hasSetupData: boolean;
  lastSyncedAt: Date | null;
  onApplyStarterPlan: () => Promise<void>;
  onOpenNewTx: (defaultType?: TransactionType) => void;
  onEditTx: (tx: Transaction) => void;
  onGoToBudgets: () => void;
  onGoToReports: () => void;
}

const PERIOD_TABS: { id: RecapPeriod; label: string }[] = [
  { id: '3m', label: '3 Bulan' },
  { id: '6m', label: '6 Bulan' },
  { id: '1y', label: 'Tahunan' },
  { id: 'all', label: 'Keseluruhan' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  family,
  selectedMonth,
  onChangeMonth,
  summary,
  transactions,
  budgets,
  budgetStatuses,
  hasSetupData,
  lastSyncedAt,
  onApplyStarterPlan,
  onOpenNewTx,
  onEditTx,
  onGoToBudgets,
  onGoToReports,
}) => {
  const [recapPeriod, setRecapPeriod] = useState<RecapPeriod>('3m');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [seeding, setSeeding] = useState(false);

  const periodSummary = useMemo(
    () => computePeriodSummary(transactions, budgets, recapPeriod, selectedMonth),
    [transactions, budgets, recapPeriod, selectedMonth]
  );

  const periodMaxVal = useMemo(
    () =>
      periodSummary.monthlySeries.reduce(
        (max, m) => Math.max(max, m.income, m.expense, m.totalSavedAndInvested),
        1
      ),
    [periodSummary]
  );

  const monthTransactions = useMemo(() => {
    return transactions
      .filter((tx) => tx.monthKey === selectedMonth)
      .filter((tx) => (typeFilter === 'all' ? true : tx.type === typeFilter))
      .filter((tx) => (memberFilter === 'all' ? true : tx.memberName === memberFilter))
      .filter((tx) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          tx.category.toLowerCase().includes(q) ||
          tx.note.toLowerCase().includes(q) ||
          tx.account.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, selectedMonth, typeFilter, memberFilter, searchQuery]);

  const activeAlerts = useMemo(
    () => budgetStatuses.filter((b) => b.severity !== 'safe'),
    [budgetStatuses]
  );

  const ringSegments = useMemo(() => {
    const total = Math.max(
      summary.needsSpent + summary.wantsSpent + summary.totalSavedAndInvested,
      1
    );
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const needsLen = (summary.needsSpent / total) * circumference;
    const wantsLen = (summary.wantsSpent / total) * circumference;
    const saveLen = (summary.totalSavedAndInvested / total) * circumference;

    return {
      radius,
      circumference,
      hasData: summary.needsSpent + summary.wantsSpent + summary.totalSavedAndInvested > 0,
      needsDash: `${needsLen} ${circumference}`,
      wantsDash: `${wantsLen} ${circumference}`,
      saveDash: `${saveLen} ${circumference}`,
      wantsOffset: -needsLen,
      saveOffset: -(needsLen + wantsLen),
    };
  }, [summary]);

  const handleSeedStarter = async () => {
    setSeeding(true);
    try {
      await onApplyStarterPlan();
    } finally {
      setSeeding(false);
    }
  };

  const renderCategoryIcon = (category: string) => {
    const visual = getCategoryVisual(category);
    const Icon = visual.icon;
    return (
      <div
        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 ${visual.bgClass} ${visual.textClass}`}
      >
        <Icon className="w-5 h-5" />
      </div>
    );
  };

  const syncTimeLabel = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : 'Aktif';

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Month Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
        <p className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 truncate order-2 sm:order-1">
          <Radio className="w-3.5 h-3.5 text-green-500 shrink-0" />
          <span className="truncate">
            {family.name} · {family.memberUids.length} akun · {syncTimeLabel}
          </span>
        </p>

        <div className="flex justify-center order-1 sm:order-2">
          <MonthSwitcher
            selectedMonth={selectedMonth}
            onChangeMonth={onChangeMonth}
            className="min-w-[210px]"
          />
        </div>

        <div className="hidden sm:flex justify-end order-3">
          <button
            type="button"
            onClick={() => onOpenNewTx('expense')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-2xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] hover:opacity-95 text-white text-sm font-semibold px-5 py-2.5 shadow-sm transition-all whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Catat</span>
          </button>
        </div>
      </div>

      {/* Starter Plan Prompt */}
      {!hasSetupData && (
        <div className="rounded-3xl bg-gradient-to-r from-amber-50 to-blue-50 dark:from-slate-900 dark:to-slate-900 border border-amber-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-900 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Pasang Template Sehat
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {STARTER_BUDGETS.length} pos anggaran + 2 target dana awal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleSeedStarter()}
            disabled={seeding}
            className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white text-xs font-bold whitespace-nowrap shrink-0"
          >
            {seeding ? 'Memasang...' : 'Pasang Sekarang'}
          </button>
        </div>
      )}

      {/* Active Budget Alerts */}
      {activeAlerts.length > 0 && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100 truncate">
                {activeAlerts.length} Pos Anggaran Mendekati Batas
              </p>
              <p className="text-xs text-amber-900/80 dark:text-amber-200/80 truncate">
                {activeAlerts
                  .slice(0, 2)
                  .map((a) => `${a.budget.category} (${a.percentage.toFixed(0)}%)`)
                  .join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToBudgets}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold whitespace-nowrap shrink-0"
          >
            Cek Anggaran
          </button>
        </div>
      )}

      {/* SakuRumah Royal Blue & Gold Hero Card + Allocation Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#0047B3] via-[#0062E6] to-[#0EA5E9] text-white p-5 sm:p-7 space-y-5 sm:space-y-6 shadow-xl shadow-blue-600/20 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-blue-100">Sisa Kas Bersih</p>
              <p
                className={`font-mono text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight mt-1 truncate ${
                  summary.netCashflow >= 0 ? 'text-white' : 'text-rose-200'
                }`}
              >
                {formatIDR(summary.netCashflow)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/15 backdrop-blur-md px-3.5 py-2 text-right shrink-0">
              <p className="text-[11px] text-blue-100">Rasio Simpan</p>
              <p className="font-mono text-base sm:text-lg font-bold text-[#FACC15]">
                {summary.savingRate.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onOpenNewTx('income')}
              className="text-left rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md p-3 sm:p-3.5 transition-colors space-y-1 min-w-0"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-medium text-blue-50 truncate">Pendapatan</span>
                <ArrowDownLeft className="w-4 h-4 text-green-300 shrink-0" />
              </div>
              <span className="block font-mono text-xs sm:text-sm lg:text-base font-bold text-white truncate">
                {formatCompactIDR(summary.income)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenNewTx('expense')}
              className="text-left rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md p-3 sm:p-3.5 transition-colors space-y-1 min-w-0"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-medium text-blue-50 truncate">Pengeluaran</span>
                <ShoppingBag className="w-4 h-4 text-rose-200 shrink-0" />
              </div>
              <span className="block font-mono text-xs sm:text-sm lg:text-base font-bold text-white truncate">
                {formatCompactIDR(summary.expense)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenNewTx('saving')}
              className="text-left rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md p-3 sm:p-3.5 transition-colors space-y-1 min-w-0"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-medium text-blue-50 truncate">Tabungan</span>
                <Vault className="w-4 h-4 text-[#FACC15] shrink-0" />
              </div>
              <span className="block font-mono text-xs sm:text-sm lg:text-base font-bold text-white truncate">
                {formatCompactIDR(summary.saving)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenNewTx('investment')}
              className="text-left rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md p-3 sm:p-3.5 transition-colors space-y-1 min-w-0"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-medium text-blue-50 truncate">Investasi</span>
                <Rocket className="w-4 h-4 text-sky-200 shrink-0" />
              </div>
              <span className="block font-mono text-xs sm:text-sm lg:text-base font-bold text-white truncate">
                {formatCompactIDR(summary.investment)}
              </span>
            </button>
          </div>
        </div>

        {/* SVG Ring Card */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              Alokasi {family.needsRatio}/{family.wantsRatio}/{family.savingInvestRatio}
            </h2>
            <span className="text-xs font-mono font-semibold text-[#005CE6] dark:text-sky-400 whitespace-nowrap shrink-0">
              {summary.transactionCount} transaksi
            </span>
          </div>

          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0">
              <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                <circle
                  cx="55"
                  cy="55"
                  r={ringSegments.radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-slate-100 dark:text-slate-800"
                />
                {ringSegments.hasData && (
                  <>
                    <circle
                      cx="55"
                      cy="55"
                      r={ringSegments.radius}
                      fill="none"
                      stroke="#0066EE"
                      strokeWidth="12"
                      strokeDasharray={ringSegments.needsDash}
                    />
                    <circle
                      cx="55"
                      cy="55"
                      r={ringSegments.radius}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="12"
                      strokeDasharray={ringSegments.wantsDash}
                      strokeDashoffset={ringSegments.wantsOffset}
                    />
                    <circle
                      cx="55"
                      cy="55"
                      r={ringSegments.radius}
                      fill="none"
                      stroke="#22C55E"
                      strokeWidth="12"
                      strokeDasharray={ringSegments.saveDash}
                      strokeDashoffset={ringSegments.saveOffset}
                    />
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                  {summary.savingRate.toFixed(0)}%
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">Simpan</span>
              </div>
            </div>

            <div className="flex-1 space-y-2 min-w-0">
              {[
                {
                  label: 'Kebutuhan',
                  dot: 'bg-[#0066EE]',
                  actual: summary.needsActualPct,
                  target: family.needsRatio,
                  amount: summary.needsSpent,
                },
                {
                  label: 'Keinginan',
                  dot: 'bg-amber-500',
                  actual: summary.wantsActualPct,
                  target: family.wantsRatio,
                  amount: summary.wantsSpent,
                },
                {
                  label: 'Tabungan + Inv',
                  dot: 'bg-green-500',
                  actual: summary.savingInvestActualPct,
                  target: family.savingInvestRatio,
                  amount: summary.totalSavedAndInvested,
                },
              ].map((row) => (
                <div key={row.label} className="space-y-0.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 truncate">
                      <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${row.dot}`} />
                      {row.label}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white shrink-0">
                      {row.actual.toFixed(0)}%/{row.target}%
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 pl-4 truncate">
                    {formatIDR(row.amount)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Period & Overall Financial Recap (3M / 6M / Yearly / All-Time) */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950/80 text-[#0052CC] dark:text-sky-400 flex items-center justify-center shrink-0">
              <CalendarRange className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {periodSummary.title}
                </h2>
                <button
                  type="button"
                  onClick={onGoToReports}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#005CE6] dark:text-sky-400 hover:underline whitespace-nowrap"
                >
                  <FileBarChart2 className="w-3.5 h-3.5" />
                  <span>Laporan &amp; Unduh</span>
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {periodSummary.subtitle} · {periodSummary.transactionCount} transaksi · Sinkron realtime
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Periode rekap keuangan"
            className="flex items-center gap-1 p-1 rounded-2xl bg-[#F4F7FC] dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 overflow-x-auto no-scrollbar shrink-0"
          >
            {PERIOD_TABS.map((tab) => {
              const active = recapPeriod === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRecapPeriod(tab.id)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#F4F7FC] dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-3.5 sm:p-4 space-y-1 min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Pendapatan
            </p>
            <p className="font-mono text-sm sm:text-base lg:text-lg font-bold text-green-600 dark:text-green-400 truncate tabular-nums">
              {formatIDR(periodSummary.income)}
            </p>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
              Rata-rata {formatCompactIDR(periodSummary.avgMonthlyIncome)}/bln
            </p>
          </div>

          <div className="rounded-2xl bg-[#F4F7FC] dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-3.5 sm:p-4 space-y-1 min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Pengeluaran
            </p>
            <p className="font-mono text-sm sm:text-base lg:text-lg font-bold text-rose-600 dark:text-rose-400 truncate tabular-nums">
              {formatIDR(periodSummary.expense)}
            </p>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
              Rata-rata {formatCompactIDR(periodSummary.avgMonthlyExpense)}/bln
            </p>
          </div>

          <div className="rounded-2xl bg-[#F4F7FC] dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-3.5 sm:p-4 space-y-1 min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
              Tabungan + Investasi
            </p>
            <p className="font-mono text-sm sm:text-base lg:text-lg font-bold text-amber-600 dark:text-amber-400 truncate tabular-nums">
              {formatIDR(periodSummary.totalSavedAndInvested)}
            </p>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
              Rasio simpan {periodSummary.savingRate.toFixed(1)}%
            </p>
          </div>

          <div className="rounded-2xl bg-[#F4F7FC] dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-3.5 sm:p-4 space-y-1 min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
              Sisa / Kas Bersih
            </p>
            <p
              className={`font-mono text-sm sm:text-base lg:text-lg font-bold truncate tabular-nums ${
                periodSummary.netCashflow >= 0
                  ? 'text-[#0052CC] dark:text-sky-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatIDR(periodSummary.netCashflow)}
            </p>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
              {periodSummary.monthCount} bulan tercatat
            </p>
          </div>
        </div>

        {/* Monthly Breakdown Strip inside Selected Period */}
        {periodSummary.monthlySeries.length > 0 && (
          <div className="pt-1 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Rincian Bulanan ({periodSummary.monthlySeries.length} bulan)
              </span>
              <div className="flex items-center gap-3 font-medium">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-green-500" /> Masuk
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-amber-500" /> Keluar
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-[#0066EE]" /> Simpan
                </span>
              </div>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <div
                className="grid gap-2 min-w-[320px]"
                style={{
                  gridTemplateColumns: `repeat(${periodSummary.monthlySeries.length}, minmax(56px, 1fr))`,
                }}
              >
                {periodSummary.monthlySeries.map((pt) => {
                  const hasAny = pt.income > 0 || pt.expense > 0 || pt.totalSavedAndInvested > 0;
                  const hInc = hasAny ? Math.max(8, Math.round((pt.income / periodMaxVal) * 52)) : 4;
                  const hExp = hasAny ? Math.max(8, Math.round((pt.expense / periodMaxVal) * 52)) : 4;
                  const hSav = hasAny
                    ? Math.max(8, Math.round((pt.totalSavedAndInvested / periodMaxVal) * 52))
                    : 4;
                  return (
                    <div
                      key={pt.monthKey}
                      className="rounded-xl bg-[#F4F7FC] dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 px-2 py-2.5 flex flex-col items-center gap-1.5"
                    >
                      <div className="h-14 flex items-end justify-center gap-1">
                        <span
                          className="w-2 rounded-t bg-green-500 transition-all"
                          style={{ height: `${hInc}px`, opacity: pt.income > 0 ? 1 : 0.2 }}
                          title={`Masuk: ${formatIDR(pt.income)}`}
                        />
                        <span
                          className="w-2 rounded-t bg-amber-500 transition-all"
                          style={{ height: `${hExp}px`, opacity: pt.expense > 0 ? 1 : 0.2 }}
                          title={`Keluar: ${formatIDR(pt.expense)}`}
                        />
                        <span
                          className="w-2 rounded-t bg-[#0066EE] transition-all"
                          style={{
                            height: `${hSav}px`,
                            opacity: pt.totalSavedAndInvested > 0 ? 1 : 0.2,
                          }}
                          title={`Simpan: ${formatIDR(pt.totalSavedAndInvested)}`}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {pt.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Transaction History */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Transaksi ({monthTransactions.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-52 min-w-[160px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari transaksi..."
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FC] dark:bg-slate-950 text-xs text-slate-900 dark:text-white outline-none focus:border-[#005CE6]"
              />
            </div>

            <div
              role="group"
              aria-label="Filter anggota"
              className="flex items-center gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FC] dark:bg-slate-950 overflow-x-auto no-scrollbar max-w-full"
            >
              <button
                type="button"
                onClick={() => setMemberFilter('all')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  memberFilter === 'all'
                    ? 'bg-white dark:bg-slate-800 text-[#0052CC] dark:text-sky-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Semua
              </button>
              {family.memberLabels.map((m) => {
                const mVis = getMemberVisual(m);
                const MIcon = mVis.icon;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMemberFilter(m)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      memberFilter === m
                        ? 'bg-white dark:bg-slate-800 text-[#0052CC] dark:text-sky-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <MIcon className="w-3.5 h-3.5" />
                    <span>{m}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#F4F7FC] dark:bg-slate-950 overflow-x-auto no-scrollbar">
          {(['all', 'income', 'expense', 'saving', 'investment'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                typeFilter === t
                  ? 'bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t === 'all' ? 'Semua' : TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        {monthTransactions.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">Belum ada transaksi</p>
            <button
              type="button"
              onClick={() => onOpenNewTx('income')}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white text-xs font-semibold px-4 py-2.5"
            >
              <Plus className="w-4 h-4" />
              <span>Catat Pendapatan</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {monthTransactions.map((tx) => {
              const amountColor =
                tx.type === 'income'
                  ? 'text-green-600 dark:text-green-400'
                  : tx.type === 'expense'
                    ? 'text-rose-600 dark:text-rose-400'
                    : tx.type === 'saving'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-[#005CE6] dark:text-sky-400';

              const sign = tx.type === 'income' ? '+' : '-';
              const memberVis = getMemberVisual(tx.memberName);
              const MemberIcon = memberVis.icon;

              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onEditTx(tx)}
                  className="w-full py-3 px-2 -mx-2 rounded-2xl flex items-center justify-between gap-2.5 text-left hover:bg-[#F4F7FC] dark:hover:bg-slate-800/50 transition-colors min-h-[64px]"
                >
                  <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
                    {renderCategoryIcon(tx.category)}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {tx.category}
                      </p>
                      {tx.note?.trim() && (
                        <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5 leading-snug">
                          {tx.note}
                        </p>
                      )}
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5">
                        <span className={`inline-flex items-center gap-1 font-semibold ${memberVis.textClass}`}>
                          <MemberIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{tx.memberName}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{tx.account}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateID(tx.date)}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="hidden sm:block">
                      <BankLogoBadge bank={tx.account} size="sm" />
                    </div>
                    <span className={`font-mono text-xs sm:text-sm font-bold whitespace-nowrap ${amountColor}`}>
                      {sign}
                      {formatIDR(tx.amount)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
