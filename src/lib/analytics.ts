import {
  Budget,
  BudgetGroup,
  BudgetStatus,
  EXPENSE_CATEGORIES,
  Family,
  Goal,
  HealthCheckResult,
  HealthPillar,
  MonthlySummary,
  Transaction,
  TYPE_LABELS,
} from '../types/finance';
import { getDaysRemainingInMonth } from './formatters';

function resolveCategoryGroup(category: string, budgets: Budget[]): BudgetGroup {
  const matchingBudget = budgets.find((b) => b.category === category);
  if (matchingBudget) return matchingBudget.group;
  const known = EXPENSE_CATEGORIES.find((c) => c.name === category);
  return known ? known.group : 'needs';
}

export function computeMonthlySummary(
  transactions: Transaction[],
  budgets: Budget[],
  monthKey: string
): MonthlySummary {
  const monthTxs = transactions.filter((t) => t.monthKey === monthKey);

  let income = 0;
  let expense = 0;
  let saving = 0;
  let investment = 0;
  let needsSpent = 0;
  let wantsSpent = 0;

  const expenseMap = new Map<string, number>();
  const incomeMap = new Map<string, number>();

  for (const tx of monthTxs) {
    if (tx.type === 'income') {
      income += tx.amount;
      incomeMap.set(tx.category, (incomeMap.get(tx.category) ?? 0) + tx.amount);
    } else if (tx.type === 'expense') {
      expense += tx.amount;
      expenseMap.set(tx.category, (expenseMap.get(tx.category) ?? 0) + tx.amount);
      const group = resolveCategoryGroup(tx.category, budgets);
      if (group === 'needs') needsSpent += tx.amount;
      else wantsSpent += tx.amount;
    } else if (tx.type === 'saving') {
      saving += tx.amount;
    } else if (tx.type === 'investment') {
      investment += tx.amount;
    }
  }

  const totalSavedAndInvested = saving + investment;
  const netCashflow = income - expense - totalSavedAndInvested;
  const savingRate = income > 0 ? (totalSavedAndInvested / income) * 100 : 0;

  const baseDivisor = income > 0 ? income : Math.max(expense + totalSavedAndInvested, 1);
  const needsActualPct = (needsSpent / baseDivisor) * 100;
  const wantsActualPct = (wantsSpent / baseDivisor) * 100;
  const savingInvestActualPct = (totalSavedAndInvested / baseDivisor) * 100;

  const expenseBreakdown = Array.from(expenseMap.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: expense > 0 ? (amount / expense) * 100 : 0,
      group: resolveCategoryGroup(category, budgets),
    }))
    .sort((a, b) => b.amount - a.amount);

  const incomeBreakdown = Array.from(incomeMap.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: income > 0 ? (amount / income) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    monthKey,
    income,
    expense,
    saving,
    investment,
    totalSavedAndInvested,
    netCashflow,
    savingRate,
    needsSpent,
    wantsSpent,
    needsActualPct,
    wantsActualPct,
    savingInvestActualPct,
    expenseBreakdown,
    incomeBreakdown,
    transactionCount: monthTxs.length,
  };
}

export function computeBudgetStatuses(
  transactions: Transaction[],
  budgets: Budget[],
  monthKey: string
): BudgetStatus[] {
  const daysLeft = getDaysRemainingInMonth(monthKey);
  const monthExpenses = transactions.filter(
    (t) => t.monthKey === monthKey && t.type === 'expense'
  );

  const spentByCategory = new Map<string, number>();
  for (const tx of monthExpenses) {
    spentByCategory.set(tx.category, (spentByCategory.get(tx.category) ?? 0) + tx.amount);
  }

  return budgets
    .filter((b) => b.isActive)
    .map((budget) => {
      const spent = spentByCategory.get(budget.category) ?? 0;
      const remaining = budget.limitAmount - spent;
      const percentage = budget.limitAmount > 0 ? (spent / budget.limitAmount) * 100 : 0;
      const dailyAllowance = daysLeft > 0 ? Math.max(0, remaining / daysLeft) : 0;
      const severity: BudgetStatus['severity'] =
        percentage >= 100
          ? 'exceeded'
          : percentage >= budget.alertThreshold
            ? 'warning'
            : 'safe';

      return {
        budget,
        spent,
        remaining,
        dailyAllowance,
        percentage,
        severity,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
}

export function computeHealthCheck(
  summary: MonthlySummary,
  budgetStatuses: BudgetStatus[],
  goals: Goal[],
  family: Family
): HealthCheckResult {
  const maxExpenseRatio = family.needsRatio + family.wantsRatio;
  const actualExpenseRatio =
    summary.income > 0 ? (summary.expense / summary.income) * 100 : 0;
  const exceededCount = budgetStatuses.filter((b) => b.severity === 'exceeded').length;
  const totalGoalProgress = goals.reduce((acc, g) => acc + g.currentAmount, 0);
  const emergencyTarget = Math.max(summary.expense * 3, family.monthlyIncomeTarget * 3, 15_000_000);

  const pillars: HealthPillar[] = [
    {
      id: 'expense-control',
      title: 'Rasio Pengeluaran Terkendali',
      passed: summary.income > 0 && actualExpenseRatio <= maxExpenseRatio,
      actualLabel:
        summary.income > 0 ? `${actualExpenseRatio.toFixed(1)}% dari pendapatan` : 'Belum ada pendapatan',
      targetLabel: `Maksimal ${maxExpenseRatio}%`,
      advice:
        summary.income === 0
          ? 'Catat pendapatan bulan ini agar rasio arus kas terukur otomatis.'
          : actualExpenseRatio <= maxExpenseRatio
            ? 'Pengeluaran keluarga berada dalam batas sehat rencana bulanan.'
            : 'Kurangi pos keinginan agar total pengeluaran kembali di bawah batas target.',
    },
    {
      id: 'saving-invest',
      title: 'Porsi Tabungan & Investasi',
      passed: summary.income > 0 && summary.savingRate >= family.savingInvestRatio,
      actualLabel: `${summary.savingRate.toFixed(1)}% disisihkan`,
      targetLabel: `Minimal ${family.savingInvestRatio}%`,
      advice:
        summary.savingRate >= family.savingInvestRatio
          ? 'Alokasi masa depan keluarga sudah sesuai target sehat.'
          : `Sisihkan tambahan untuk mencapai target minimal ${family.savingInvestRatio}% setiap bulan.`,
    },
    {
      id: 'budget-discipline',
      title: 'Kepatuhan Pos Anggaran',
      passed: budgetStatuses.length > 0 && exceededCount === 0,
      actualLabel:
        budgetStatuses.length === 0
          ? 'Belum ada pos anggaran'
          : exceededCount === 0
            ? 'Semua pos sesuai target'
            : `${exceededCount} pos melebihi batas`,
      targetLabel: '0 pos melebihi batas',
      advice:
        budgetStatuses.length === 0
          ? 'Buat pos anggaran bulanan untuk mengaktifkan pengingat otomatis.'
          : exceededCount === 0
            ? 'Seluruh pos pengeluaran terjaga di bawah pagu bulan ini.'
            : 'Evaluasi pos yang melewati batas dan manfaatkan peringatan dini.',
    },
    {
      id: 'wealth-reserve',
      title: 'Cadangan & Portofolio Tujuan',
      passed: goals.length > 0 && totalGoalProgress > 0,
      actualLabel: `${goals.length} tujuan aktif`,
      targetLabel: `Cadangan target ${Math.round(emergencyTarget / 1_000_000)} jt+`,
      advice:
        goals.length > 0 && totalGoalProgress > 0
          ? 'Pertahankan setoran rutin bulanan ke tabungan dan instrumen investasi.'
          : 'Mulai alokasikan dana darurat dan investasi jangka panjang keluarga.',
    },
  ];

  const passedCount = pillars.filter((p) => p.passed).length;
  const statusLabel: HealthCheckResult['statusLabel'] =
    passedCount >= 3 ? 'Sehat' : passedCount === 2 ? 'Perlu Penyesuaian' : 'Perhatian Khusus';

  return {
    passedCount,
    totalCount: pillars.length,
    statusLabel,
    pillars,
  };
}

export interface ProjectionPoint {
  year: number;
  contributed: number;
  projectedValue: number;
}

export function computeInvestmentProjection(
  initialPrincipal: number,
  monthlyContribution: number,
  annualReturnPct: number,
  years: number
): ProjectionPoint[] {
  const monthlyRate = annualReturnPct / 100 / 12;
  const points: ProjectionPoint[] = [];
  let balance = initialPrincipal;
  let contributed = initialPrincipal;

  points.push({ year: 0, contributed: Math.round(contributed), projectedValue: Math.round(balance) });

  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      balance = (balance + monthlyContribution) * (1 + monthlyRate);
      contributed += monthlyContribution;
    }
    points.push({
      year: y,
      contributed: Math.round(contributed),
      projectedValue: Math.round(balance),
    });
  }

  return points;
}

export function exportTransactionsCSV(
  transactions: Transaction[],
  monthKey: string,
  familyName: string
): void {
  const rows = transactions
    .filter((t) => t.monthKey === monthKey)
    .sort((a, b) => a.date.localeCompare(b.date));

  const header = ['Tanggal', 'Jenis', 'Kategori', 'Nominal (IDR)', 'Anggota', 'Rekening/Akun', 'Catatan'];
  const csvLines = [
    header.join(','),
    ...rows.map((tx) =>
      [
        tx.date,
        TYPE_LABELS[tx.type],
        `"${tx.category.replace(/"/g, '""')}"`,
        String(tx.amount),
        `"${tx.memberName.replace(/"/g, '""')}"`,
        `"${tx.account.replace(/"/g, '""')}"`,
        `"${(tx.note || '').replace(/"/g, '""')}"`,
      ].join(',')
    ),
  ];

  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeFamily = familyName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `laporan-${safeFamily}-${monthKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
