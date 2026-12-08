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
  PeriodMonthPoint,
  PeriodSummary,
  RecapPeriod,
  Transaction,
  TYPE_LABELS,
} from '../types/finance';
import {
  formatIDR,
  formatMonthLabel,
  formatShortMonthLabel,
  getDaysRemainingInMonth,
  getRecentMonthKeys,
} from './formatters';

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

export function computePeriodSummary(
  transactions: Transaction[],
  budgets: Budget[],
  period: RecapPeriod,
  anchorMonth: string
): PeriodSummary {
  let monthKeys: string[] = [];
  let title = 'Rekap Keuangan';
  let subtitle = '';

  if (period === '3m') {
    monthKeys = getRecentMonthKeys(3, anchorMonth);
    title = 'Rekap 3 Bulan';
    subtitle = `${formatShortMonthLabel(monthKeys[0])} – ${formatShortMonthLabel(monthKeys[monthKeys.length - 1])}`;
  } else if (period === '6m') {
    monthKeys = getRecentMonthKeys(6, anchorMonth);
    title = 'Rekap 6 Bulan';
    subtitle = `${formatShortMonthLabel(monthKeys[0])} – ${formatShortMonthLabel(monthKeys[monthKeys.length - 1])}`;
  } else if (period === '1y') {
    const year = anchorMonth.slice(0, 4);
    monthKeys = Array.from({ length: 12 }, (_, idx) => `${year}-${String(idx + 1).padStart(2, '0')}`);
    title = `Rekap Tahunan ${year}`;
    subtitle = `Januari – Desember ${year}`;
  } else {
    const uniqueMonths = Array.from(new Set(transactions.map((t) => t.monthKey))).sort();
    monthKeys = uniqueMonths.length > 0 ? uniqueMonths : [anchorMonth];
    title = 'Rekap Keseluruhan';
    subtitle =
      uniqueMonths.length > 1
        ? `${formatMonthLabel(uniqueMonths[0])} – ${formatMonthLabel(uniqueMonths[uniqueMonths.length - 1])}`
        : uniqueMonths.length === 1
          ? formatMonthLabel(uniqueMonths[0])
          : 'Semua transaksi tercatat';
  }

  const keySet = new Set(monthKeys);
  const filteredTransactions =
    period === 'all'
      ? [...transactions].sort((a, b) => b.date.localeCompare(a.date))
      : transactions
          .filter((t) => keySet.has(t.monthKey))
          .sort((a, b) => b.date.localeCompare(a.date));

  let income = 0;
  let expense = 0;
  let saving = 0;
  let investment = 0;
  let needsSpent = 0;
  let wantsSpent = 0;

  const expenseMap = new Map<string, number>();
  const incomeMap = new Map<string, number>();
  const monthBuckets = new Map<
    string,
    { income: number; expense: number; saving: number; investment: number }
  >();

  for (const key of monthKeys) {
    monthBuckets.set(key, { income: 0, expense: 0, saving: 0, investment: 0 });
  }

  const activeMonths = new Set<string>();

  for (const tx of filteredTransactions) {
    activeMonths.add(tx.monthKey);
    const bucket = monthBuckets.get(tx.monthKey) ?? {
      income: 0,
      expense: 0,
      saving: 0,
      investment: 0,
    };

    if (tx.type === 'income') {
      income += tx.amount;
      bucket.income += tx.amount;
      incomeMap.set(tx.category, (incomeMap.get(tx.category) ?? 0) + tx.amount);
    } else if (tx.type === 'expense') {
      expense += tx.amount;
      bucket.expense += tx.amount;
      expenseMap.set(tx.category, (expenseMap.get(tx.category) ?? 0) + tx.amount);
      const group = resolveCategoryGroup(tx.category, budgets);
      if (group === 'needs') needsSpent += tx.amount;
      else wantsSpent += tx.amount;
    } else if (tx.type === 'saving') {
      saving += tx.amount;
      bucket.saving += tx.amount;
    } else if (tx.type === 'investment') {
      investment += tx.amount;
      bucket.investment += tx.amount;
    }

    monthBuckets.set(tx.monthKey, bucket);
  }

  const totalSavedAndInvested = saving + investment;
  const netCashflow = income - expense - totalSavedAndInvested;
  const savingRate = income > 0 ? (totalSavedAndInvested / income) * 100 : 0;
  const activeCount = Math.max(activeMonths.size, 1);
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

  const seriesKeys = period === 'all' && monthKeys.length > 12 ? monthKeys.slice(-12) : monthKeys;
  const monthlySeries: PeriodMonthPoint[] = seriesKeys.map((k) => {
    const b = monthBuckets.get(k) ?? { income: 0, expense: 0, saving: 0, investment: 0 };
    const savedInv = b.saving + b.investment;
    return {
      monthKey: k,
      label: formatShortMonthLabel(k),
      income: b.income,
      expense: b.expense,
      saving: b.saving,
      investment: b.investment,
      totalSavedAndInvested: savedInv,
      netCashflow: b.income - b.expense - savedInv,
    };
  });

  return {
    period,
    title,
    subtitle,
    monthKeys,
    monthCount: activeMonths.size,
    income,
    expense,
    saving,
    investment,
    totalSavedAndInvested,
    netCashflow,
    savingRate,
    avgMonthlyIncome: Math.round(income / activeCount),
    avgMonthlyExpense: Math.round(expense / activeCount),
    needsSpent,
    wantsSpent,
    needsActualPct,
    wantsActualPct,
    savingInvestActualPct,
    expenseBreakdown,
    incomeBreakdown,
    monthlySeries,
    transactionCount: filteredTransactions.length,
    filteredTransactions,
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

export function computeOverallBudgetStatuses(
  transactions: Transaction[],
  budgets: Budget[]
): BudgetStatus[] {
  const activeMonths = new Set(transactions.map((t) => t.monthKey));
  const monthCount = Math.max(1, activeMonths.size);
  const allExpenses = transactions.filter((t) => t.type === 'expense');

  const spentByCategory = new Map<string, number>();
  for (const tx of allExpenses) {
    spentByCategory.set(tx.category, (spentByCategory.get(tx.category) ?? 0) + tx.amount);
  }

  return budgets
    .filter((b) => b.isActive)
    .map((budget) => {
      const avgMonthlySpent = Math.round((spentByCategory.get(budget.category) ?? 0) / monthCount);
      const remaining = budget.limitAmount - avgMonthlySpent;
      const percentage = budget.limitAmount > 0 ? (avgMonthlySpent / budget.limitAmount) * 100 : 0;
      const dailyAllowance = Math.max(0, remaining / 30);
      const severity: BudgetStatus['severity'] =
        percentage >= 100
          ? 'exceeded'
          : percentage >= budget.alertThreshold
            ? 'warning'
            : 'safe';

      return {
        budget,
        spent: avgMonthlySpent,
        remaining,
        dailyAllowance,
        percentage,
        severity,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
}

export interface HealthSummaryInput {
  income: number;
  expense: number;
  totalSavedAndInvested: number;
  netCashflow: number;
  savingRate: number;
  wantsSpent: number;
  wantsActualPct: number;
  avgMonthlyExpense?: number;
}

export function computeHealthCheck(
  summary: HealthSummaryInput,
  budgetStatuses: BudgetStatus[],
  goals: Goal[],
  family: Family
): HealthCheckResult {
  const maxExpenseRatio = family.needsRatio + family.wantsRatio;
  const actualExpenseRatio =
    summary.income > 0 ? (summary.expense / summary.income) * 100 : 0;
  const exceededCount = budgetStatuses.filter((b) => b.severity === 'exceeded').length;
  const totalGoalProgress = goals.reduce((acc, g) => acc + g.currentAmount, 0);
  const monthlyExpenseBase = summary.avgMonthlyExpense ?? summary.expense;
  const emergencyTarget = Math.max(monthlyExpenseBase * 3, family.monthlyIncomeTarget * 3, 15_000_000);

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
          ? 'Catat pendapatan agar rasio arus kas terukur otomatis.'
          : actualExpenseRatio <= maxExpenseRatio
            ? 'Pengeluaran keluarga berada dalam batas sehat rencana.'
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
          : `Sisihkan tambahan untuk mencapai target minimal ${family.savingInvestRatio}%.`,
    },
    {
      id: 'budget-discipline',
      title: 'Kepatuhan Pos Anggaran',
      passed: budgetStatuses.length > 0 && exceededCount === 0,
      actualLabel:
        budgetStatuses.length === 0
          ? 'Belum ada pos anggaran'
          : exceededCount === 0
            ? 'Rata-rata pos aman'
            : `${exceededCount} pos melebihi pagu`,
      targetLabel: '0 pos melebihi pagu',
      advice:
        budgetStatuses.length === 0
          ? 'Buat pos anggaran agar pengeluaran setiap kategori lebih terkontrol.'
          : exceededCount === 0
            ? 'Rata-rata pos pengeluaran terjaga di bawah pagu.'
            : 'Evaluasi pos yang sering melewati batas agar pengeluaran terkendali.',
    },
    {
      id: 'wealth-reserve',
      title: 'Cadangan & Portofolio Tujuan',
      passed: goals.length > 0 && totalGoalProgress > 0,
      actualLabel: `${goals.length} tujuan aktif`,
      targetLabel: `Cadangan target ${Math.round(emergencyTarget / 1_000_000)} jt+`,
      advice:
        goals.length > 0 && totalGoalProgress > 0
          ? 'Pertahankan setoran rutin ke tabungan dan instrumen investasi.'
          : 'Mulai alokasikan dana darurat dan investasi jangka panjang keluarga.',
    },
  ];

  const passedCount = pillars.filter((p) => p.passed).length;

  let effectiveScore = passedCount;
  if (summary.income > 0 && summary.netCashflow < 0) {
    effectiveScore = Math.max(0, effectiveScore - 1);
  }
  if (exceededCount >= 2) {
    effectiveScore = Math.max(0, effectiveScore - 1);
  }

  let grade: HealthCheckResult['grade'] = 'D';
  let gradeLabel: HealthCheckResult['gradeLabel'] = 'Sangat Buruk';
  let statusLabel: HealthCheckResult['statusLabel'] = 'Perhatian Khusus';
  let summaryNote = 'Pengeluaran & target simpanan perlu segera dibenahi.';

  if (effectiveScore >= 4) {
    grade = 'A';
    gradeLabel = 'Sangat Baik';
    statusLabel = 'Sehat';
    summaryNote = 'Kas keseluruhan surplus, tabungan sesuai target, dan semua pos aman.';
  } else if (effectiveScore === 3) {
    grade = 'B';
    gradeLabel = 'Baik';
    statusLabel = 'Sehat';
    summaryNote = 'Keuangan keseluruhan terjaga baik, tinggal rapikan 1 catatan kecil.';
  } else if (effectiveScore === 2) {
    grade = 'C';
    gradeLabel = 'Buruk';
    statusLabel = 'Perlu Penyesuaian';
    summaryNote = 'Secara umum belum seimbang, perlu pengetatan segera.';
  } else {
    grade = 'D';
    gradeLabel = 'Sangat Buruk';
    statusLabel = 'Perhatian Khusus';
    summaryNote =
      summary.income === 0 && summary.expense === 0
        ? 'Belum ada data tercatat. Mulai catat transaksi keluarga.'
        : 'Arus kas keseluruhan & batas anggaran tertekan, segera perbaiki.';
  }

  return {
    grade,
    gradeLabel,
    summaryNote,
    passedCount,
    totalCount: pillars.length,
    statusLabel,
    pillars,
  };
}

export interface FinancialAdviceItem {
  id: string;
  priority: 'urgent' | 'action' | 'positive';
  title: string;
  recommendation: string;
  actionType?: 'income' | 'saving' | 'investment' | 'budget' | 'goals' | 'edit-budget';
  actionLabel?: string;
  budgetId?: string;
}

export function computeFinancialActionPlan(
  summary: HealthSummaryInput,
  budgetStatuses: BudgetStatus[],
  goals: Goal[],
  family: Family
): FinancialAdviceItem[] {
  const items: FinancialAdviceItem[] = [];
  const exceeded = budgetStatuses.filter((b) => b.severity === 'exceeded');
  const warnings = budgetStatuses.filter((b) => b.severity === 'warning');
  const maxExpenseRatio = family.needsRatio + family.wantsRatio;
  const actualExpenseRatio =
    summary.income > 0 ? (summary.expense / summary.income) * 100 : 0;
  const totalGoalProgress = goals.reduce((acc, g) => acc + g.currentAmount, 0);

  if (summary.income === 0) {
    items.push({
      id: 'missing-income',
      priority: 'urgent',
      title: 'Catat pemasukan keluarga terlebih dahulu',
      recommendation: 'Input pendapatan agar nilai raport dan rasio anggaran terhitung akurat.',
      actionType: 'income',
      actionLabel: 'Catat Masuk',
    });
  } else if (summary.netCashflow < 0) {
    items.push({
      id: 'negative-cashflow',
      priority: 'urgent',
      title: `Tutup akumulasi defisit kas ${formatIDR(Math.abs(summary.netCashflow))}`,
      recommendation: 'Pengeluaran & simpanan melampaui pemasukan. Kurangi belanja atau tambah kas.',
      actionType: 'income',
      actionLabel: 'Tambah Kas',
    });
  }

  if (budgetStatuses.length === 0) {
    items.push({
      id: 'add-budgets',
      priority: 'action',
      title: 'Buat pos anggaran bulanan',
      recommendation: 'Tambahkan pagu pengeluaran agar belanja tiap kategori terkontrol.',
      actionType: 'budget',
      actionLabel: 'Tambah Pos',
    });
  } else if (exceeded.length > 0) {
    const top = exceeded[0];
    items.push({
      id: 'budget-exceeded',
      priority: 'urgent',
      title: `Turunkan rata-rata pos ${top.budget.category}`,
      recommendation: `Melebihi pagu ${formatIDR(Math.abs(top.remaining))}/bln. Kurangi belanja atau atur ulang pagunya.`,
      actionType: 'edit-budget',
      actionLabel: 'Atur Pagu',
      budgetId: top.budget.id,
    });
  } else if (warnings.length > 0) {
    const top = warnings[0];
    items.push({
      id: 'budget-warning',
      priority: 'action',
      title: `Jaga batas pos ${top.budget.category} (${top.percentage.toFixed(0)}%)`,
      recommendation: `Batasi belanja maksimal ${formatIDR(top.dailyAllowance)}/hari agar tetap aman.`,
      actionType: 'edit-budget',
      actionLabel: 'Cek Pagu',
      budgetId: top.budget.id,
    });
  }

  if (summary.income > 0 && actualExpenseRatio > maxExpenseRatio) {
    const overExpense = Math.max(
      0,
      Math.round(summary.expense - (summary.income * maxExpenseRatio) / 100)
    );
    const highestPos = budgetStatuses[0];
    if (summary.wantsActualPct > family.wantsRatio) {
      const overWants = Math.max(
        0,
        Math.round(summary.wantsSpent - (summary.income * family.wantsRatio) / 100)
      );
      items.push({
        id: 'wants-high',
        priority: 'action',
        title: `Kurangi porsi Keinginan (${summary.wantsActualPct.toFixed(0)}% → maks ${family.wantsRatio}%)`,
        recommendation: `Hemat sekitar ${formatIDR(overWants)} dari belanja gaya hidup agar arus kas seimbang.`,
        actionType: highestPos ? 'edit-budget' : 'budget',
        actionLabel: highestPos ? 'Evaluasi Pos' : 'Atur Pos',
        budgetId: highestPos?.budget.id,
      });
    } else {
      items.push({
        id: 'expense-ratio-high',
        priority: 'action',
        title: `Tekan total pengeluaran (${actualExpenseRatio.toFixed(0)}% → maks ${maxExpenseRatio}%)`,
        recommendation: `Kurangi pengeluaran sekitar ${formatIDR(overExpense)} atau tambah pemasukan keluarga.`,
        actionType: highestPos ? 'edit-budget' : 'income',
        actionLabel: highestPos ? 'Evaluasi Pos' : 'Tambah Kas',
        budgetId: highestPos?.budget.id,
      });
    }
  }

  if (summary.income > 0 && summary.savingRate < family.savingInvestRatio) {
    const shortfall = Math.max(
      0,
      Math.round((summary.income * family.savingInvestRatio) / 100 - summary.totalSavedAndInvested)
    );
    items.push({
      id: 'boost-saving',
      priority: 'action',
      title: `Penuhi target Tabungan & Investasi (${family.savingInvestRatio}%)`,
      recommendation: `Baru tersisih ${summary.savingRate.toFixed(0)}%. Sisihkan ${formatIDR(shortfall)} lagi.`,
      actionType: 'saving',
      actionLabel: 'Setor Tabungan',
    });
  }

  if (goals.length === 0) {
    items.push({
      id: 'add-goals',
      priority: 'action',
      title: 'Buat target Dana Darurat keluarga',
      recommendation: 'Aktifkan minimal 1 target tabungan agar dana cadangan lebih terarah.',
      actionType: 'goals',
      actionLabel: 'Buat Target',
    });
  } else if (totalGoalProgress <= 0) {
    items.push({
      id: 'seed-goals',
      priority: 'action',
      title: 'Mulai isi saldo target tabungan',
      recommendation: `Anda punya ${goals.length} target aktif. Setor saldo awal untuk cadangan keluarga.`,
      actionType: 'saving',
      actionLabel: 'Setor Saldo',
    });
  }

  if (items.length === 0) {
    items.push({
      id: 'all-healthy',
      priority: 'positive',
      title: 'Semua indikator raport telah terpenuhi',
      recommendation:
        summary.netCashflow > 0
          ? `Surplus ${formatIDR(summary.netCashflow)} siap dialihkan ke Investasi atau Dana Darurat.`
          : 'Pertahankan kedisiplinan belanja dan setoran rutin keluarga.',
      actionType: summary.netCashflow > 0 ? 'investment' : 'goals',
      actionLabel: summary.netCashflow > 0 ? 'Tambah Investasi' : 'Lihat Target',
    });
  }

  return items.slice(0, 4);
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
