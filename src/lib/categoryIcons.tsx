import React from 'react';
import {
  Award,
  Baby,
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
  'Kebutuhan Anak': {
    icon: Baby,
    bgClass: 'bg-cyan-100 dark:bg-cyan-950/80',
    textClass: 'text-cyan-600 dark:text-cyan-400',
    ringClass: 'ring-cyan-500',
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
  if (account === 'Cash' || account === 'Tunai') {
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
  const box =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : 'w-12 h-10 rounded-xl';

  if (bank === 'BRI') {
    return (
      <div
        className={`${box} bg-white border border-slate-200/90 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-2xs px-1`}
        aria-label="Logo Bank BRI"
      >
        <svg viewBox="0 0 64 36" className="w-full h-full">
          <rect x="2" y="4" width="60" height="28" rx="6" fill="#00529C" />
          <path
            d="M11 11 H21 C24.5 11 26.5 12.7 26.5 15.2 C26.5 17 25.4 18.1 24 18.6 C25.9 19.1 27 20.5 27 22.5 C27 25.3 24.7 27 21 27 H11 Z M15.3 14.3 V17.2 H20.2 C21.5 17.2 22.2 16.6 22.2 15.7 C22.2 14.8 21.5 14.3 20.2 14.3 Z M15.3 20.3 V23.6 H20.6 C22 23.6 22.8 23 22.8 22 C22.8 20.9 22 20.3 20.6 20.3 Z"
            fill="#FFFFFF"
          />
          <path
            d="M30 11 H40.5 C44 11 46.2 12.9 46.2 16 C46.2 18.3 44.9 19.9 42.8 20.6 L46.8 27 H42 L38.5 21.1 H34.3 V27 H30 Z M34.3 14.4 V17.9 H39.8 C41.3 17.9 42.1 17.2 42.1 16.1 C42.1 15 41.3 14.4 39.8 14.4 Z"
            fill="#FFFFFF"
          />
          <rect x="49.5" y="11" width="4.5" height="16" rx="1" fill="#FFFFFF" />
          <rect x="2" y="29" width="60" height="3" rx="1.5" fill="#F37021" />
        </svg>
      </div>
    );
  }

  if (bank === 'Mandiri') {
    return (
      <div
        className={`${box} bg-white border border-slate-200/90 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-2xs px-1`}
        aria-label="Logo Bank Mandiri"
      >
        <svg viewBox="0 0 72 38" className="w-full h-full">
          <path
            d="M22 14 C31 5, 48 4, 62 10 C51 8, 36 10, 26 16 Z"
            fill="#FFB81C"
          />
          <path
            d="M15 17 C27 9, 46 8, 65 13 C50 12, 34 14, 19 20 Z"
            fill="#003D79"
          />
          <text
            x="36"
            y="30"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="13.5"
            letterSpacing="-0.5"
            fill="#003D79"
          >
            mandiri
          </text>
        </svg>
      </div>
    );
  }

  if (bank === 'DKI') {
    return (
      <div
        className={`${box} bg-white border border-slate-200/90 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-2xs px-1`}
        aria-label="Logo Bank DKI"
      >
        <svg viewBox="0 0 72 38" className="w-full h-full">
          <path
            d="M15 30 L17.5 14 L20 30 Z"
            fill="#D9232E"
          />
          <path
            d="M17.5 5 C20 8.5, 21.5 11.5, 17.5 14 C13.5 11.5, 15 8.5, 17.5 5 Z"
            fill="#F59E0B"
          />
          <rect x="12" y="29" width="11" height="2.8" rx="1.2" fill="#D9232E" />
          <text
            x="45"
            y="16.5"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="700"
            fontSize="7.5"
            fill="#475569"
          >
            BANK
          </text>
          <text
            x="45"
            y="29"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="900"
            fontSize="14.5"
            fill="#D9232E"
          >
            DKI
          </text>
        </svg>
      </div>
    );
  }

  if (bank === 'BTN') {
    return (
      <div
        className={`${box} bg-white border border-slate-200/90 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-2xs px-1`}
        aria-label="Logo Bank BTN"
      >
        <svg viewBox="0 0 72 38" className="w-full h-full">
          <polygon
            points="17,5 28,11 28,25 17,31 6,25 6,11"
            fill="#005596"
          />
          <path
            d="M10 18 L17 11.5 L24 18 V24.5 H20 V19.5 H14 V24.5 H10 Z"
            fill="#F37021"
          />
          <text
            x="49"
            y="24.5"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="900"
            fontSize="15"
            letterSpacing="0.3"
            fill="#005596"
          >
            BTN
          </text>
        </svg>
      </div>
    );
  }

  if (bank === 'BSI') {
    return (
      <div
        className={`${box} bg-white border border-slate-200/90 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-2xs px-1`}
        aria-label="Logo Bank BSI"
      >
        <svg viewBox="0 0 72 38" className="w-full h-full">
          <polygon
            points="57,4 58.9,9.2 64.4,9.3 60,12.6 61.6,17.8 57,14.7 52.4,17.8 54,12.6 49.6,9.3 55.1,9.2"
            fill="#F7941D"
          />
          <text
            x="31"
            y="28"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="900"
            fontSize="18"
            letterSpacing="0.5"
            fill="#00A39D"
          >
            BSI
          </text>
        </svg>
      </div>
    );
  }

  if (bank === 'GoPay') {
    return (
      <div
        className={`${box} bg-white border border-slate-200/90 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-2xs px-1`}
        aria-label="Logo GoPay"
      >
        <svg viewBox="0 0 72 38" className="w-full h-full">
          <circle cx="17" cy="19" r="10.5" fill="#00AED6" />
          <path
            d="M17 12.5 A6.5 6.5 0 1 0 23.3 20.5 H17 V17.5 H20.2 A3.5 3.5 0 1 1 17 15.5 Z"
            fill="#FFFFFF"
          />
          <circle cx="17" cy="19" r="2.2" fill="#FFFFFF" />
          <text
            x="49"
            y="23"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="12.5"
            letterSpacing="-0.4"
            fill="#00AED6"
          >
            gopay
          </text>
        </svg>
      </div>
    );
  }

  if (bank === 'ShopeePay') {
    return (
      <div
        className={`${box} bg-white border border-slate-200/90 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-2xs px-1`}
        aria-label="Logo ShopeePay"
      >
        <svg viewBox="0 0 76 38" className="w-full h-full">
          <path
            d="M12.5 12 C12.5 8.5, 19.5 8.5, 19.5 12"
            fill="none"
            stroke="#EE4D2D"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <rect x="7.5" y="12" width="17" height="17" rx="3.5" fill="#EE4D2D" />
          <path
            d="M18.7 16.3 C18 15.6, 16.9 15.2, 15.8 15.3 C14.3 15.4, 13.4 16.2, 13.4 17.2 C13.4 18.2, 14.4 18.7, 16.1 19.2 C17.8 19.7, 19 20.3, 19 21.8 C19 23.4, 17.6 24.4, 15.7 24.4 C14.3 24.4, 13.1 23.9, 12.4 23"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <text
            x="50"
            y="18"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="9.5"
            fill="#EE4D2D"
          >
            Shopee
          </text>
          <text
            x="50"
            y="28"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="10"
            fill="#1E293B"
          >
            Pay
          </text>
        </svg>
      </div>
    );
  }

  if (bank === 'Cash' || bank === 'Tunai') {
    return (
      <div
        className={`${box} bg-white border border-slate-200/90 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-2xs px-1`}
        aria-label="Logo Cash Tunai"
      >
        <svg viewBox="0 0 72 38" className="w-full h-full">
          <rect x="6" y="7" width="60" height="24" rx="5" fill="#10B981" />
          <rect x="9.5" y="10.5" width="53" height="17" rx="3" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeOpacity="0.65" />
          <circle cx="20" cy="19" r="5" fill="#FFFFFF" fillOpacity="0.22" />
          <text
            x="20"
            y="21.5"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="7.5"
            fill="#FFFFFF"
          >
            Rp
          </text>
          <text
            x="45"
            y="22.5"
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="900"
            fontSize="11"
            letterSpacing="0.5"
            fill="#FFFFFF"
          >
            CASH
          </text>
        </svg>
      </div>
    );
  }

  const vis = getAccountVisual(bank);
  const Icon = vis.icon;
  return (
    <div
      className={`${box} ${vis.bgClass} ${vis.textClass} flex items-center justify-center shrink-0`}
    >
      <Icon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
    </div>
  );
};
