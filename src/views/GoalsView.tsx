import React, { useMemo, useState } from 'react';
import { Loader2, Pencil, Plus, Rocket, Trash2, Vault, X } from 'lucide-react';
import { NewGoalInput } from '../hooks/useFamilyFinance';
import { computeInvestmentProjection } from '../lib/analytics';
import {
  formatCompactIDR,
  formatDateID,
  formatIDR,
  formatNumberInput,
  parseNumberInput,
} from '../lib/formatters';
import { Goal, GoalKind, TransactionType } from '../types/finance';

interface GoalsViewProps {
  goals: Goal[];
  onSaveGoal: (input: NewGoalInput, existing?: Goal) => Promise<void>;
  onDeleteGoal: (goalId: string) => Promise<void>;
  onDepositToGoal: (type: TransactionType, goalId: string) => void;
  onApplyStarterPlan: () => Promise<void>;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  goals,
  onSaveGoal,
  onDeleteGoal,
  onDepositToGoal,
  onApplyStarterPlan,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<GoalKind>('saving');
  const [instrument, setInstrument] = useState('Reksa Dana Pasar Uang');
  const [targetDisplay, setTargetDisplay] = useState('50.000.000');
  const [currentDisplay, setCurrentDisplay] = useState('0');
  const [monthlyDisplay, setMonthlyDisplay] = useState('1.500.000');
  const [annualReturn, setAnnualReturn] = useState(6);
  const [targetDate, setTargetDate] = useState('2029-12-31');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [simMonthly, setSimMonthly] = useState(1500000);
  const [simReturn, setSimReturn] = useState(9);
  const [simYears, setSimYears] = useState(5);

  const totalSavings = useMemo(
    () => goals.filter((g) => g.kind === 'saving').reduce((s, g) => s + g.currentAmount, 0),
    [goals]
  );
  const totalInvestments = useMemo(
    () => goals.filter((g) => g.kind === 'investment').reduce((s, g) => s + g.currentAmount, 0),
    [goals]
  );

  const projection = useMemo(
    () => computeInvestmentProjection(totalInvestments, simMonthly, simReturn, simYears),
    [totalInvestments, simMonthly, simReturn, simYears]
  );
  const finalProjection = projection[projection.length - 1];

  const openCreateModal = () => {
    setFormError(null);
    setEditingGoal(null);
    setTitle('');
    setKind('investment');
    setInstrument('Reksa Dana / Emas');
    setTargetDisplay('50.000.000');
    setCurrentDisplay('0');
    setMonthlyDisplay('1.500.000');
    setAnnualReturn(8);
    setTargetDate('2030-12-31');
    setModalOpen(true);
  };

  const openEditModal = (g: Goal) => {
    setFormError(null);
    setEditingGoal(g);
    setTitle(g.title);
    setKind(g.kind);
    setInstrument(g.instrument);
    setTargetDisplay(formatNumberInput(String(g.targetAmount)));
    setCurrentDisplay(formatNumberInput(String(g.currentAmount)));
    setMonthlyDisplay(formatNumberInput(String(g.monthlyTarget)));
    setAnnualReturn(g.expectedAnnualReturn);
    setTargetDate(g.targetDate);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = parseNumberInput(targetDisplay);
    if (!title.trim() || targetAmount <= 0) return;
    setSaving(true);
    setFormError(null);
    try {
      await onSaveGoal(
        {
          title: title.trim(),
          kind,
          instrument: instrument.trim() || 'Tabungan Bank',
          targetAmount,
          currentAmount: parseNumberInput(currentDisplay),
          monthlyTarget: parseNumberInput(monthlyDisplay),
          expectedAnnualReturn: annualReturn,
          targetDate,
        },
        editingGoal ?? undefined
      );
      setModalOpen(false);
    } catch {
      setFormError('Gagal menyimpan target dana. Periksa koneksi lalu coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
          Tabungan &amp; Aset
        </h1>
        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[42px] inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] hover:opacity-95 text-white text-xs sm:text-sm font-semibold px-4 py-2 shadow-sm shadow-blue-600/20 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Target</span>
        </button>
      </div>

      {/* Cheerful Totals matched with SakuRumah wallet gold & royal blue */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <div className="rounded-3xl bg-gradient-to-br from-[#F59E0B] via-[#F59E0B] to-[#EA580C] text-white p-4 sm:p-5 flex items-center justify-between gap-3 shadow-md shadow-amber-500/20">
          <div className="min-w-0">
            <p className="text-xs font-medium text-amber-50">Total Tabungan</p>
            <p className="font-mono text-xl sm:text-2xl font-bold mt-1 truncate tabular-nums">{formatIDR(totalSavings)}</p>
          </div>
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
            <Vault className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
          </div>
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-[#0047B3] via-[#0062E6] to-[#0EA5E9] text-white p-4 sm:p-5 flex items-center justify-between gap-3 shadow-md shadow-blue-600/20">
          <div className="min-w-0">
            <p className="text-xs font-medium text-blue-100">Total Investasi</p>
            <p className="font-mono text-xl sm:text-2xl font-bold mt-1 truncate tabular-nums">{formatIDR(totalInvestments)}</p>
          </div>
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
            <Rocket className="w-5 h-5 sm:w-6 sm:h-6 text-[#FACC15]" />
          </div>
        </div>
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">Belum ada target dana</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void onApplyStarterPlan()}
              className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white text-xs font-semibold px-4 py-2.5"
            >
              Pasang Template Awal
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 px-4 py-2.5"
            >
              Buat Baru
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((goal) => {
            const pct = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

            return (
              <div
                key={goal.id}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        goal.kind === 'saving'
                          ? 'bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400'
                          : 'bg-blue-100 dark:bg-blue-950 text-[#0052CC] dark:text-sky-400'
                      }`}
                    >
                      {goal.kind === 'saving' ? (
                        <Vault className="w-5 h-5" />
                      ) : (
                        <Rocket className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                        {goal.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        <span>{goal.instrument}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{formatDateID(goal.targetDate)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(goal)}
                      aria-label={`Ubah ${goal.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteGoal(goal.id)}
                      aria-label={`Hapus ${goal.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-mono text-sm sm:text-base font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatIDR(goal.currentAmount)}
                    </span>
                    <span className="font-mono text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatIDR(goal.targetAmount)} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2.5 sm:h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        goal.kind === 'saving' ? 'bg-[#F59E0B]' : 'bg-[#0066EE]'
                      }`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Kurang {formatCompactIDR(remaining)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDepositToGoal(goal.kind, goal.id)}
                    className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] hover:opacity-95 text-white text-xs font-bold whitespace-nowrap shrink-0 shadow-sm shadow-blue-600/15"
                  >
                    + Setor
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Friendly Responsive Investment Simulator */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Simulasi Investasi
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Atur setoran dan lihat perkiraan dana keluarga berkembang
            </p>
          </div>

          <div className="rounded-2xl bg-[#F4F7FC] dark:bg-slate-950 border border-blue-100 dark:border-slate-800 px-4 py-3 sm:text-right min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Estimasi tahun ke-{simYears}
            </p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[#0052CC] dark:text-sky-400 truncate tabular-nums mt-0.5">
              {formatIDR(finalProjection.projectedValue)}
            </p>
            <p className="text-[11px] sm:text-xs text-green-600 dark:text-green-400 font-medium tabular-nums mt-0.5">
              Untung +{formatCompactIDR(Math.max(0, finalProjection.projectedValue - finalProjection.contributed))} dari modal {formatCompactIDR(finalProjection.contributed)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor="sim-monthly" className="font-medium text-slate-600 dark:text-slate-400">
                Setoran tiap bulan
              </label>
              <span className="font-display font-bold text-slate-900 dark:text-white tabular-nums">
                {formatCompactIDR(simMonthly)}
              </span>
            </div>
            <input
              id="sim-monthly"
              type="range"
              min={250000}
              max={15000000}
              step={250000}
              value={simMonthly}
              onChange={(e) => setSimMonthly(Number(e.target.value))}
              className="w-full accent-[#005CE6] cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor="sim-return" className="font-medium text-slate-600 dark:text-slate-400">
                Perkiraan imbal hasil
              </label>
              <span className="font-display font-bold text-slate-900 dark:text-white tabular-nums">
                {simReturn}% / tahun
              </span>
            </div>
            <input
              id="sim-return"
              type="range"
              min={3}
              max={15}
              step={0.5}
              value={simReturn}
              onChange={(e) => setSimReturn(Number(e.target.value))}
              className="w-full accent-[#005CE6] cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor="sim-years" className="font-medium text-slate-600 dark:text-slate-400">
                Jangka waktu
              </label>
              <span className="font-display font-bold text-slate-900 dark:text-white tabular-nums">
                {simYears} tahun
              </span>
            </div>
            <input
              id="sim-years"
              type="range"
              min={1}
              max={15}
              step={1}
              value={simYears}
              onChange={(e) => setSimYears(Number(e.target.value))}
              className="w-full accent-[#005CE6] cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-3 pt-1">
          {projection.slice(1).map((pt) => (
            <div
              key={pt.year}
              className="rounded-2xl bg-[#F4F7FC] dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-3 sm:p-3.5 space-y-1"
            >
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Tahun ke-{pt.year}
              </p>
              <p className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white tabular-nums truncate">
                {formatCompactIDR(pt.projectedValue)}
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-green-600 dark:text-green-400 tabular-nums truncate">
                Setoran {formatCompactIDR(pt.contributed)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editingGoal ? 'Ubah Target' : 'Target Baru'}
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
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {(['saving', 'investment'] as GoalKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={`min-h-[40px] rounded-lg text-xs font-semibold ${
                      kind === k
                        ? 'bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {k === 'saving' ? 'Tabungan' : 'Investasi'}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Nama Target
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Dana Pendidikan"
                  required
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Instrumen / Sumber Bank
                  </label>
                  <div className="flex flex-wrap gap-1.5 pb-1">
                    {['Bank BRI', 'Bank Mandiri', 'Bank DKI', 'Bank BTN', 'Bank BSI', 'GoPay', 'ShopeePay', 'Cash', 'Reksa Dana', 'Emas'].map(
                      (preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setInstrument(preset)}
                          className={`min-h-[34px] px-2.5 rounded-xl border text-[11px] font-semibold transition-all ${
                            instrument === preset
                              ? 'border-[#005CE6] bg-blue-50/80 dark:bg-blue-950/50 text-[#0052CC] dark:text-sky-300'
                              : 'border-slate-200 dark:border-slate-700 bg-[#F4F7FC] dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {preset}
                        </button>
                      )
                    )}
                  </div>
                  <input
                    type="text"
                    maxLength={60}
                    value={instrument}
                    onChange={(e) => setInstrument(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Tanggal Target
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Target (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={targetDisplay}
                    onChange={(e) => setTargetDisplay(formatNumberInput(e.target.value))}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono text-sm font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Saldo Awal (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={currentDisplay}
                    onChange={(e) => setCurrentDisplay(formatNumberInput(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono text-sm font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Setoran/Bln (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={monthlyDisplay}
                    onChange={(e) => setMonthlyDisplay(formatNumberInput(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono text-sm font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Return/Thn (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={annualReturn}
                    onChange={(e) => setAnnualReturn(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono text-sm font-bold text-slate-900 dark:text-white"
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
                  className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] hover:opacity-95 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2.5 shadow-sm shadow-blue-600/20 inline-flex items-center justify-center gap-2"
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
