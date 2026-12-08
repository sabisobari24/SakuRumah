export type TransactionType = 'income' | 'expense' | 'saving' | 'investment';
export type BudgetGroup = 'needs' | 'wants';
export type GoalKind = 'saving' | 'investment';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  familyId: string;
  memberRole?: string;
  reminderEnabled: boolean;
  reminderTime: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const DEFAULT_MEMBER_LABELS = ['Ayah', 'Ibu', 'Anak', 'Lainnya'];

export interface Family {
  id: string;
  name: string;
  ownerId: string;
  memberUids: string[];
  memberLabels: string[];
  monthlyIncomeTarget: number;
  needsRatio: number;
  wantsRatio: number;
  savingInvestRatio: number;
  currency: string;
  lastInviteCode?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FamilyInvite {
  code: string;
  familyId: string;
  familyName: string;
  ownerId: string;
  createdAt?: unknown;
}

export interface Transaction {
  id: string;
  familyId: string;
  type: TransactionType;
  category: string;
  amount: number;
  date: string;
  monthKey: string;
  memberName: string;
  account: string;
  note: string;
  goalId: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Budget {
  id: string;
  familyId: string;
  category: string;
  limitAmount: number;
  alertThreshold: number;
  group: BudgetGroup;
  isActive: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Goal {
  id: string;
  familyId: string;
  title: string;
  kind: GoalKind;
  instrument: string;
  targetAmount: number;
  currentAmount: number;
  monthlyTarget: number;
  expectedAnnualReturn: number;
  targetDate: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ChatTopic = 'umum' | 'belanja' | 'anggaran' | 'tabungan';

export const CHAT_TOPIC_LABELS: Record<ChatTopic, string> = {
  umum: 'Umum',
  belanja: 'Belanja',
  anggaran: 'Anggaran',
  tabungan: 'Tabungan',
};

export interface FamilyMessage {
  id: string;
  familyId: string;
  senderUid: string;
  senderName: string;
  senderRole: string;
  text: string;
  topic: ChatTopic;
  relatedAmount: number;
  createdAt?: unknown;
}

export interface CategoryAllocation {
  category: string;
  amount: number;
  percentage: number;
  group: BudgetGroup;
}

export interface MonthlySummary {
  monthKey: string;
  income: number;
  expense: number;
  saving: number;
  investment: number;
  totalSavedAndInvested: number;
  netCashflow: number;
  savingRate: number;
  needsSpent: number;
  wantsSpent: number;
  needsActualPct: number;
  wantsActualPct: number;
  savingInvestActualPct: number;
  expenseBreakdown: CategoryAllocation[];
  incomeBreakdown: { category: string; amount: number; percentage: number }[];
  transactionCount: number;
}

export type RecapPeriod = '3m' | '6m' | '1y' | 'all';
export type ReportScope = 'month' | RecapPeriod;

export interface PeriodMonthPoint {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
  saving: number;
  investment: number;
  totalSavedAndInvested: number;
  netCashflow: number;
}

export interface PeriodSummary {
  period: RecapPeriod;
  title: string;
  subtitle: string;
  monthKeys: string[];
  monthCount: number;
  income: number;
  expense: number;
  saving: number;
  investment: number;
  totalSavedAndInvested: number;
  netCashflow: number;
  savingRate: number;
  avgMonthlyIncome: number;
  avgMonthlyExpense: number;
  needsSpent: number;
  wantsSpent: number;
  needsActualPct: number;
  wantsActualPct: number;
  savingInvestActualPct: number;
  expenseBreakdown: CategoryAllocation[];
  incomeBreakdown: { category: string; amount: number; percentage: number }[];
  monthlySeries: PeriodMonthPoint[];
  transactionCount: number;
  filteredTransactions: Transaction[];
}

export interface BudgetStatus {
  budget: Budget;
  spent: number;
  remaining: number;
  dailyAllowance: number;
  percentage: number;
  severity: 'safe' | 'warning' | 'exceeded';
}

export interface HealthPillar {
  id: string;
  title: string;
  passed: boolean;
  actualLabel: string;
  targetLabel: string;
  advice: string;
}

export type ReportGrade = 'A' | 'B' | 'C' | 'D';

export interface HealthCheckResult {
  grade: ReportGrade;
  gradeLabel: 'Sangat Baik' | 'Baik' | 'Buruk' | 'Sangat Buruk';
  summaryNote: string;
  passedCount: number;
  totalCount: number;
  statusLabel: 'Sehat' | 'Perlu Penyesuaian' | 'Perhatian Khusus';
  pillars: HealthPillar[];
}

export const INCOME_CATEGORIES = [
  'Gaji Utama',
  'Gaji Pasangan',
  'Bonus & THR',
  'Usaha Sampingan',
  'Dividen & Bagi Hasil',
  'Pendapatan Lainnya',
];

export const EXPENSE_CATEGORIES: { name: string; group: BudgetGroup }[] = [
  { name: 'Belanja Dapur & Pangan', group: 'needs' },
  { name: 'Tagihan Listrik, Air & Internet', group: 'needs' },
  { name: 'Pendidikan Anak', group: 'needs' },
  { name: 'Kebutuhan Anak', group: 'needs' },
  { name: 'Kesehatan & Obat', group: 'needs' },
  { name: 'Transportasi & BBM', group: 'needs' },
  { name: 'Cicilan / Sewa Rumah', group: 'needs' },
  { name: 'Hiburan & Wisata Keluarga', group: 'wants' },
  { name: 'Makan di Luar & Kafe', group: 'wants' },
  { name: 'Belanja Pribadi & Hobi', group: 'wants' },
  { name: 'Sosial, Zakat & Hadiah', group: 'wants' },
];

export const SAVING_CATEGORIES = [
  'Dana Darurat Keluarga',
  'Tabungan Pendidikan',
  'Tabungan Rumah / Kendaraan',
  'Tabungan Ibadah & Liburan',
  'Tabungan Lainnya',
];

export const INVESTMENT_CATEGORIES = [
  'Reksa Dana Pasar Uang',
  'Reksa Dana Saham / Indeks',
  'Emas & Logam Mulia',
  'SBN / Obligasi Ritel',
  'Saham / ETF',
  'Deposito Berjangka',
];

export const BANK_ACCOUNTS: string[] = [
  'BRI',
  'Mandiri',
  'DKI',
  'BTN',
  'BSI',
];

export const EWALLET_ACCOUNTS: string[] = [
  'GoPay',
  'ShopeePay',
];

export const CASH_ACCOUNTS: string[] = [
  'Cash',
];

export const ACCOUNTS: string[] = [
  ...BANK_ACCOUNTS,
  ...EWALLET_ACCOUNTS,
  ...CASH_ACCOUNTS,
];

export interface BankMeta {
  code: string;
  fullName: string;
  tagline: string;
  kind: 'bank' | 'ewallet' | 'cash';
  accentBg: string;
  accentBorder: string;
  accentText: string;
}

export const BANK_METADATA: Record<string, BankMeta> = {
  BRI: {
    code: 'BRI',
    fullName: 'Bank BRI',
    tagline: 'Rakyat Indonesia',
    kind: 'bank',
    accentBg: 'bg-blue-50/80 dark:bg-blue-950/40',
    accentBorder: 'border-[#00529C] dark:border-sky-400',
    accentText: 'text-[#00529C] dark:text-sky-300',
  },
  Mandiri: {
    code: 'Mandiri',
    fullName: 'Bank Mandiri',
    tagline: "Livin' Mandiri",
    kind: 'bank',
    accentBg: 'bg-amber-50/80 dark:bg-amber-950/30',
    accentBorder: 'border-[#003D79] dark:border-amber-400',
    accentText: 'text-[#003D79] dark:text-amber-300',
  },
  DKI: {
    code: 'DKI',
    fullName: 'Bank DKI',
    tagline: 'JakOne Mobile',
    kind: 'bank',
    accentBg: 'bg-rose-50/80 dark:bg-rose-950/30',
    accentBorder: 'border-[#D9232E] dark:border-rose-400',
    accentText: 'text-[#D9232E] dark:text-rose-300',
  },
  BTN: {
    code: 'BTN',
    fullName: 'Bank BTN',
    tagline: 'Tabungan Negara',
    kind: 'bank',
    accentBg: 'bg-orange-50/80 dark:bg-orange-950/30',
    accentBorder: 'border-[#005596] dark:border-orange-400',
    accentText: 'text-[#005596] dark:text-orange-300',
  },
  BSI: {
    code: 'BSI',
    fullName: 'Bank BSI',
    tagline: 'Syariah Indonesia',
    kind: 'bank',
    accentBg: 'bg-teal-50/80 dark:bg-teal-950/30',
    accentBorder: 'border-[#00A39D] dark:border-teal-400',
    accentText: 'text-[#008C87] dark:text-teal-300',
  },
  GoPay: {
    code: 'GoPay',
    fullName: 'GoPay',
    tagline: 'Dompet Digital',
    kind: 'ewallet',
    accentBg: 'bg-cyan-50/80 dark:bg-cyan-950/30',
    accentBorder: 'border-[#00AED6] dark:border-cyan-400',
    accentText: 'text-[#0094B8] dark:text-cyan-300',
  },
  ShopeePay: {
    code: 'ShopeePay',
    fullName: 'ShopeePay',
    tagline: 'Dompet Digital',
    kind: 'ewallet',
    accentBg: 'bg-orange-50/80 dark:bg-orange-950/30',
    accentBorder: 'border-[#EE4D2D] dark:border-orange-400',
    accentText: 'text-[#EE4D2D] dark:text-orange-300',
  },
  Cash: {
    code: 'Cash',
    fullName: 'Cash / Tunai',
    tagline: 'Uang Tunai',
    kind: 'cash',
    accentBg: 'bg-emerald-50/80 dark:bg-emerald-950/30',
    accentBorder: 'border-emerald-600 dark:border-emerald-400',
    accentText: 'text-emerald-700 dark:text-emerald-300',
  },
};

export const TYPE_LABELS: Record<TransactionType, string> = {
  income: 'Pendapatan',
  expense: 'Pengeluaran',
  saving: 'Tabungan',
  investment: 'Investasi',
};

export const STARTER_BUDGETS: {
  category: string;
  limitAmount: number;
  alertThreshold: number;
  group: BudgetGroup;
}[] = [
  { category: 'Belanja Dapur & Pangan', limitAmount: 3500000, alertThreshold: 80, group: 'needs' },
  { category: 'Tagihan Listrik, Air & Internet', limitAmount: 1200000, alertThreshold: 85, group: 'needs' },
  { category: 'Transportasi & BBM', limitAmount: 1000000, alertThreshold: 80, group: 'needs' },
  { category: 'Pendidikan Anak', limitAmount: 1500000, alertThreshold: 90, group: 'needs' },
  { category: 'Kebutuhan Anak', limitAmount: 1000000, alertThreshold: 80, group: 'needs' },
  { category: 'Hiburan & Wisata Keluarga', limitAmount: 800000, alertThreshold: 80, group: 'wants' },
];

export const STARTER_GOALS: {
  title: string;
  kind: GoalKind;
  instrument: string;
  targetAmount: number;
  currentAmount: number;
  monthlyTarget: number;
  expectedAnnualReturn: number;
  targetDate: string;
}[] = [
  {
    title: 'Dana Darurat 6 Bulan',
    kind: 'saving',
    instrument: 'Tabungan Terpisah & RDPU',
    targetAmount: 36000000,
    currentAmount: 0,
    monthlyTarget: 1500000,
    expectedAnnualReturn: 4.5,
    targetDate: '2028-12-31',
  },
  {
    title: 'Dana Pendidikan & Masa Depan',
    kind: 'investment',
    instrument: 'Reksa Dana & Emas',
    targetAmount: 100000000,
    currentAmount: 0,
    monthlyTarget: 1500000,
    expectedAnnualReturn: 9,
    targetDate: '2032-06-30',
  },
];
