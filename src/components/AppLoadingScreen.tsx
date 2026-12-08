import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface AppLoadingScreenProps {
  title?: string;
  subtitle?: string;
}

export const AppLoadingScreen: React.FC<AppLoadingScreenProps> = ({
  title = 'SakuRumah',
  subtitle = 'Menyiapkan keuangan keluarga realtime...',
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className="min-h-screen pt-safe pb-safe relative overflow-hidden flex flex-col items-center justify-center px-6 bg-[#F4F7FC] dark:bg-[#09111E] text-slate-900 dark:text-white"
      role="status"
      aria-live="polite"
      aria-label={subtitle}
    >
      {/* Subtle Ambient Background Glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.12, 1], opacity: [0.35, 0.55, 0.35] }
          }
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 -left-20 w-72 h-72 rounded-full bg-[#0066EE]/20 dark:bg-[#0066EE]/25 blur-3xl"
        />
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.16, 1], opacity: [0.25, 0.45, 0.25] }
          }
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          className="absolute -bottom-24 -right-20 w-72 h-72 rounded-full bg-[#F59E0B]/20 dark:bg-[#F59E0B]/15 blur-3xl"
        />
      </div>

      {/* Main Centered Branded Loader */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center text-center max-w-xs w-full"
      >
        {/* Orbiting Ring + Breathing Logo Emblem */}
        <div className="relative w-28 h-28 flex items-center justify-center mb-6">
          {/* Outer Soft Pulse Halo */}
          {!prefersReducedMotion && (
            <motion.div
              animate={{ scale: [0.95, 1.14, 0.95], opacity: [0.45, 0.12, 0.45] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-[2rem] bg-gradient-to-tr from-[#0052CC]/30 via-[#0EA5E9]/25 to-[#FACC15]/30 blur-md"
              aria-hidden="true"
            />
          )}

          {/* Crisp Rotating Gradient Arc */}
          <motion.svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="sakurumah-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0052CC" />
                <stop offset="55%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#FACC15" />
              </linearGradient>
            </defs>
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="currentColor"
              className="text-slate-200/80 dark:text-slate-800"
              strokeWidth="3.5"
            />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="url(#sakurumah-ring-grad)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="110 180"
            />
          </motion.svg>

          {/* Inner Logo Container */}
          <motion.div
            animate={prefersReducedMotion ? undefined : { scale: [1, 1.04, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="relative w-18 h-18 rounded-2xl overflow-hidden bg-[#005CE6] shadow-lg shadow-blue-600/25 ring-2 ring-white dark:ring-slate-900"
          >
            <img
              src="/assets/aistudio/SakuRumah_Wallet_Home_Logo_5a400e4e.png"
              alt="Logo SakuRumah"
              className="w-full h-full object-cover scale-[1.06]"
            />
          </motion.div>
        </div>

        {/* Wordmark */}
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
          {title === 'SakuRumah' ? (
            <>
              <span className="text-[#0052CC] dark:text-white">Saku</span>
              <span className="text-[#F59E0B] dark:text-amber-400">Rumah</span>
            </>
          ) : (
            title
          )}
        </h1>

        <p className="mt-1.5 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
          {subtitle}
        </p>

        {/* 3 Staggered Sync Dots */}
        {!prefersReducedMotion && (
          <div className="mt-5 flex items-center justify-center gap-2" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <motion.span
                key={dot}
                animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
                transition={{
                  duration: 0.9,
                  repeat: Infinity,
                  delay: dot * 0.16,
                  ease: 'easeInOut',
                }}
                className={`w-2 h-2 rounded-full ${
                  dot === 0
                    ? 'bg-[#0052CC] dark:bg-sky-400'
                    : dot === 1
                      ? 'bg-[#0EA5E9]'
                      : 'bg-[#F59E0B]'
                }`}
              />
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};
