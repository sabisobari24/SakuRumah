import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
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
import { getCategoryVisual } from '../lib/categoryIcons';
import { formatIDR, formatMonthLabel, formatNumberInput, parseNumberInput } from '../lib/formatters';
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  sendBudgetNotification,
} from '../lib/notifications';
import {
  Budget,
  BudgetGroup,
  BudgetStatus,
  EXPENSE_CATEGORIES,
  STARTER_BUDGETS,
  UserProfile,
} from '../types/finance';

interface BudgetViewProps {
  selectedMonth: string;
  budgetStatuses: BudgetStatus[];
  profile: UserProfile | null;
  onSaveBudget: (input: NewBudgetInput, existing?: Budget) => Promise<void>;
  onDeleteBudget: (budgetId: string) => Promise<void>;
  onUpdateReminderPrefs: (enabled: boolean, time: string) => Promise<void>;
  onApplyStarterPlan: () => Promise<void>;
}

export const BudgetView: React.FC<BudgetViewProps> = ({
  selectedMonth,
  budgetStatuses,
  profile,
  onSaveBudget,
  onDeleteBudget,
  onUpdateReminderPrefs,
  onApplyStarterPlan,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0].name);
  const [limitDisplay, setLimitDisplay] = useState('2.500.000');
  const [alertThreshold, setAlertThreshold] = useState(80);
  const [group, setGroup] = useState<BudgetGroup>('needs');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [permStatus, setPermStatus] = useState(getNotificationPermissionStatus());
  const [reminderTime, setReminderTime] = useState(profile?.reminderTime || '20:00');
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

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

  const handleEnableNotifications = async () => {
    const status = await requestNotificationPermission();
    setPermStatus(status);
    if (status === 'granted') {
      await onUpdateReminderPrefs(true, reminderTime);
      await sendBudgetNotification('Notifikasi SakuRumah Aktif', 'Pengingat anggaran aktif.');
      setNotifFeedback('Notifikasi aktif.');
    } else if (status === 'denied') {
      setNotifFeedback('Izin diblokir browser.');
    } else {
      setNotifFeedback('Browser belum mendukung.');
    }
  };

  const handleTestNotification = async () => {
    const alertCount = budgetStatuses.filter((b) => b.severity !== 'safe').length;
    const body =
      alertCount > 0
        ? `${alertCount} pos mendekati/melewati target.`
        : `Semua pos ${formatMonthLabel(selectedMonth)} aman.`;
    const sent = await sendBudgetNotification('Pengingat SakuRumah', body);
    setNotifFeedback(sent ? 'Notifikasi uji dikirim.' : 'Aktifkan izin notifikasi dahulu.');
  };

  const totalBudget = budgetStatuses.reduce((acc, b) => acc + b.budget.limitAmount, 0);
  const totalSpent = budgetStatuses.reduce((acc, b) => acc + b.spent, 0);
  const alerts = budgetStatuses.filter((b) => b.severity !== 'safe');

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
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 text-[#005CE6] dark:text-sky-400 flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Pengingat Anggaran
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Status:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {permStatus === 'granted' ? 'Aktif' : permStatus === 'denied' ? 'Diblokir' : 'Belum Aktif'}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="time"
              value={reminderTime}
              onChange={(e) => {
                setReminderTime(e.target.value);
                void onUpdateReminderPrefs(profile?.reminderEnabled ?? true, e.target.value);
              }}
              aria-label="Jam pengingat"
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FC] dark:bg-slate-950 px-3 text-xs font-mono font-semibold text-slate-900 dark:text-white"
            />

            {permStatus !== 'granted' ? (
              <button
                type="button"
                onClick={() => void handleEnableNotifications()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] text-white text-xs font-semibold px-4 py-2 whitespace-nowrap"
              >
                <Bell className="w-4 h-4" />
                <span>Aktifkan Notifikasi</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleTestNotification()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-blue-200 dark:border-slate-700 bg-blue-50 dark:bg-slate-950 text-[#0052CC] dark:text-sky-300 text-xs font-semibold px-4 py-2 whitespace-nowrap"
              >
                <BellRing className="w-4 h-4" />
                <span>Uji Notifikasi</span>
              </button>
            )}
          </div>

          {notifFeedback && (
            <p className="text-xs font-medium text-green-600 dark:text-green-400">
              {notifFeedback}
            </p>
          )}
        </div>

        <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#0052CC] to-[#0EA5E9] text-white p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-md">
          <div>
            <p className="text-xs font-medium text-blue-100">Terpakai / Total Pagu</p>
            <p className="font-mono text-xl sm:text-2xl font-bold mt-1 break-words">
              {formatIDR(totalSpent)}{' '}
              <span className="text-xs sm:text-sm font-normal text-blue-100">/ {formatIDR(totalBudget)}</span>
            </p>
          </div>

          <div className="text-xs font-semibold flex items-center gap-2">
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
                    <span className="font-mono font-bold text-slate-900 dark:text-white truncate">
                      {formatIDR(spent)}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0">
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
                    <span className="font-mono shrink-0">{formatIDR(dailyAllowance)}/hari</span>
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
