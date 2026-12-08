import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { InteractiveCategoryPicker } from '../components/InteractiveSelect';
import { NewBudgetInput } from '../hooks/useFamilyFinance';
import { computeFinancialActionPlan, computeHealthCheck } from '../lib/analytics';
import { getCategoryVisual } from '../lib/categoryIcons';
import { formatIDR, formatMonthLabel, formatNumberInput, parseNumberInput } from '../lib/formatters';
import {
  Budget,
  BudgetGroup,
  BudgetStatus,
  EXPENSE_CATEGORIES,
  Family,
  Goal,
  MonthlySummary,
  PeriodSummary,
  STARTER_BUDGETS,
  TransactionType,
} from '../types/finance';

interface BudgetViewProps {
  selectedMonth: string;
  family: Family;
  summary: MonthlySummary;
  overallSummary: PeriodSummary;
  goals: Goal[];
  budgetStatuses: BudgetStatus[];
  overallBudgetStatuses: BudgetStatus[];
  onSaveBudget: (input: NewBudgetInput, existing?: Budget) => Promise<void>;
  onDeleteBudget: (budgetId: string) => Promise<void>;
  onApplyStarterPlan: () => Promise<void>;
  onOpenNewTx: (defaultType?: TransactionType) => void;
  onGoToGoals: () => void;
}

export const BudgetView: React.FC<BudgetViewProps> = ({
  selectedMonth,
  family,
  summary,
  overallSummary,
  goals,
  budgetStatuses,
  overallBudgetStatuses,
  onSaveBudget,
  onDeleteBudget,
  onApplyStarterPlan,
  onOpenNewTx,
  onGoToGoals,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0].name);
  const [limitDisplay, setLimitDisplay] = useState('2.500.000');
  const [alertThreshold, setAlertThreshold] = useState(80);
  const [group, setGroup] = useState<BudgetGroup>('needs');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const healthCheck = useMemo(
    () => computeHealthCheck(overallSummary, overallBudgetStatuses, goals, family),
    [overallSummary, overallBudgetStatuses, goals, family]
  );

  const actionPlan = useMemo(
    () => computeFinancialActionPlan(overallSummary, overallBudgetStatuses, goals, family),
    [overallSummary, overallBudgetStatuses, goals, family]
  );

  const openCreateModal = () => {
    setFormError(null);
    setEditingBudget(null);
    setCategory(EXPENSE_CATEGORIES[0].name);
    setLimitDisplay('2.000.000');
    setAlertThreshold(80);
    setGroup('needs');
    setModalOpen(true);
  };

  const openEditModal = (b: Budget) => {
    setFormError(null);
    setEditingBudget(b);
    setCategory(b.category);
    setLimitDisplay(formatNumberInput(String(b.limitAmount)));
    setAlertThreshold(b.alertThreshold);
    setGroup(b.group);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseNumberInput(limitDisplay);
    if (amount <= 0) return;
    setSaving(true);
    setFormError(null);
    try {
      await onSaveBudget(
        {
          category,
          limitAmount: amount,
          alertThreshold,
          group,
        },
        editingBudget ?? undefined
      );
      setModalOpen(false);
    } catch {
      setFormError('Gagal menyimpan pos anggaran. Periksa koneksi lalu coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  const handleActionClick = (
    actionType?: 'income' | 'saving' | 'investment' | 'budget' | 'goals' | 'edit-budget',
    budgetId?: string
  ) => {
    if (!actionType) return;
    if (actionType === 'edit-budget' && budgetId) {
      const target = budgetStatuses.find((b) => b.budget.id === budgetId);
      if (target) {
        openEditModal(target.budget);
        return;
      }
      openCreateModal();
    } else if (actionType === 'budget') {
      openCreateModal();
    } else if (actionType === 'goals') {
      onGoToGoals();
    } else if (actionType !== 'edit-budget') {
      onOpenNewTx(actionType);
    }
  };

  const totalBudget = budgetStatuses.reduce((acc, b) => acc + b.budget.limitAmount, 0);
  const totalSpent = budgetStatuses.reduce((acc, b) => acc + b.spent, 0);
  const alerts = budgetStatuses.filter((b) => b.severity !== 'safe');

  const gradeStyles: Record<
    'A' | 'B' | 'C' | 'D',
    {
      stampBg: string;
      labelColor: string;
      activeScale: string;
      word: string;
    }
  > = {
    A: {
      stampBg: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20',
      labelColor: 'text-emerald-700 dark:text-emerald-400',
      activeScale: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300',
      word: 'Sangat Baik',
    },
    B: {
      stampBg: 'bg-[#005CE6] text-white shadow-sm shadow-blue-600/20',
      labelColor: 'text-[#0052CC] dark:text-sky-400',
      activeScale: 'bg-blue-50 dark:bg-blue-950/60 border-[#005CE6] text-[#0052CC] dark:text-sky-300',
      word: 'Baik',
    },
    C: {
      stampBg: 'bg-amber-500 text-white shadow-sm shadow-amber-500/20',
      labelColor: 'text-amber-700 dark:text-amber-400',
      activeScale: 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 text-amber-700 dark:text-amber-300',
      word: 'Buruk',
    },
    D: {
      stampBg: 'bg-rose-600 text-white shadow-sm shadow-rose-600/20',
      labelColor: 'text-rose-700 dark:text-rose-400',
      activeScale: 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-700 dark:text-rose-300',
      word: 'Sangat Buruk',
    },
  };

  const activeGrade = gradeStyles[healthCheck.grade];
  const gradeScale: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
          Anggaran
        </h1>
        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 shadow-sm whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pos</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Status Nilai Raport A-D & Saran Solusi Singkat */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div
              className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center font-display text-3xl sm:text-4xl font-black shrink-0 tabular-nums ${activeGrade.stampBg}`}
              aria-label={`Nilai Raport ${healthCheck.grade} (${healthCheck.gradeLabel})`}
            >
              {healthCheck.grade}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Nilai Raport
                </h2>
                <span className={`text-xs sm:text-sm font-extrabold ${activeGrade.labelColor}`}>
                  · {healthCheck.gradeLabel}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Keseluruhan ({overallSummary.subtitle}) · {healthCheck.summaryNote}
              </p>
            </div>
          </div>

          {/* 4-Step Grade Scale A - D */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {gradeScale.map((letter) => {
              const isCurrent = healthCheck.grade === letter;
              const style = gradeStyles[letter];
              return (
                <div
                  key={letter}
                  className={`rounded-xl border px-2 py-2 text-center transition-colors ${
                    isCurrent
                      ? `${style.activeScale} font-bold`
                      : 'border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <p className="font-display text-sm font-black leading-none">{letter}</p>
                  <p className="text-[10px] mt-1 truncate leading-tight">{style.word}</p>
                </div>
              );
            })}
          </div>

          {/* Saran & Solusi Singkat */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
              <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Saran &amp; Solusi Singkat
              </h3>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {actionPlan.map((item) => {
                const isUrgent = item.priority === 'urgent';
                const isPositive = item.priority === 'positive';
                const RowIcon = isUrgent ? AlertTriangle : isPositive ? CheckCircle2 : Lightbulb;
                const iconTone = isUrgent
                  ? 'text-rose-600 dark:text-rose-400'
                  : isPositive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-[#005CE6] dark:text-sky-400';

                return (
                  <div
                    key={item.id}
                    className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <RowIcon className={`w-4 h-4 mt-0.5 shrink-0 ${iconTone}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 leading-snug">
                          {item.recommendation}
                        </p>
                      </div>
                    </div>

                    {item.actionType && item.actionLabel && (
                      <button
                        type="button"
                        onClick={() => handleActionClick(item.actionType, item.budgetId)}
                        className="min-h-[40px] sm:min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFD] dark:bg-slate-950 hover:border-[#005CE6] text-[11px] font-bold text-[#0052CC] dark:text-sky-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span>{item.actionLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#0052CC] to-[#0EA5E9] text-white p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-md">
          <div>
            <p className="text-xs font-medium text-blue-100">
              Terpakai / Total Pagu · {formatMonthLabel(selectedMonth)}
            </p>
            <p className="font-mono text-xl sm:text-2xl font-bold mt-1 break-words tabular-nums">
              {formatIDR(totalSpent)}{' '}
              <span className="text-xs sm:text-sm font-normal text-blue-100">/ {formatIDR(totalBudget)}</span>
            </p>
          </div>

          <div className="space-y-2 border-t border-white/15 pt-3 text-xs">
            <div className="flex items-center justify-between gap-2 text-blue-100">
              <span>Kebutuhan ({family.needsRatio}%)</span>
              <span className="font-mono font-bold text-white tabular-nums">
                {summary.needsActualPct.toFixed(0)}% · {formatIDR(summary.needsSpent)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-blue-100">
              <span>Keinginan ({family.wantsRatio}%)</span>
              <span className="font-mono font-bold text-white tabular-nums">
                {summary.wantsActualPct.toFixed(0)}% · {formatIDR(summary.wantsSpent)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-blue-100">
              <span>Tabungan + Inv ({family.savingInvestRatio}%)</span>
              <span className="font-mono font-bold text-[#FACC15] tabular-nums">
                {summary.savingInvestActualPct.toFixed(0)}% · {formatIDR(summary.totalSavedAndInvested)}
              </span>
            </div>
          </div>

          <div className="text-xs font-semibold flex items-center gap-2 pt-1">
            {alerts.length === 0 ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-green-300 shrink-0" />
                <span>Semua pos aman</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span>{alerts.length} pos perlu perhatian</span>
              </>
            )}
          </div>
        </div>
      </div>

      {budgetStatuses.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">Belum ada pos anggaran</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void onApplyStarterPlan()}
              className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white text-xs font-semibold px-4 py-2.5"
            >
              Pasang {STARTER_BUDGETS.length} Pos Awal
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 px-4 py-2.5"
            >
              Buat Manual
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgetStatuses.map(({ budget, spent, remaining, dailyAllowance, percentage, severity }) => {
            const barColor =
              severity === 'exceeded'
                ? 'bg-rose-500'
                : severity === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-green-500';
            const statusText =
              severity === 'exceeded'
                ? 'Melebihi'
                : severity === 'warning'
                  ? 'Hampir Batas'
                  : 'Aman';
            const statusColor =
              severity === 'exceeded'
                ? 'text-rose-600 dark:text-rose-400'
                : severity === 'warning'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-green-600 dark:text-green-400';

            const catVisual = getCategoryVisual(budget.category);
            const CatIcon = catVisual.icon;

            return (
              <div
                key={budget.id}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3 min-w-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${catVisual.bgClass} ${catVisual.textClass}`}
                    >
                      <CatIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                        {budget.category}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        <span>{budget.group === 'needs' ? 'Kebutuhan' : 'Keinginan'}</span>
                        <span aria-hidden="true"> · </span>
                        <span>Alarm {budget.alertThreshold}%</span>
                        <span aria-hidden="true"> · </span>
                        <span className={`font-bold ${statusColor}`}>{statusText}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(budget)}
                      aria-label={`Ubah ${budget.category}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteBudget(budget.id)}
                      aria-label={`Hapus ${budget.category}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-slate-900 dark:text-white truncate tabular-nums">
                      {formatIDR(spent)}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                      {formatIDR(budget.limitAmount)} ({percentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1">
                  <span className="truncate">
                    {remaining >= 0
                      ? `Sisa ${formatIDR(remaining)}`
                      : `Lebih ${formatIDR(Math.abs(remaining))}`}
                  </span>
                  {dailyAllowance > 0 && (
                    <span className="font-mono shrink-0 tabular-nums">{formatIDR(dailyAllowance)}/hari</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editingBudget ? 'Ubah Pos' : 'Pos Anggaran Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <InteractiveCategoryPicker
                label="Kategori"
                value={category}
                options={EXPENSE_CATEGORIES.map((c) => c.name)}
                onChange={(nextCat) => {
                  setCategory(nextCat);
                  const found = EXPENSE_CATEGORIES.find((c) => c.name === nextCat);
                  if (found) setGroup(found.group);
                }}
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Pagu Bulanan (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={limitDisplay}
                  onChange={(e) => setLimitDisplay(formatNumberInput(e.target.value))}
                  required
                  className="w-full min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 font-mono text-base font-bold text-slate-900 dark:text-white outline-none focus:border-[#005CE6]"
                />
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Kelompok Anggaran
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGroup('needs')}
                      className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all ${
                        group === 'needs'
                          ? 'border-[#005CE6] bg-blue-50/70 dark:bg-blue-950/40 text-[#0052CC] dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Kebutuhan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroup('wants')}
                      className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all ${
                        group === 'wants'
                          ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>Keinginan</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-medium text-slate-600 dark:text-slate-400">
                      Batas Pengingat
                    </label>
                    <span className="font-mono font-bold text-[#005CE6] dark:text-sky-400">
                      {alertThreshold}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={95}
                    step={5}
                    value={alertThreshold}
                    onChange={(e) => setAlertThreshold(Number(e.target.value))}
                    className="w-full h-9 accent-[#005CE6]"
                  />
                </div>
              </div>

              {formError && (
                <p className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-200">
                  {formError}
                </p>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] disabled:opacity-60 text-white text-sm font-semibold px-4 py-2.5 inline-flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
