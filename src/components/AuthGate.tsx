import React from 'react';
import { motion } from 'motion/react';
import { BellRing, FileBarChart2, Rocket, ShieldCheck, Vault, Wallet } from 'lucide-react';
import { LakuLogo } from './LakuLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthGateProps {
  onLogin: () => Promise<void>;
  error: string | null;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onLogin, error }) => {
  return (
    <div className="min-h-screen bg-[#F4F7FC] dark:bg-[#09111E] text-slate-900 dark:text-slate-100 flex flex-col justify-between">
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4">
        <LakuLogo />
        <PWAInstallButton />
      </header>

      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 space-y-6"
        >
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.14]">
            Keuangan keluarga cerah, rapi, dan sehat.
          </h1>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-950 text-green-600 dark:text-green-400 flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Arus Kas
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Vault className="w-5 h-5" />
              </div>
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Tabungan
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-[#005CE6] dark:text-sky-400 flex items-center justify-center">
                <Rocket className="w-5 h-5" />
              </div>
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Investasi
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <BellRing className="w-5 h-5" />
              </div>
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Pengingat
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
            <FileBarChart2 className="w-4 h-4 text-[#005CE6] dark:text-sky-400 shrink-0" />
            <span>Laporan bulanan otomatis · Chat keluarga realtime</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5"
        >
          <div className="rounded-3xl bg-gradient-to-br from-[#0052CC] via-[#0066EE] to-[#0EA5E9] text-white p-6 sm:p-8 space-y-6 shadow-xl shadow-blue-600/20">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl overflow-hidden bg-white/15 shrink-0 ring-2 ring-amber-300/60 shadow-md">
                <img
                  src="/assets/aistudio/SakuRumah_Wallet_Home_Logo_5a400e4e.png"
                  alt="SakuRumah"
                  className="w-full h-full object-cover scale-[1.06]"
                />
              </div>
              <div className="space-y-0.5 min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Masuk SakuRumah
                </h2>
                <p className="text-xs sm:text-sm text-blue-100">
                  Catat &amp; koordinasi kas keluarga realtime.
                </p>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-950/60 border border-rose-300/40 p-3 text-xs text-white">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => void onLogin()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-3 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-900 font-bold text-sm px-5 py-3 shadow-md transition-colors active:scale-[0.98]"
            >
              <ShieldCheck className="w-5 h-5 shrink-0 text-[#0052CC]" />
              <span>Masuk dengan Google</span>
            </button>
          </div>
        </motion.div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 text-xs text-slate-500 dark:text-slate-400">
        SakuRumah · Keuangan Keluarga
      </footer>
    </div>
  );
};
