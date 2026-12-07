import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { NewTransactionInput } from '../hooks/useFamilyFinance';
import {
  formatIDR,
  formatNumberInput,
  getTodayISO,
  parseNumberInput,
} from '../lib/formatters';
import {
  ACCOUNTS,
  BudgetStatus,
  EXPENSE_CATEGORIES,
  Goal,
  INCOME_CATEGORIES,
  INVESTMENT_CATEGORIES,
  SAVING_CATEGORIES,
  Transaction,
  TransactionType,
  TYPE_LABELS,
} from '../types/finance';

interface TransactionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (input: NewTransactionInput, existingTx?: Transaction) => Promise<void>;
  onDelete?: (tx: Transaction) => Promise<void>;
  editingTx?: Transaction | null;
  initialType?: TransactionType;
  initialGoalId?: string;
  memberLabels: string[];
  goals: Goal[];
  budgetStatuses: BudgetStatus[];
}

export const TransactionSheet: React.FC<TransactionSheetProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  editingTx,
  initialType = 'expense',
  initialGoalId = '',
  memberLabels,
  goals,
  budgetStatuses,
}) => {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amountDisplay, setAmountDisplay] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [memberName, setMemberName] = useState(memberLabels[0] || 'Ayah');
  const [account, setAccount] = useState('BCA');
  const [note, setNote] = useState('');
  const [goalId, setGoalId] = useState(initialGoalId);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const categoryOptions = useMemo(() => {
    const base =
      type === 'income'
        ? INCOME_CATEGORIES
        : type === 'expense'
          ? EXPENSE_CATEGORIES.map((c) => c.name)
          : type === 'saving'
            ? SAVING_CATEGORIES
            : INVESTMENT_CATEGORIES;
    if (category && !base.includes(category)) {
      return [category, ...base];
    }
    return base;
  }, [type, category]);

  const memberOptions = useMemo(() => {
    if (memberName && !memberLabels.includes(memberName)) {
      return [memberName, ...memberLabels];
    }
    return memberLabels;
  }, [memberLabels, memberName]);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingTx) {
      setType(editingTx.type);
      setAmountDisplay(formatNumberInput(String(editingTx.amount)));
      setCategory(editingTx.category);
      setDate(editingTx.date);
      setMemberName(editingTx.memberName);
      setAccount(editingTx.account);
      setNote(editingTx.note);
      setGoalId(editingTx.goalId || '');
    } else {
      const targetType = initialType;
      setType(targetType);
      setAmountDisplay('');
      const defaultCats =
        targetType === 'income'
          ? INCOME_CATEGORIES
          : targetType === 'expense'
            ? EXPENSE_CATEGORIES.map((c) => c.name)
            : targetType === 'saving'
              ? SAVING_CATEGORIES
              : INVESTMENT_CATEGORIES;
      setCategory(defaultCats[0]);
      setDate(getTodayISO());
      setMemberName(memberLabels[0] || 'Ayah');
      setAccount(targetType === 'investment' ? 'Bibit / Bareksa' : 'BCA');
      setNote('');
      setGoalId(initialGoalId || '');
    }
  }, [isOpen, editingTx, initialType, initialGoalId, memberLabels]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCats =
      nextType === 'income'
        ? INCOME_CATEGORIES
        : nextType === 'expense'
          ? EXPENSE_CATEGORIES.map((c) => c.name)
          : nextType === 'saving'
            ? SAVING_CATEGORIES
            : INVESTMENT_CATEGORIES;
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0]);
    }
    if (nextType !== 'saving' && nextType !== 'investment') {
      setGoalId('');
    }
  };

  const numericAmount = parseNumberInput(amountDisplay);

  const liveBudgetWarning = useMemo(() => {
    if (type !== 'expense' || numericAmount <= 0) return null;
    const match = budgetStatuses.find((b) => b.budget.category === category);
    if (!match) return null;
    const oldContrib = editingTx && editingTx.category === category ? editingTx.amount : 0;
    const projectedSpent = match.spent - oldContrib + numericAmount;
    const projectedPct = (projectedSpent / match.budget.limitAmount) * 100;
    if (projectedPct >= 100) {
      return `Perhatian: Pos ${category} akan mencapai ${projectedPct.toFixed(0)}% (melebihi pagu ${formatIDR(match.budget.limitAmount)}).`;
    }
    if (projectedPct >= match.budget.alertThreshold) {
      return `Pengingat: Pos ${category} akan terpakai ${projectedPct.toFixed(0)}% dari anggaran ${formatIDR(match.budget.limitAmount)}.`;
    }
    return null;
  }, [type, numericAmount, budgetStatuses, category, editingTx]);

  const matchingGoals = useMemo(() => {
    if (type !== 'saving' && type !== 'investment') return [];
    return goals.filter((g) => g.kind === type);
  }, [goals, type]);

  if (!isOpen) return null;

  const handleQuickAdd = (delta: number) => {
    const next = numericAmount + delta;
    setAmountDisplay(formatNumberInput(String(next)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0 || !category.trim()) return;
    setSaving(true);
    setFormError(null);
    try {
      await onSave(
        {
          type,
          category: category.trim(),
          amount: numericAmount,
          date,
          memberName,
          account,
          note: note.trim(),
          goalId,
        },
        editingTx ?? undefined
      );
      onClose();
    } catch {
      setFormError('Gagal menyimpan transaksi. Periksa koneksi internet lalu coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!editingTx || !onDelete) return;
    setSaving(true);
    setFormError(null);
    try {
      await onDelete(editingTx);
      onClose();
    } catch {
      setFormError('Gagal menghapus transaksi. Silakan coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
        <div className="sticky top-0 z-10 bg-white dark:bg-slate-900 px-5 sm:px-6 pt-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {editingTx ? 'Ubah Catatan' : 'Catat Transaksi'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 sm:space-y-5">
          {/* 4-Type Segmented Control */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['expense', 'income', 'saving', 'investment'] as TransactionType[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleTypeChange(item)}
                className={`min-h-[40px] rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 px-1 ${
                  type === item
                    ? 'bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {TYPE_LABELS[item]}
              </button>
            ))}
          </div>

          {/* Amount Input */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Nominal (Rupiah)
            </label>
            <div className="flex items-center rounded-xl border border-blue-200 dark:border-slate-700 bg-[#F4F7FC] dark:bg-slate-950 px-4 py-3 focus-within:border-[#005CE6]">
              <span className="font-mono text-base font-semibold text-slate-500 mr-2">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={amountDisplay}
                onChange={(e) => setAmountDisplay(formatNumberInput(e.target.value))}
                placeholder="0"
                required
                className="w-full bg-transparent font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white outline-none tabular-nums"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {[50000, 100000, 500000, 1000000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAdd(val)}
                  className="px-3 py-1.5 rounded-lg border border-blue-100 dark:border-slate-700 bg-blue-50/70 dark:bg-slate-800/70 text-xs font-mono font-semibold text-[#0052CC] dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  +{val >= 1000000 ? `${val / 1000000} jt` : `${val / 1000} rb`}
                </button>
              ))}
            </div>
          </div>

          {liveBudgetWarning && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
              <span>{liveBudgetWarning}</span>
            </div>
          )}

          {/* Category & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-[#005CE6]"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Tanggal
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-[#005CE6]"
              />
            </div>
          </div>

          {/* Goal Linking (Saving / Investment only) */}
          {matchingGoals.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Masukkan ke Tujuan {type === 'saving' ? 'Tabungan' : 'Investasi'} (Opsional)
              </label>
              <select
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-[#005CE6]"
              >
                <option value="">Tidak ditautkan ke tujuan khusus</option>
                {matchingGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title} ({formatIDR(g.currentAmount)} / {formatIDR(g.targetAmount)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Member & Account */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Anggota Keluarga
              </label>
              <select
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-[#005CE6]"
              >
                {memberOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Rekening / Dompet
              </label>
              <select
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-[#005CE6]"
              >
                {ACCOUNTS.map((acc) => (
                  <option key={acc} value={acc}>
                    {acc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Catatan Singkat
            </label>
            <input
              type="text"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Belanja sayur / reksa dana"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-[#005CE6]"
            />
          </div>

          {formError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-200">
              {formError}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            {editingTx && onDelete && (
              <button
                type="button"
                onClick={() => void handleDeleteClick()}
                disabled={saving}
                aria-label="Hapus transaksi"
                className="min-h-[48px] px-4 rounded-xl border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center justify-center"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || numericAmount <= 0}
              className="flex-1 min-h-[48px] rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] hover:opacity-95 disabled:opacity-50 text-white font-semibold text-sm px-5 py-3 shadow-md shadow-blue-600/20 transition-all whitespace-nowrap"
            >
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
