import React from 'react';
import {
  Award,
  BadgePercent,
  Banknote,
  Briefcase,
  CandlestickChart,
  Car,
  CircleDollarSign,
  Coins,
  GraduationCap,
  HandHeart,
  Heart,
  HeartPulse,
  Home,
  Landmark,
  Palmtree,
  PieChart,
  Plane,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  ShoppingBasket,
  Smile,
  Smartphone,
  Store,
  TrendingUp,
  User,
  UserCheck,
  Users,
  UtensilsCrossed,
  Vault,
  Wallet,
  Zap,
} from 'lucide-react';
import { BudgetGroup, EXPENSE_CATEGORIES } from '../types/finance';

export interface CategoryVisual {
  icon: React.FC<{ className?: string }>;
  bgClass: string;
  textClass: string;
  ringClass: string;
  subtitle?: string;
}

const CATEGORY_MAP: Record<string, CategoryVisual> = {
  // Pengeluaran
  'Belanja Dapur & Pangan': {
    icon: ShoppingBasket,
    bgClass: 'bg-emerald-100 dark:bg-emerald-950/80',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    ringClass: 'ring-emerald-500',
  },
  'Tagihan Listrik, Air & Internet': {
    icon: Zap,
    bgClass: 'bg-amber-100 dark:bg-amber-950/80',
    textClass: 'text-amber-600 dark:text-amber-400',
    ringClass: 'ring-amber-500',
  },
  'Pendidikan Anak': {
    icon: GraduationCap,
    bgClass: 'bg-blue-100 dark:bg-blue-950/80',
    textClass: 'text-[#0052CC] dark:text-sky-400',
    ringClass: 'ring-[#005CE6]',
  },
  'Kesehatan & Obat': {
    icon: HeartPulse,
    bgClass: 'bg-rose-100 dark:bg-rose-950/80',
    textClass: 'text-rose-600 dark:text-rose-400',
    ringClass: 'ring-rose-500',
  },
  'Transportasi & BBM': {
    icon: Car,
    bgClass: 'bg-sky-100 dark:bg-sky-950/80',
    textClass: 'text-sky-600 dark:text-sky-400',
    ringClass: 'ring-sky-500',
  },
  'Cicilan / Sewa Rumah': {
    icon: Home,
    bgClass: 'bg-indigo-100 dark:bg-indigo-950/80',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    ringClass: 'ring-indigo-500',
  },
  'Hiburan & Wisata Keluarga': {
    icon: Palmtree,
    bgClass: 'bg-teal-100 dark:bg-teal-950/80',
    textClass: 'text-teal-600 dark:text-teal-400',
    ringClass: 'ring-teal-500',
  },
  'Makan di Luar & Kafe': {
    icon: UtensilsCrossed,
    bgClass: 'bg-orange-100 dark:bg-orange-950/80',
    textClass: 'text-orange-600 dark:text-orange-400',
    ringClass: 'ring-orange-500',
  },
  'Belanja Pribadi & Hobi': {
    icon: ShoppingBag,
    bgClass: 'bg-pink-100 dark:bg-pink-950/80',
    textClass: 'text-pink-600 dark:text-pink-400',
    ringClass: 'ring-pink-500',
  },
  'Sosial, Zakat & Hadiah': {
    icon: HandHeart,
    bgClass: 'bg-green-100 dark:bg-green-950/80',
    textClass: 'text-green-600 dark:text-green-400',
    ringClass: 'ring-green-500',
  },

  // Pendapatan
  'Gaji Utama': {
    icon: Briefcase,
    bgClass: 'bg-blue-100 dark:bg-blue-950/80',
    textClass: 'text-[#0052CC] dark:text-sky-400',
    ringClass: 'ring-[#005CE6]',
  },
  'Gaji Pasangan': {
    icon: Users,
    bgClass: 'bg-sky-100 dark:bg-sky-950/80',
    textClass: 'text-sky-600 dark:text-sky-400',
    ringClass: 'ring-sky-500',
  },
  'Bonus & THR': {
    icon: Award,
    bgClass: 'bg-amber-100 dark:bg-amber-950/80',
    textClass: 'text-amber-600 dark:text-amber-400',
    ringClass: 'ring-amber-500',
  },
  'Usaha Sampingan': {
    icon: Store,
    bgClass: 'bg-emerald-100 dark:bg-emerald-950/80',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    ringClass: 'ring-emerald-500',
  },
  'Dividen & Bagi Hasil': {
    icon: TrendingUp,
    bgClass: 'bg-indigo-100 dark:bg-indigo-950/80',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    ringClass: 'ring-indigo-500',
  },
  'Pendapatan Lainnya': {
    icon: CircleDollarSign,
    bgClass: 'bg-green-100 dark:bg-green-950/80',
    textClass: 'text-green-600 dark:text-green-400',
    ringClass: 'ring-green-500',
  },

  // Tabungan
  'Dana Darurat Keluarga': {
    icon: ShieldCheck,
    bgClass: 'bg-amber-100 dark:bg-amber-950/80',
    textClass: 'text-amber-600 dark:text-amber-400',
    ringClass: 'ring-amber-500',
  },
  'Tabungan Pendidikan': {
    icon: GraduationCap,
    bgClass: 'bg-blue-100 dark:bg-blue-950/80',
    textClass: 'text-[#0052CC] dark:text-sky-400',
    ringClass: 'ring-[#005CE6]',
  },
  'Tabungan Rumah / Kendaraan': {
    icon: Home,
    bgClass: 'bg-indigo-100 dark:bg-indigo-950/80',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    ringClass: 'ring-indigo-500',
  },
  'Tabungan Ibadah & Liburan': {
    icon: Plane,
    bgClass: 'bg-sky-100 dark:bg-sky-950/80',
    textClass: 'text-sky-600 dark:text-sky-400',
    ringClass: 'ring-sky-500',
  },
  'Tabungan Lainnya': {
    icon: Vault,
    bgClass: 'bg-emerald-100 dark:bg-emerald-950/80',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    ringClass: 'ring-emerald-500',
  },

  // Investasi
  'Reksa Dana Pasar Uang': {
    icon: PieChart,
    bgClass: 'bg-blue-100 dark:bg-blue-950/80',
    textClass: 'text-[#0052CC] dark:text-sky-400',
    ringClass: 'ring-[#005CE6]',
  },
  'Reksa Dana Saham / Indeks': {
    icon: TrendingUp,
    bgClass: 'bg-emerald-100 dark:bg-emerald-950/80',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    ringClass: 'ring-emerald-500',
  },
  'Emas & Logam Mulia': {
    icon: Coins,
    bgClass: 'bg-amber-100 dark:bg-amber-950/80',
    textClass: 'text-amber-600 dark:text-amber-400',
    ringClass: 'ring-amber-500',
  },
  'SBN / Obligasi Ritel': {
    icon: Landmark,
    bgClass: 'bg-indigo-100 dark:bg-indigo-950/80',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    ringClass: 'ring-indigo-500',
  },
  'Saham / ETF': {
    icon: CandlestickChart,
    bgClass: 'bg-sky-100 dark:bg-sky-950/80',
    textClass: 'text-sky-600 dark:text-sky-400',
    ringClass: 'ring-sky-500',
  },
  'Deposito Berjangka': {
    icon: BadgePercent,
    bgClass: 'bg-teal-100 dark:bg-teal-950/80',
    textClass: 'text-teal-600 dark:text-teal-400',
    ringClass: 'ring-teal-500',
  },
};

const DEFAULT_VISUAL: CategoryVisual = {
  icon: Wallet,
  bgClass: 'bg-blue-100 dark:bg-blue-950/80',
  textClass: 'text-[#0052CC] dark:text-sky-400',
  ringClass: 'ring-[#005CE6]',
};

export function getCategoryVisual(category: string): CategoryVisual {
  const base = CATEGORY_MAP[category] || DEFAULT_VISUAL;
  const expenseMeta = EXPENSE_CATEGORIES.find((c) => c.name === category);
  if (expenseMeta) {
    const groupLabel: Record<BudgetGroup, string> = {
      needs: 'Kebutuhan',
      wants: 'Keinginan',
    };
    return { ...base, subtitle: groupLabel[expenseMeta.group] };
  }
  return base;
}

export function getAccountVisual(account: string): {
  icon: React.FC<{ className?: string }>;
  bgClass: string;
  textClass: string;
} {
  if (account === 'Tunai') {
    return {
      icon: Banknote,
      bgClass: 'bg-emerald-100 dark:bg-emerald-950/80',
      textClass: 'text-emerald-600 dark:text-emerald-400',
    };
  }
  if (account === 'Dompet Digital') {
    return {
      icon: Smartphone,
      bgClass: 'bg-amber-100 dark:bg-amber-950/80',
      textClass: 'text-amber-600 dark:text-amber-400',
    };
  }
  if (account === 'Bibit / Bareksa') {
    return {
      icon: Rocket,
      bgClass: 'bg-sky-100 dark:bg-sky-950/80',
      textClass: 'text-sky-600 dark:text-sky-400',
    };
  }
  return {
    icon: Landmark,
    bgClass: 'bg-blue-100 dark:bg-blue-950/80',
    textClass: 'text-[#0052CC] dark:text-sky-400',
  };
}

export interface MemberVisual {
  icon: React.FC<{ className?: string }>;
  bgClass: string;
  textClass: string;
  activeBgClass: string;
  subtitle: string;
}

export function getMemberVisual(role: string): MemberVisual {
  const normalized = role.trim().toLowerCase();
  if (normalized.includes('ayah') || normalized.includes('bapak') || normalized.includes('suami')) {
    return {
      icon: UserCheck,
      bgClass: 'bg-blue-100 dark:bg-blue-950/80',
      textClass: 'text-[#0052CC] dark:text-sky-400',
      activeBgClass: 'from-[#0052CC] to-[#007BFF]',
      subtitle: 'Kepala Keluarga',
    };
  }
  if (normalized.includes('ibu') || normalized.includes('mama') || normalized.includes('istri')) {
    return {
      icon: Heart,
      bgClass: 'bg-rose-100 dark:bg-rose-950/80',
      textClass: 'text-rose-600 dark:text-rose-400',
      activeBgClass: 'from-rose-500 to-pink-500',
      subtitle: 'Pengelola Rumah',
    };
  }
  if (normalized.includes('anak') || normalized.includes('adik') || normalized.includes('kakak')) {
    return {
      icon: Smile,
      bgClass: 'bg-amber-100 dark:bg-amber-950/80',
      textClass: 'text-amber-600 dark:text-amber-400',
      activeBgClass: 'from-amber-500 to-orange-500',
      subtitle: 'Kebutuhan Anak',
    };
  }
  if (normalized.includes('lain') || normalized.includes('bersama') || normalized.includes('umum')) {
    return {
      icon: Users,
      bgClass: 'bg-emerald-100 dark:bg-emerald-950/80',
      textClass: 'text-emerald-600 dark:text-emerald-400',
      activeBgClass: 'from-emerald-600 to-teal-500',
      subtitle: 'Dana / Anggota Lain',
    };
  }
  return {
    icon: User,
    bgClass: 'bg-indigo-100 dark:bg-indigo-950/80',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    activeBgClass: 'from-[#0052CC] to-[#007BFF]',
    subtitle: 'Anggota Keluarga',
  };
}

export const BankLogoBadge: React.FC<{ bank: string; size?: 'sm' | 'md' }> = ({
  bank,
  size = 'md',
}) => {
  const dim = size === 'sm' ? 'w-7 h-7 rounded-lg text-[9px]' : 'w-10 h-10 rounded-xl text-[10px]';

  if (bank === 'BRI') {
    return (
      <div
        className={`${dim} bg-gradient-to-br from-[#00529C] to-[#0072CE] text-white font-display font-extrabold flex items-center justify-center shrink-0 shadow-xs relative overflow-hidden`}
      >
        <span className="tracking-tighter">BRI</span>
        <span className="absolute bottom-0 inset-x-0 h-1 bg-[#F37021]" />
      </div>
    );
  }

  if (bank === 'Mandiri') {
    return (
      <div
        className={`${dim} bg-gradient-to-br from-[#003D79] to-[#0057A8] text-white font-display font-extrabold flex flex-col items-center justify-center shrink-0 shadow-xs relative overflow-hidden`}
      >
        <span className="tracking-tighter leading-none">MDR</span>
        <svg viewBox="0 0 36 8" className="w-6 h-1.5 mt-0.5" aria-hidden="true">
          <path d="M1 5 Q12 0 22 4 T35 2" fill="none" stroke="#FFB81C" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (bank === 'DKI') {
    return (
      <div
        className={`${dim} bg-gradient-to-br from-[#D9232E] to-[#B91C1C] text-white font-display font-extrabold flex flex-col items-center justify-center shrink-0 shadow-xs relative overflow-hidden`}
      >
        <span className="tracking-tighter leading-none">DKI</span>
        <span className="w-4 h-0.5 rounded-full bg-[#FACC15] mt-0.5" />
      </div>
    );
  }

  if (bank === 'BTN') {
    return (
      <div
        className={`${dim} bg-gradient-to-br from-[#005596] to-[#0284C7] text-white font-display font-extrabold flex flex-col items-center justify-center shrink-0 shadow-xs relative overflow-hidden`}
      >
        <span className="tracking-tighter leading-none">BTN</span>
        <span className="absolute top-0 inset-x-0 h-1 bg-[#F37021]" />
      </div>
    );
  }

  if (bank === 'BSI') {
    return (
      <div
        className={`${dim} bg-gradient-to-br from-[#00A39D] to-[#007C77] text-white font-display font-extrabold flex flex-col items-center justify-center shrink-0 shadow-xs relative overflow-hidden`}
      >
        <span className="tracking-tighter leading-none">BSI</span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#F7941D] mt-0.5" />
      </div>
    );
  }

  const vis = getAccountVisual(bank);
  const Icon = vis.icon;
  return (
    <div
      className={`${dim} ${vis.bgClass} ${vis.textClass} flex items-center justify-center shrink-0`}
    >
      <Icon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
    </div>
  );
};
