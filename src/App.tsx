import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BarChart3,
  LayoutDashboard,
  MessageCircle,
  Plus,
  Radio,
  Settings,
  Vault,
  Wallet,
  X,
} from 'lucide-react';
import { AppLoadingScreen } from './components/AppLoadingScreen';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LakuLogo } from './components/LakuLogo';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { TransactionSheet } from './components/TransactionSheet';
import { NewTransactionInput, useFamilyFinance } from './hooks/useFamilyFinance';
import {
  computeBudgetStatuses,
  computeMonthlySummary,
  computeOverallBudgetStatuses,
  computePeriodSummary,
} from './lib/analytics';
import { formatIDR, getCurrentMonthKey } from './lib/formatters';
import { sendBudgetNotification } from './lib/notifications';
import { Transaction, TransactionType } from './types/finance';
import { BudgetView } from './views/BudgetView';
import { ChatView } from './views/ChatView';
import { DashboardView } from './views/DashboardView';
import { GoalsView } from './views/GoalsView';
import { ReportView } from './views/ReportView';
import { SettingsView } from './views/SettingsView';

type AppTab = 'dashboard' | 'budgets' | 'goals' | 'reports' | 'chat' | 'settings';

function FamilyFinanceApp() {
  const {
    user,
    authReady,
    loadingData,
    authError,
    authErrorDomain,
    appError,
    clearAppError,
    profile,
    family,
    transactions,
    budgets,
    goals,
    messages,
    activeInvite,
    lastSyncedAt,
    loginWithGoogle,
    logout,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    saveBudget,
    deleteBudget,
    saveGoal,
    deleteGoal,
    updateFamilySettings,
    updateFamilyMemberLabels,
    updateUserMemberRole,
    applyStarterPlan,
    createInviteCode,
    joinFamilyByCode,
    sendFamilyMessage,
    deleteFamilyMessage,
  } = useFamilyFinance();

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [sheetInitialType, setSheetInitialType] = useState<TransactionType>('expense');
  const [sheetGoalId, setSheetGoalId] = useState('');
  const [toastAlert, setToastAlert] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sakurumah-theme') === 'dark';
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('sakurumah-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('sakurumah-theme', 'light');
    }
  }, [darkMode]);

  const summary = useMemo(
    () => computeMonthlySummary(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  const budgetStatuses = useMemo(
    () => computeBudgetStatuses(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  const overallSummary = useMemo(
    () => computePeriodSummary(transactions, budgets, 'all', selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  const overallBudgetStatuses = useMemo(
    () => computeOverallBudgetStatuses(transactions, budgets),
    [transactions, budgets]
  );

  const handleOpenNewTx = (defaultType: TransactionType = 'expense', goalId = '') => {
    setEditingTx(null);
    setSheetInitialType(defaultType);
    setSheetGoalId(goalId);
    setSheetOpen(true);
  };

  const handleEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setSheetInitialType(tx.type);
    setSheetGoalId(tx.goalId || '');
    setSheetOpen(true);
  };

  const handleSaveTx = async (input: NewTransactionInput, existingTx?: Transaction) => {
    if (existingTx) {
      await updateTransaction(existingTx, input);
    } else {
      await addTransaction(input);
    }

    if (input.type === 'expense') {
      const txMonth = input.date.slice(0, 7);
      const matchingBudget = budgets.find((b) => b.isActive && b.category === input.category);
      if (matchingBudget) {
        const currentSpentForMonth = transactions
          .filter(
            (t) =>
              t.monthKey === txMonth &&
              t.type === 'expense' &&
              t.category === input.category &&
              t.id !== existingTx?.id
          )
          .reduce((sum, t) => sum + t.amount, 0);
        const nextSpent = currentSpentForMonth + input.amount;
        const pct = (nextSpent / matchingBudget.limitAmount) * 100;

        if (pct >= 100) {
          const msg = `${input.category}: ${pct.toFixed(0)}% (${formatIDR(nextSpent)}) melebihi target.`;
          setToastAlert(msg);
          if (profile?.reminderEnabled) {
            void sendBudgetNotification('SakuRumah · Melebihi Target', msg);
          }
        } else if (pct >= matchingBudget.alertThreshold) {
          const msg = `${input.category}: ${pct.toFixed(0)}% dari pagu ${formatIDR(matchingBudget.limitAmount)}.`;
          setToastAlert(msg);
          if (profile?.reminderEnabled) {
            void sendBudgetNotification('Pengingat SakuRumah', msg);
          }
        }
      }
    }
  };

  if (!authReady) {
    return (
      <AppLoadingScreen
        subtitle="Memeriksa sesi akun Anda..."
      />
    );
  }

  if (!user) {
    return (
      <>
        <OfflineIndicator />
        <AuthGate
          onLogin={loginWithGoogle}
          error={authError}
          errorDomain={authErrorDomain}
        />
      </>
    );
  }

  if (loadingData || !family) {
    return (
      <AppLoadingScreen
        subtitle="Menghubungkan data keuangan keluarga realtime..."
      />
    );
  }

  const navItems: { id: AppTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'budgets', label: 'Anggaran', icon: Wallet },
    { id: 'goals', label: 'Tabungan', icon: Vault },
    { id: 'reports', label: 'Laporan', icon: BarChart3 },
    { id: 'chat', label: 'Chat', icon: MessageCircle },
    { id: 'settings', label: 'Pengaturan', icon: Settings },
  ];

  const alertCount = budgetStatuses.filter((b) => b.severity !== 'safe').length;

  return (
    <div className="min-h-screen bg-[#F4F7FC] dark:bg-[#09111E] text-slate-900 dark:text-slate-100">
      <OfflineIndicator />

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 p-5 z-30">
        <div className="space-y-6">
          <div className="px-1">
            <LakuLogo />
          </div>

          <button
            type="button"
            onClick={() => handleOpenNewTx('expense')}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] hover:opacity-95 text-white text-sm font-semibold px-4 py-2.5 shadow-md shadow-blue-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Catat</span>
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-[#0052CC] dark:text-sky-300 font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'budgets' && alertCount > 0 && (
                    <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                      {alertCount}
                    </span>
                  )}
                  {item.id === 'chat' && messages.length > 0 && (
                    <span className="font-mono text-xs font-bold text-[#005CE6] dark:text-sky-400">
                      {messages.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <PWAInstallButton variant="full" />
          <div className="px-2 space-y-0.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-green-600 dark:text-green-400">
              <Radio className="w-3 h-3" />
              <span>Realtime</span>
            </p>
            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {family.name}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <div className="lg:hidden pt-safe bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800">
        <header className="px-4 py-2.5 flex items-center justify-between gap-3">
          <LakuLogo size="sm" />
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              aria-label="Pengaturan"
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border ${
                activeTab === 'settings'
                  ? 'border-[#005CE6] bg-blue-50 dark:bg-blue-950/60 text-[#005CE6] dark:text-sky-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>
      </div>

      {/* Main Content */}
      <main className="lg:pl-64 pb-24 lg:pb-12">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6">
          {(appError || toastAlert) && (
            <div className="mb-5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-amber-950 dark:text-amber-100">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{appError || toastAlert}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setToastAlert(null);
                  clearAppError();
                }}
                aria-label="Tutup"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-amber-800 dark:text-amber-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'dashboard' && (
              <DashboardView
                family={family}
                selectedMonth={selectedMonth}
                onChangeMonth={setSelectedMonth}
                summary={summary}
                transactions={transactions}
                budgets={budgets}
                budgetStatuses={budgetStatuses}
                hasSetupData={budgets.length > 0 || goals.length > 0}
                lastSyncedAt={lastSyncedAt}
                onApplyStarterPlan={applyStarterPlan}
                onOpenNewTx={(t) => handleOpenNewTx(t)}
                onEditTx={handleEditTx}
                onGoToBudgets={() => setActiveTab('budgets')}
                onGoToReports={() => setActiveTab('reports')}
              />
            )}

            {activeTab === 'budgets' && (
              <BudgetView
                selectedMonth={selectedMonth}
                family={family}
                summary={summary}
                overallSummary={overallSummary}
                goals={goals}
                budgetStatuses={budgetStatuses}
                overallBudgetStatuses={overallBudgetStatuses}
                onSaveBudget={saveBudget}
                onDeleteBudget={deleteBudget}
                onApplyStarterPlan={applyStarterPlan}
                onOpenNewTx={(t) => handleOpenNewTx(t)}
                onGoToGoals={() => setActiveTab('goals')}
              />
            )}

            {activeTab === 'goals' && (
              <GoalsView
                goals={goals}
                onSaveGoal={saveGoal}
                onDeleteGoal={deleteGoal}
                onDepositToGoal={(type, goalId) => handleOpenNewTx(type, goalId)}
                onApplyStarterPlan={applyStarterPlan}
              />
            )}

            {activeTab === 'reports' && (
              <ReportView
                family={family}
                selectedMonth={selectedMonth}
                onChangeMonth={setSelectedMonth}
                transactions={transactions}
                budgets={budgets}
                goals={goals}
              />
            )}

            {activeTab === 'chat' && (
              <ChatView
                family={family}
                currentUid={user.uid}
                preferredMemberRole={profile?.memberRole}
                messages={messages}
                onSendMessage={sendFamilyMessage}
                onDeleteMessage={deleteFamilyMessage}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                family={family}
                profile={profile}
                activeInvite={activeInvite}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                onUpdateFamily={updateFamilySettings}
                onUpdateMemberLabels={updateFamilyMemberLabels}
                onUpdateUserMemberRole={updateUserMemberRole}
                onCreateInviteCode={createInviteCode}
                onJoinFamilyByCode={joinFamilyByCode}
                onLogout={logout}
              />
            )}
          </motion.div>

          {activeTab !== 'chat' && (
            <footer className="mt-8 pt-2 text-center text-xs text-slate-500 dark:text-slate-400">
              SakuRumah · Keuangan Keluarga
            </footer>
          )}
        </div>
      </main>

      {/* Mobile Quick Add Floating Button */}
      {activeTab !== 'chat' && activeTab !== 'settings' && (
        <button
          type="button"
          onClick={() => handleOpenNewTx('expense')}
          aria-label="Catat Transaksi"
          className="lg:hidden fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] right-3.5 z-30 w-11 h-11 rounded-full bg-[#005CE6]/70 hover:bg-[#005CE6]/90 dark:bg-sky-500/70 backdrop-blur-md text-white flex items-center justify-center border border-white/35 dark:border-white/20 shadow-md shadow-blue-600/15 active:scale-95 transition-all"
        >
          <Plus className="w-5 h-5" />
        </button>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navigasi Utama"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {[
            { id: 'dashboard' as const, label: 'Ringkasan', icon: LayoutDashboard },
            { id: 'budgets' as const, label: 'Anggaran', icon: Wallet },
            { id: 'goals' as const, label: 'Tabungan', icon: Vault },
            { id: 'reports' as const, label: 'Laporan', icon: BarChart3 },
            { id: 'chat' as const, label: 'Chat', icon: MessageCircle },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 ${
                  active
                    ? 'text-[#005CE6] dark:text-sky-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] tracking-tight whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <TransactionSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSave={handleSaveTx}
        onDelete={deleteTransaction}
        editingTx={editingTx}
        initialType={sheetInitialType}
        initialGoalId={sheetGoalId}
        memberLabels={family.memberLabels}
        preferredMemberRole={profile?.memberRole}
        goals={goals}
        budgetStatuses={budgetStatuses}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FamilyFinanceApp />
    </ErrorBoundary>
  );
}
